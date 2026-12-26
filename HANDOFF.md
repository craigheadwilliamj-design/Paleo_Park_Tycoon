# HANDOFF.md: current state

A snapshot of where the project stands, for whoever picks it up next. Edit it in place to keep it true; it is not a change log (use `git log` and the PRs for history). Protocol: `AGENTS.md` section 0.

**Last updated:** 2026-12-26. Everything below is on `main` and in the preview Artifact unless it says otherwise.
Legend: ✅ confirmed (checked in the repo or by running it) · ❓ unverified / assumption.

## Goal: a beta
The user set this finish line so the project stops feeling endless: the 10 current animals, a park that looks finished, about five plants, and polish. The rest (more species, browsing, weather, attractions) comes after.

| Piece | State |
|---|---|
| 18 animals, all animations | ✅ done, all in the look that matches the plants |
| 8 fences, all buildings, labs, people, feeder, log, crates, keeper's cart | ✅ done |
| Plants (5 for the beta, 19 now, plus 3 water plants) | ✅ done (looks only) |
| Ground, paths and water | ✅ built in the look the user picked ("storybook"), with moving water |
| **Polish** | **next** |

## In progress: the animals redrawn to match the plants
The user: the plants' art went in "a wonderful direction and the animals look crazy next to it". They want the same animals, fine true-size pixels and clean shading, not realism. Turned down: shading added by script ("awful"), added markings ("extra shit"), realistic redraws. What works: the user makes the picture themselves from the current sprite, and it is snapped to game pixels and animated.
- **T. rex: done and merged.** All six clips approved from GIFs. How it was made: `docs/architecture.md` "Drawing". The old hand-cleaned frames are in git history.
- **Cotylorhynchus: done and merged.** All six clips approved, with the closed eye and the snot bubble the user asked for in its sleep. 22 generations.
- **Dunkleosteus: done and merged.** Swim, idle, eat and attack approved. No lie down or sleep, by the user's word ("They're fish"), so fish (it and the Sacabambaspis) no longer nap in the sim: they stop and hover. For the next fish: the tail swings side to side, never up and down ("like a dolphin"), the head must not be frozen while the body moves, and the idle is only a gentle bob with a slow jaw (a tail sway "doesn't look very natural"). PixelLab adds food and tongues to eats and attacks: take them out.
- **Dimetrodon: done and merged.** Walk, idle, lie down, sleep, eat and attack approved. Check every frame for sail-colored pixels that aren't part of the sail (the user spotted a single one on his neck). PixelLab draws a red tongue even when told not to, and turns the eye into an angry squint: black the mouth out and put the drawing's eye back.
- **Lystrosaurus: done and merged.** Walk, idle, lie down, sleep, eat and attack approved. Small animals are drawn at twice the size and shown at half (72 px, `scale: 0.5`). For the next ones: a grazing head reaches forward and down, never tucked in under the chest ("he bends his neck... inward??"); an attack needs some drama (a tusk jab was "kinda lame", a rearing paw swipe was a yes); PixelLab adds motion streaks to a swipe, trim them to the arm. ❓ His attack never shows in the game: only big animals attack fences. Offered to look at small ones using theirs.
- **Arthropleura: done and merged.** All six clips approved. Animated by script for 0 generations (`docs/architecture.md` "Drawing"); worth trying first on anything with many small moving parts, like the Anomalocaris's flaps. Asleep his eyes stay open, by the user's word ("He bug. He have compound eyes"); the Anomalocaris has compound eyes too. ❓ His attack never shows in the game either (small animal).
- **Sacabambaspis: done and merged.** Swim, idle, eat and attack approved, 0 generations. No jaws, by the user's word ("He's a filter feeder"): his mouth never shuts, in any clip. No lie down or sleep. ❓ His headbutt never shows in the game either (small animal); offered: small animals bonk a fence for show when unhappy.
- **Mosasaurus: done and merged.** All six clips approved, 14 generations. The scripted first version was rejected ("rendered on a computer from 1998"): use PixelLab for anything big. He does sleep (a reptile), eye shut.
- **Anomalocaris: done and merged.** Swim, idle, eat and attack approved, 10 generations. No sleep, by the user's word; eyes never close. The first eat (claws balling up in turns) "looks unnatural": both claws curl in together instead. His attack never shows in the game (small animal).
- **Tiktaalik: done and merged.** Walk, swim, idle, eat, attack and sleep approved, 17 generations. That's all ten beta animals. PixelLab swells the belly in every eat, whatever the prompt says: cut the clip before it happens. His attack never shows in the game (small animal). The user generated the pictures with another AI, so they're fine to ship.
- **Woolly Mammoth: merged and in the preview.** The first animal past the beta ten, from the user's picture; all six clips approved, 11 generations. Id `mamm`, found at Berelyokh (Pleistocene). The user approved herds of 2 to 6, greens, danger 3, $40,000, 3.5 stars and liking snow; food 36, appeal 16 and body 7 x 2 are guesses. Tundra is his favorite biome, grassland second, by the user's word; he's the first animal to live in tundra.
- **Dodo: merged and in the preview.** From the user's picture; all six clips approved ("HES PERFECT"), 14 generations. Id `dodo`, found at Mare aux Songes, Mauritius (Holocene). The user was shown tropical then temperate, flocks of 3 to 8, greens, danger 1, $5,000 and 1 star, and said to add him; food 3, appeal 4, size class 1 and body 2 x 1 are guesses. PixelLab's first sit had him upright with his feet out in front: ask for "broods like a duck".
- **Smilodon: merged and in the preview.** From the user's picture; all six clips approved, 14 generations. Id `smil`, found at the La Brea Tar Pits (Pleistocene). The user was shown grassland then temperate, prides of 2 to 5, meat, danger 4, $30,000, 3 stars, medium size and leaving mammoths alone, and said to add him; food 10, appeal 13, getting bored 1.5 times as fast and body 3 x 1 are guesses.
- **Spinosaurus: merged and in the preview.** From the user's picture; all seven clips (he swims too) approved, 16 generations. Id `spin`, found at the Kem Kem Beds, Morocco (Late Cretaceous). His mouth stays shut except to eat and attack: the user hated it always open. The user was shown wetland then tropical, 1 to 2, fish, danger 5, $75,000, 4.5 stars, half the pen water and hunting anything smaller, and said to add him; food 45, appeal 24, speed 1.5, getting bored 1.5 times as fast and body 11 x 2 are guesses.
- **Plateosaurus: merged and in the preview.** From the user's picture; all six clips approved, 12 generations. Id `plat`, found at Trossingen, Germany (Late Triassic), the first Triassic animal. Mouth shut except to eat, agreed with the user first. The user was shown temperate then desert, herds of 3 to 8, greens, danger 2, $22,000, 2 stars and being too big for the Smilodon to hunt, and said to add him; food 24, appeal 11 and body 8 x 2 are guesses. Test pens over six days: 4 behind a Log Palisade with no logs escaped on day 2, with 2 Enrichment Logs none did; starving Smilodons left them alone, a starving T. rex ate 2 of 3.
- **Diplodocus: merged and in the preview.** From the user's picture; all six clips approved, 8 generations. Id `dipl`, found in the Morrison Formation, Utah (Late Jurassic), the first Jurassic animal and the longest. The user picked 340 px from three sizes and was shown grassland then temperate, herds of 3 to 6, greens, danger 4, $65,000, 4 stars, food 60, appeal 24 and body 19 x 2. His mouth stays shut except to eat. The picture is 21 tiles long, so his tail tip and nose can reach over the wall. Test pens over six days: 3 behind a Stone Wall with no logs escaped on day 1, with 2 Enrichment Logs none did, a Glass Wall failed on day 0; a starving T. rex left them alone.
- **Coelophysis: merged and in the preview.** From the user's picture; all six clips approved, 12 generations. Id `coel`, found at Ghost Ranch, New Mexico (Late Triassic). The user picked 76 px and was shown desert then temperate, packs of 4 to 10, meat, danger 2, $9,000, 1 star, food 6, appeal 6 and body 4 x 1. His mouth stays shut except to eat and attack. **The user had the meat taken out of his eating loop: no food in an animal's mouth.** His favorite items (Frozen Shank, Forage Box) are a guess the user hasn't picked.
- **Styracosaurus: merged and in the preview.** From the user's picture, his beak redrawn shut; all six clips approved, 10 generations. Id `styr`, found in the Dinosaur Park Formation, Alberta (Late Cretaceous). The user picked 128 px and was shown temperate then grassland, herds of 3 to 8, greens, danger 4, $32,000, 3 stars, food 24, appeal 14 and body 7 x 2. Nothing in his mouth when he eats. His favorite items (Scratching Post, Whole Melon) were suggested to the user, who hasn't picked them.
- Watch for: eye flashes (the user spots them at once), specks under a lying body, shimmer in the shading. Check frames up close and measure; stills side by side hid it once. Tell the user the share of PixelLab usage left after every clip (15.1% on 2026-12-26).
- The Pixel Editor's pack still has the old frames of all ten: rebuild and republish it before the user edits the new ones.

## Done: more enrichment (merged and in the preview)
The user liked the rule that animals tire of repeats and picked the first five items: scratching post, giant ball, carcass hang, forage box, bubble jet. How it works: `docs/architecture.md` "Animals" (`play.js`).
- ✅ Built: the repeats rule, favorites, the five items under Fences > Enrichment (the log moved there), restocking, the guest bonus, "Loves" and "Tired of" on an animal's page.
- **Art comes from the user's own pictures, one item at a time**, shrunk to game size and shown in the game before it's committed. Giant Ball: done and approved, and so are its roll and float, from the GIF ("INSANE", "incredible"), all by code with no PixelLab (`src/view/ball.js`). The user then added treats. Frozen Fruit, Frozen Shank, Frozen Fish and Whole Melon: all done and approved, art and animation (the ice melts, drips and puddles, the fish floats, the melon is 2x1, bursts and gets eaten). Every enrichment item now has its art. Bubble Jet: done and approved, with its bubbles and swimmers gliding in and out of them (3x1, by code). That finishes the first five. Forage Box: done and approved, with its digging animation (5x1, from the user's picture; animals reach in from the edge, the user chose that over a walk-in pit). One standing in front pecks at the ground by the log, not the soil: the user saw it and is fine with it. Scratching Post: done and approved, with its rubbing animation (2x1, animals rock against it, by code). Carcass Hang: done and approved, swinging and bitten (4x1; frame and meat are separate pictures; the empty stage is two loose rope ends, because the rope loop in the user's picture read as a noose, and the user agreed). The user has a style reference sheet and a prompt to make the rest.
- Balance, measured over 8 days: Lystrosaurus with 1 log average boredom 41, with 3 logs 47, with a log and a forage box 20. A T. rex with only logs now attacks its fence, and with no mechanic got through concrete on day 5; a ball and a log hold it at 21. Parks saved with one log a pen will see this.
- ❓ Prices, favorites and `PLAY` numbers are guesses. Offered, not picked: mud wallow, browse tower, basking rock, scent post, leaf pile, kelp arch, ice block, feeding shows, playing with friends, a research track for the items.

## Done: the new interface ("Park Lodge")
The user said the interface felt "like a zoo data sim, not a game" and picked Park Lodge from three mockups, with round staff faces and a button ring around the picked animal (no Play button: "misleading"). They find interfaces hard to describe, so show pictures and let them react. Mockups: https://claude.ai/artifact/Pkh2JYEd7Rnw427AaNayxM. Merged into `main` on 2026-12-25 and in the preview; the user played it and liked it.
- ✅ Built: the park screen, dock and shelves, exhibit board, animal page, Staff, Money, Messages, Labs list and Park boards, phone and tablet layouts, pinch zoom. How it works: `docs/architecture.md` "The interface".
- ✅ Merged and in the preview: the three lab boards to their mockups (research trails, the map with pins and a period ribbon, incubator tanks and the genome collection). How they work: `docs/architecture.md` "The labs".
- **Staff rework: merged and in the preview ("working awesome").** The user approved the 30 looks from the GIF. The user wanted "real people" who are "mostly automatic", plus an AI rework (keepers stood around while animals starved, and tapping one opened the animal). How it works: `docs/architecture.md` "Staff and the job board". The causes, all fixed: food vanished on trips to a pen with no gate or chute until the shed was empty; the nightly order copied what was eaten, so a short park ordered ever less; nothing said why a pen couldn't be fed; staff ignored distance and hunger. The user played it on their own park.
- ❓ Touch was tested in an emulated phone and tablet, not on a real one.

## Done: day and night
The user picked the look from a mockup of four times of day ("Build this look") and approved the full-day GIF. Merged into `main` on 2026-12-25 and in the preview: a 24 hour clock over the same 720 park minutes, opening hours 9 AM to 9 PM with a midday rush (income measured the same as before), day and night animals keeping their hours, tint, free lamps along guest paths, lit buildings, fireflies, a moon icon. How it works: `docs/architecture.md` (`light.js`, `day.js`). Peak crowds are about three times bigger, because the same guests come in fewer hours.

## Done: weather
The user asked for it ahead of the beta list, approved every GIF ("Storm looks amazing"), and it's merged and in the preview. Rain with splashes and umbrellas, storms with lightning, snow that settles and melts, morning fog, four-day seasons that set the odds, an icon in the top bar. How it works: `docs/architecture.md` (`weather.js`). Not done: plants and turf changing color by season, snow on animals. ❓ Not tried on a real phone. Snow settles in every pen, desert included; the user hasn't commented on that.

## Done: weather and shelters for the animals
The user: "I only really want weather to affect animals. And we'd need to add shelters", and picked A3, B1 and C3 in three sizes. (Of the other ideas, keepers and crowds stirring the animals and a life story aren't wanted.) Approved from the GIF, merged and in the preview: sheltering, huddling, sleeping under a roof, nine shelters under Fences > Shelters. How it works: `docs/architecture.md` "Weather and shelter". ❓ Balance: over a year a herd with no shelter is out in it 17% of the time and only a little less happy overall; `WEATHER` in config.js turns it up. PixelLab left after the shelters (16.9% on 2026-12-25).

## Done: shadows
The user asked for a shadow rework to suit the new props, marked up the plant and rock shadows in red until they were satisfied, and approved it. Merged and in the preview. Every shadow is worked out from the prop's own picture, no PixelLab (the user is "dangerously low on generations": don't use it without their express permission). How it works: `docs/architecture.md` "Drawing" (`shadows.js`). ❓ Not tried on a real phone; in a headless browser with no GPU a frame went from about 4 ms to about 10.

## After that: polish
- The user picked the PixelLab "storybook" look for all of the ground, over tidy brick paving and a wild dirt-track look. That includes the staff path without its old yellow line. How it works: `docs/architecture.md` "Drawing" (`ground.js`) and `tools/sprites/ground.py`.
- The water's motion is approved as it is: calm ripples and light at the banks. The raised strip of water inside the sea walls stays still.
- A playthrough of a fresh park (2026-12-25) gave a list. The user picked the first four, now merged (PR #46) and in the preview:
  - Boredom shows on the exhibit panel and in an early message (once a species a pen). How fast health drops is unchanged.
  - Stands, restrooms, benches, bins and the shed open a panel with what's wrong ("No path at the front.").
  - The build menu uses the game's own art, paths and water included.
  - Selected exhibits and buildings get corner marks instead of the white wash.
- **Fences and hitboxes: built and approved from the GIF, merged (PR #47) and in the preview.** Bodies in tiles (`body`, data.js; `src/sim/body.js`), whole body inside the side fences, head to food and water, taps on the whole picture, minimum room 4x the body (sick below it) and a full Space meter at 8x. No minimum width rule: the user turned it down.
- **Animals no longer stop on top of each other: merged (PR #48) and in the preview.** They take free spots, wait for a turn at a full feeder or bank, and squeeze in when close to starving (`docs/architecture.md` "Bodies"). On the same branch: overcrowding kills by disease and stress, as the user asked, thinning the pen until the rest have room.
- **Placeable clutter: merged and in the preview.** 27 pieces from the ground details art in three Landscaping lists, $10 each, tapped down like plants; R, right click or the Look button changes the picture. The clutter that grows by itself stays, and Bulldoze now clears it (`docs/architecture.md` "Drawing", `src/sim/decor.js`).
- **14 more plants: merged and in the preview** (picked by the user from candidates), in two Landscaping lists, Prehistoric Plants and Modern Plants. Prices and footprints are guesses the user hasn't commented on. Prototaxites was drawn twice and cut: the user hated it (lumps or tree stumps). Do not redraw it unless they ask.
- **Reeds, cattails and lily pads: merged and in the preview.** In a Water Plants list; they block nothing, by the user's choice (`docs/architecture.md` "Drawing"). Kelp and other sea plants could go the same way. The Move tool doesn't pick up clutter or water plants.
- PixelLab: 1 generation a take with `animate.py` (animate-pixminimax, measured on the mammoth walk), so 10 to 22 an animal; 824 of 5,458 (15.1%) left on 2026-12-26. The plan resets on January 6 (2027), per the user.
- **Big rocks: 8 merged and in the preview.** Picked by the user from candidates (prompts in `ROCKS`, `tools/sprites/plants.py`), in a Rocks list in Landscaping. They work like plants (solid, looks only); the arch has a gap that animals up to size 3 walk through. Animals lying on the basking rock would be a nice follow-up. Prices are guesses.
- **Stuck clone crates and the olive screen: merged (PR #51) and in the preview.** Clones could hatch in a closed-off gap beside the lab ("Can't reach the crate."); now they only hatch where a keeper can walk, and loading a park frees stuck ones. Selling an animal while placing its crate stopped the drawing for good; the tool now drops, and one bad frame no longer ends the frame loop. ❓ Not checked against the user's own save.
- **The last three from that list: merged and in the preview.** A pencil renames an exhibit; no animals to see means no guests; a pen's fence getting Damaged gives a message, a flag and a red hammer on the map.
- **Guests you can tap: built to the mockup the user picked ("Build this look"), merged and in the preview.** Their page, thoughts over the crowd, and a Guests board with reviews (tap the stars or the guest count). Tastes moved ratings by under 0.2 stars in five test parks.

## In progress: the animals' lives
The user wants the animals to have lives and experiences, and to "start small".
- Names and traits: merged and in the preview. Every animal has an editable name (pencil on its page; "Lystrosaurus 1" and so on by default, as the user asked) and one or two of eight traits. How it works: `docs/architecture.md` "Animals" (`quirks.js`). ❓ The list of traits and their strengths are guesses the user hasn't commented on.
- Herds, friends, rivals and grief: GIFs approved (a herd moving, a squabble), merged and in the preview. How it works: `docs/architecture.md` "Animals" (`social.js`). The small animals' attack clips now show, in squabbles. ❓ Which species herd, and all the strengths, are guesses. Bonds are only between animals of one species.
- Offered, not answered: reacting to keepers, storms and crowds; a short life story on the page.

## Done: hunts, fights and piles (merged and in the preview)
The user on the first GIFs: "pretty freaking amazing", but bits of sprites sticking out of the cloud looked odd. Now it hides both animals, and only a head or tail pokes out: "Incredible", approved.
The user's design: "Run (sped up walk), attack, cloud of dust (ZT1 style) and the dead animal is left behind as a pile of meat and bones that essentially becomes a meat feeder", with the art by script. Built and tested on `claude/magical-mendel-1vuqui`. How it works: `docs/architecture.md` "Animals" (`hunts.js`). ❓ All the numbers are guesses. Guests now react to a kill they see (the user asked for it): merged and in the preview. ❓ How strong it is, is a guess. The prey warning while buying or moving an animal is built (the user asked for it): merged and in the preview.

## The user's taste
- Buildings: modern naturalist architecture "with a dash of official park facility sterility". Nothing kooky or theme-park, no worn rubble, and draw the real thing (sea walls that looked like "nautical themed fences" were turned down).
- Plants drawn by rule in Python were turned down twice as "way too flat and realistic". PixelLab with our own art as the style reference (`tools/sprites/plants.py`), asked for chunky, rounded, playful shapes with real light and shadow, was the answer. Try it early for anything organic.
- PixelLab's `create-tiles-pro` keeps its images on a host this environment blocks; `create-tileset` (mode "crisp") and `generate-with-style-v2` return them directly.
- PixelLab output has stray pixels; clean it before showing it (`clean()` in `plants.py`).

## Rules that bite
- Every animation goes to the user as a GIF and waits for a yes before it is committed, pushed or published. A stop hook asks for uncommitted work to be committed; this rule wins.
- Don't merge or publish without the user's say-so. Only a Claude Code session can update the Artifact (`CLAUDE.md` "Publish").
- **Never regenerate animal frames** in `art/source/` with PixelLab or `rigclips.py`: all eleven species are hand-cleaned or cleaned pixel by pixel. The redraw above is the exception, one species at a time, on the user's approval. The user's own edits come through the Pixel Editor artifact (https://claude.ai/artifact/EM2pt152SMWcat2DraeLHj; loop in `tools/pixeled/README.md`) and `tools/sprites/pixelpull.py`, then `strips.py` rebuilds. The strip builder drops repeated end frames, so edits to a dropped source frame (e.g. rest-7, rest-8) never reach the game. The editor's pack must be rebuilt (`pixelpack.py`) and republished after source frames change.
- `SAVE_VERSION` is 6. New save fields get a default in `migrate()`; bump the version when an old save needs converting.
- A building's footprint is `bldSize(def, b.rot)` / `bldTiles`, never `def.w` x `def.h`; who uses it from where is `frontTiles` (grid.js).
- Keep `art/buildings/kiosk-back.png` and `kiosk-side.png`: the game doesn't load them, but `buildings.py` builds the stands from them.

## Good to know
- Plants are building types with `plant` and `anywhere` (Nature > Prehistoric, Modern). They block their tiles and fade while an animal, or the spot being built on, is behind them (`plantFade`). Prices are guesses the user hasn't commented on.
- Staff walk staff paths, guest paths and open grass at the same speed. ❓ Whether staff should prefer or move faster on paths isn't decided.
- Read `docs/architecture.md` for the system you're touching; it is long but kept current. Its "Not built yet" section lists what's missing.
- PixelLab works only inside Claude Code's cloud proxy. `tests/smoke.js` needs Playwright and Chromium, which aren't in `package.json` (`AGENTS.md` section 3).

## After the beta
- Plant tags, browsing, hiding and the Cover meter; more plants (about 15 in the plan) and species (`docs/plan.md` roster).
- Staff morale and break rooms, museum and rides, custodians, power plants.
- Offered, not answered: animals showing through the sea walls' front window, small crates on the cart too, an animated drone, a sitting pose for benches.

## Branches
- PR #45 (`claude/awesome-gates-n27lta`, ground art and moving water) is merged into `main` and in the preview. `claude/lucid-dijkstra-v3c23f` is merged into `main`.
- ✅ `claude/gifted-meitner-bae3jt` (an alternate Cotylorhynchus walk) is dead per the user; don't revive it. Every other branch on the remote is merged and safe to ignore.

## Tests
- ✅ 2026-12-26, on `claude/clever-darwin-emyybp`: `tests/sim.test.js` 121/121, `tests/smoke.js` ok (4 days, about 178 guests, 0 escapes, 0 starving). No build step.
- Nothing crashes; the rough edges are in the polish list above.
