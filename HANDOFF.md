# HANDOFF.md: current state

A snapshot of where the project stands, for whoever picks it up next. Edit it in place to keep it true; it is not a change log. Protocol: `AGENTS.md` section 0. **Keep it short:** when something is finished, move its details to `docs/history.md` and leave at most a line here.

**Last updated:** 2027-01-02. Everything below is on `main` and in the preview Artifact unless it says otherwise.
Legend: ✅ confirmed (checked in the repo or by running it) · ❓ unverified / assumption.

- How a system works: `docs/architecture.md`. Every open number: `docs/balance.md`.
- **How any one animal, plant or building was made, tested and approved: search `docs/history.md` for its name** before changing it.

## Where it stands
The user set a beta as the finish line so the project stops feeling endless: 10 animals, a park that looks finished, about five plants, and polish. The content is far past that; polish is what's left.

| Piece | State |
|---|---|
| 72 animals, all animations | ✅ done, all in the look that matches the plants. |
| Estemmenosuchus, the 61st | ✅ on `main`, not in the preview yet; clips approved from the GIFs |
| Moschops, the 62nd | ✅ on `main`, not in the preview yet; drawing and all six clips approved from the GIFs |
| Platyhystrix, the 63rd | ✅ on `main`, not in the preview yet; drawing and all seven clips approved from the GIFs |
| Helicoprion, the 64th | ✅ on `main`, not in the preview yet; drawing and all four clips approved from the GIFs. His scene for eating an aquarist (`view/hook.js`) is approved and on `main`, not in the preview |
| Nothosaurus, the 65th | ✅ on `main`, not in the preview yet; drawing and all seven clips approved from the GIFs |
| Postosuchus, the 66th, and the first to walk on both four legs and two | ✅ on `main`, not in the preview yet; drawing and all eight clips approved from the GIFs |
| Desmatosuchus, the 67th | ✅ on `main`, not in the preview yet; drawing and all six clips approved from the GIFs |
| Shonisaurus, the 68th | ✅ on `main`, not in the preview yet; drawing and all six clips approved from the GIFs |
| Compsognathus, the 69th | ✅ on `main`, not in the preview yet; drawing and all six clips approved from the GIFs |
| A hungry Postosuchus hunts Desmatosuchus | ✅ on `main`, not in the preview yet; the user said yes to the idea, tested in pens only |
| Eryops recolored as an American bullfrog | ✅ on `main`, not in the preview yet; approved from the GIFs |
| Stegosaurus, the 70th | ✅ on `main`, not in the preview yet; drawing and all six clips approved from the GIFs |
| Guanlong, the 71st | ✅ on `main`, not in the preview yet; drawing and all six clips approved from the GIFs. The user had said to add him as a 101st species, before seeing that `main` already had him in Ornitholestes' place; he keeps that place and the roster stays at 100 |
| Brachiosaurus, the 72nd | ✅ on branch `claude/ecstatic-edison-35c8cu`, waiting for the user's yes to merge; not in the preview. Drawing (four legs, 240 px) and all six clips approved from the GIFs. His body went from 13 to 18 tiles to fit the art, so he needs more room than before |
| Roster swap: Guanlong for Ornitholestes, Brachiosaurus for Kentrosaurus (the user's picks; Kentrosaurus may return in an expansion) | ✅ on `main`, not in the preview yet. Old saves (v36): Ornitholestes become Guanlong, Kentrosaurus become Stegosaurus. ❓ Every number is Claude's. Diplodocus and Apatosaurus keep their numbers: the user turned down a rebalance, so don't offer it again |
| The other 28 of the roster | ✅ playable as labelled blocks; art to come (below) |
| Fences, buildings, labs, people, shops, carts, enrichment, wallows, the Dino Carousel, the Floating Log | ✅ done |
| Touch Pool, Playground, Observation Tower | ✅ on `main` and in the preview. The Touch Pool's and the Tower's art are approved; the Playground's art and animation are in, but the user wants another pass ("Needs a little work but I'll take it for now"): ask what to change. Numbers are guesses (`docs/balance.md`) |
| Paths no longer take fences down (the user hit it), and fences and paths have a see-through ghost like buildings, with the price on it during a drag | ✅ on `main` and in the preview |
| Dragging a fence, path, water or Bulldoze back to where it began cancels it, Bulldoze shows a red box, a tile grid shows while building, and on touch a building waits as a ghost until Place or a second tap (a playtester's phone notes) | ✅ on `main`, not in the preview yet; tested on an emulated phone only |
| Grid button while placing, and with Move: arrows walk the building a tile at a time, and turn it (the playtester's idea) | ✅ on `main`, not in the preview yet; tested on an emulated phone only. Claude's choices: after Place the next step lands right beside the last one, and it stays on until turned off |
| A day the shops lose money shows as -$11 in red, not +-$11; it no longer pays the park through upkeep, and the Money board's bars hold up | ✅ on `claude/dreamy-hypatia-12k96z`, not merged or in the preview |
| Genetics Lab cards: pictures no longer run off the top (29 did) or come out tiny, and no period's tab sits alone on a row (the user hit both) | ✅ on `main`, not in the preview yet |
| Beach Morning Glory can be bulldozed and moved (the user hit "Nothing to bulldoze") | ✅ on `claude/keen-galileo-a6q6yt`, not merged or in the preview |
| Bulldozing the wall between two tanks with a box merges them and leaves the water, no more strip of beach (the user hit it) | ✅ on `main`, not in the preview yet |
| Speed in a big park (the user: it chugs at 4 stars with 700 to 800 guests, worst in rain and snow) | ✅ on `claude/cool-noether-l0r7uz`, not merged or in the preview. Same park, same pictures, less work: what it rests on is in `docs/architecture.md` "Keeping it fast". Only measured without a graphics card, so ❓ how it feels on the user's machine |
| What guests say after an attack on a person: three plain lines shared by every attack, in place of a set for each (the user didn't like those) | ✅ on `main`, not in the preview yet. The wording is Claude's |
| Guests' lines for an animal killing another and for one getting loose, made as plain | ✅ on `main`, not in the preview yet. The user okayed the wording |
| Plants | ✅ every one redrawn in the new style, plus the prehistoric set |
| Research, time travel, stars, upkeep, protests, going broke | ✅ built; the user is playing it, numbers still open |
| Temperature in the top bar (°F, tap for °C), smaller phone and tablet toolbar | ✅ on `main` and in the preview. Around 770 px wide the right-hand buttons still run off the edge |
| Heat and cold: a hidden 28-day year, comfort ranges, sheltering and cooling off | ✅ on `main` and in the preview; the user hasn't played it. They picked 28 days and the gentle version, and turned down a calendar unless it's a real one. Ranges and `HEAT` numbers are guesses |
| Shelters redesigned: animals walk in and vanish, guests can't see them, size is the only difference | ✅ on `main` and in the preview, looks and animation approved. Bigger animals were hitting their heads on the beams, so the six bigger shelters' doorways were made taller. Nine different shelters, three a size, all with the user's own pictures and names (`docs/shelter-prompts.md`). How many each holds (4, 6, 8) and `DEN` are guesses |
| Animals built low use smaller shelters (the user: a Nothosaurus too big for a Stone Hut was ridiculous): Nothosaurus, Smilodon, Hyaenodon and Ambulocetus a small one, Allosaurus and Purussaurus a medium | ✅ on `main`, not in the preview yet. The cutoff (clears the doorway, at most four fifths of the front) is Claude's |
| Dung: animals leave it, keepers scoop it, a dirty pen is less happy and less fun to watch | ✅ on `main` and in the preview, approved from the GIFs; the user hasn't played it. Before chutes, keepers scoop predator pens on the feeding trip (the user wanted them to go in; separate rounds killed 4 to 13 a week in bored pens). Claude's choices: no illness from it, and every `DUNG` number |
| Drone Dock: researched apart from chutes, its drone cleans the pen beside it | ✅ on `main` and in the preview, approved from the GIF; the user hasn't played it. The user's idea, and they picked the dock over research alone. Claude's choices: the look (made in code), every number, and that with a chute but no drone keepers scoop only while the animals are calm (`DUNG.wary`). Offered for later: a bored T. rex snatching the drone out of the air |
| Information Boards and Park Maps are placed, not park-wide research effects (the user's ask) | ✅ on `main` and in the preview; the user saw a screenshot and said to merge, but hasn't played it. A park that had them researched has to put them up. Claude's choices: the look (made in code, `tools/sprites/signs.py`), $120 and $200, and every `SIGNS` number (the shares are the old ones). Groups walking past stop to read them, approved from the GIFs |
| More feeders (Food Dish, Long Trough, Boulder Feeder) and water (Water Dish, Water Trough) | ✅ on `main` and in the preview, art approved (made in code, `tools/sprites/dishes.py`); the user hasn't played it. Claude's choices: water never needs refilling, what each holds, every price, and `FOOD.refill` |
| Climate control: Heat Lamp, Misting Fan, Wider Reach, Thermostats | ✅ on `main` and in the preview. A big herd needs more of them: the user wants the reach kept as it is. The user's own pictures; they said yes to the GIFs. Prices and points are guesses |
| Tanks fill themselves with deep water once their walls close (the user: "no more unnecessary terrain painting") | ✅ on `main` and in the preview. Free is Claude's choice; it used to cost $15 a tile. Tanks already in a park keep their water |
| A hole in a tank's wall empties it at once and crates its animals; the wall back fills it | ✅ on `main` and in the preview. The user's design, from Zoo Tycoon: they turned down flowing or draining water ("a whole thing") |
| Aquarists, the ladder, one research for the whole aquarium kit, cleaning by hand; stressed sea animals get ill and attack aquarists instead of breaking walls | ✅ on `main` and in the preview, approved from the GIFs ("Hell yeav"): **the aquarist as a scuba diver, always in full gear and really underwater in a tank (the user's ask), drawn by `people.py`**. All the user's design. Claude's choices: no chutes on tanks, the Lagoon Wall's own 900-point research is gone, and every number (`STAFF`, `WATER.hand`, `HUNT.sour`). Cleaning by hand is at the user's target, held by a test: one aquarist can barely keep a medium tank fed and clean. It's a steel ladder with a platform and a jump into the tank with a splash, on every side of a tank (the user's ask; they said yes to the GIFs) |
| Sea tanks, four seas, semi-aquatic animals, weather, day and night, shadows, social lives, hunts | ✅ done |
| Loose hunters go after guests and staff | ✅ on `main` and in the preview; the user has seen GIFs but not played it. The user asked for it to reuse the pen hunting with a lower trigger, nothing fancier. `HUNT.people` and `FINES.person` ($5,000 a death) are guesses. Over 720 T. rex escapes with one to three guards he ate about 0.75 guests each time, never two. In 1 of 12 with a single guard he ate the guard and was never caught; the user finds that "fucking hilarious", so keep it |
| Feeding chutes are researched; until then keepers feed dangerous animals on foot and can be killed doing it | ✅ on `main` and in the preview; the user hasn't played it. A feeder close to the gate is a fair way round it (the user spotted it): leave it in. Their idea: managing around staff being attacked is "extremely funny". The 120 points and `HUNT.people.dodged` are guesses; how often keepers die is in `docs/balance.md` |
| Litter, janitors and dirty restrooms: bins fill, restrooms get dirty and are shut to be mopped | ✅ on `main` and in the preview, approved from the GIFs; the user hasn't played it. The user asked for it, dirty restrooms included, and said yes to the design. Claude's choices: the look (made in code), $400 and $50 a day, and every `LITTER` number (`docs/balance.md`). Left out for now: vandals, painted work zones |

## Next up
- **Freshwater tank plants, all four done: Tape Grass, Stonewort, Amazon Sword and Red Tiger Lotus.** Tape Grass is built, its picture, size, wording and numbers approved (2027-01-01); on `main`, not in the preview. 52 px and 32 px for shallow tanks, $80, `cleans` 0.5, `sways` 3. `fresh` in `DECOR` is `salt` the other way round: refused in a salt tank, and its tank can't be filled with salt water. `use: "hide"` does nothing yet: neither river animal has `hide` in its `scenery`. From the user's picture (1024x1536, transparent):
  ```bash
  python3 tools/sprites/shrink_art.py pic.webp art/plants/tapegrass.png 52 --colours 8 --line
  # the short one is the same picture squashed to 60% of its height first
  python3 -c "from PIL import Image; im=Image.open('pic.webp').convert('RGBA'); im=im.crop(im.getchannel('A').point(lambda v:255*(v>=128)).getbbox()); im.resize((im.width,im.height*60//100),0).save('squash60.png')"
  python3 tools/sprites/shrink_art.py squash60.png art/plants/tapegrass-young.png 32 --colours 8 --line
  ```
  Stonewort is built, its picture, size, wording and numbers approved (2027-01-01); on `main`, not in the preview. 31 px, so no `shallow` picture, $80, `cleans` 0.5, `sways` 1. At 22 px the middle stem broke. From the user's picture (1536x1024, transparent):
  ```bash
  python3 tools/sprites/shrink_outline.py pic.webp art/plants/stonewort.png 31 .6 --line 241e17
  ```
  Amazon Sword (`swordplant`) is built, its picture, size, wording and numbers approved (2027-01-01); on `main`, not in the preview. 30 px (asked for 31; `--flat` trims a row), so no `shallow` picture, $80, `cleans` 0.5, `sways` 1. `shrink_art.py` broke up the stems. From the user's picture (1536x1024, transparent):
  ```bash
  python3 tools/sprites/shrink_outline.py pic.webp art/plants/swordplant.png 31 .4 --line 241e17 --flat
  ```
  Red Tiger Lotus (`tigerlotus`) is built, its picture, size, wording and numbers approved (2027-01-01); on `main`, not in the preview. 28 px, so no `shallow` picture, $80, `cleans` 0.5, `sways` 1. The thin stems broke at .4 and up, and in `shrink_art.py`. It stays red in both tanks, duller in the deep one. From the user's picture (1536x1024, transparent):
  ```bash
  python3 tools/sprites/shrink_outline.py pic.webp art/plants/tigerlotus.png 28 .25 --line 2b1814 --flat
  ```
- **Sunken Tree (`sunkentree`): built, its picture, size, wording, $450 and animations approved (2027-01-01); on `main`, not in the preview.** 112x53 px, 7x1 tiles, the 2 under the trunk open. Jaekelopterus swims under it on purpose (`use: "thread"`). Whoever goes under is drawn behind the trunk (`goUnder`, sea.js; the Sea Arch gets it too). Its roots may show above the rail of a shallow tank. Rhizodus is too big and goes around. `shrink_outline.py` lost the dark underside of the trunk. From the user's picture (1774x887, transparent):
  ```bash
  python3 tools/sprites/shrink_art.py pic.webp art/rocks/sunken-tree.png 53 --colours 12 --rare 2 --line
  ```
- **Turning shelters: all nine done, approved from the GIFs; the user hasn't played it.** All on `main` and in the preview; the Rock Den and Snow Cave have the user's own end pictures. The user's corrections: the door stays on its long wall, so it's round the side when turned ("It cant teleport to the side dude"), and a turned one is as deep as its front is long (3 x 14 and 8 x 6 were both turned down). Claude's choices: the widths, the ramps, and the flat roofs of the Night House and Stone Hut, which the fronts don't show. Save version 33.
- **Turning buildings: on `main` and in the preview; the user approved the looks but hasn't played it.** Done: the Turn button shows for everything that can turn (it was missing for shelters, plants, rocks, troughs and the log), and what can't says "Can't turn that." (`turns`, grid.js). The Tower has side and back views, approved. So does the carousel's ticket booth, approved: it moves to the end guests come from. **The Touch Pool, Playground and dig** have side and back views too, by their own scripts, with the kids' places turned to match, approved. The dig's skeleton stays the right way up in every view ("flipping it upside down and sideways looks weird"). (Opening them to guests from any side with the one picture was turned down: "these arent turned at all", and the dig's sign stood over the path behind it.) **The Forage Box turns** too, with the user's end-on picture, approved (`tools/sprites/forage_side.py`; save version 31). **So does the Carcass Hang** (`tools/sprites/carcass_side.py`, the user's bare frame): end-on its meat hangs between the posts, so the near post hides most of it. The user picked that over a slanted view, and turned down hanging it off the near end ("The hang meat is supposed to be between the two posts?"). **The three water filters turn** (`tools/sprites/filters.py`, side and back views built from the user's front pictures; save version 32), so the long ones can stand end-on along a tank's side wall: approved. Still open: the long enrichment props and Drone Dock don't turn; shelters, plants and rocks only flip.
- **Scenes of animals killing people:** the T. rex (eats them), the mammoth (trunk slam), the Ankylosaurus (club swat), the Carnotaurus (runs them down, headbutts them out of their shoes, eats them), the Megalodon (eats an aquarist in three gulps, burps up a flipper), the Mosasaurus (thrashes an aquarist, eats them, spits out the air tank) and the Dunkleosteus (creeps up on an aquarist, bites them across the middle, chews, swallows them folded in half) are in the game, all approved from GIFs, on `main` and in the preview. The Rhizodus's (death-rolls an aquarist by the arm, swallows them head first) is approved and on `main`, not in the preview. The Helicoprion's (hauls an aquarist in bite by bite, out of their air tank and mask) is approved and on `main`, not in the preview. In a pond the Rhizodus still has only the dust cloud; a lunge at a keeper from the shallows was offered, not answered. Not slapstick, in the user's words: "The humor in it is from the ragdoll and sanitized violence, not because the mosasaur pulled a prank." The map is seen from above, so whoever's thrown goes sideways and lands, never up into the sky. The look, in the user's words: Zoo Tycoon and RollerCoaster Tycoon, bloodless, "almost cartoonist violence", rag dolls and no gore. They said they're tempted to make more. Ideas offered, none agreed: Arctodus bear hug, Velociraptor tug of war. Settled with the user: plant eaters can kill too, and it's all or nothing (no "sometimes they live"); stress sets off the mammoth and the Ankylosaurus, loose or with a keeper in their pen.
- **The Utahraptor's human attack is approved, on `main` and in the preview** (`view/pounce.js`): it leaps feet first, kicks them flying, grabs them by the legs, shakes and slams them, trots off with them and eats them in a flurry of dust. How it got there: `docs/history.md`. Claude's choices: the guests' lines and how much room it needs (about 15 tiles, less and it's the dust cloud).
- **The Spinosaurus's guest attack (`view/fish.js`) is approved and on `main`**, not in the preview. How it goes: `docs/history.md`. On land only: somebody wading in a pond still gets the dust cloud.
- **The Andrewsarchus's art, six animations and guest attack (`view/thresh.js`) are approved, on `main` and in the preview.** How the attack goes: `docs/history.md`. He uses the Mud Wallow.
- **The Daeodon's art, six animations and guest attack (`view/plow.js`) are approved, on `main` and in the preview.** How the attack goes: `docs/history.md`.
- **The Thylacine's art and six animations are approved, on `main` and in the preview.** No wallowing. He hunts Dodos when hungry (the user's yes), by the size rule.
- **The Hyaenodon's art, six animations and guest attack (`view/drag.js`) are approved, on `main` and in the preview.** How the attack goes: `docs/history.md`. No wallowing. He hunts smaller animals (Dodo, Thylacine, Psittacosaurus) and is hunted by bigger ones (Andrewsarchus, Daeodon), by the size rule.
- **The Great Auk's art and seven animations are approved, on `main` and in the preview.** Thylacines and Hyaenodons hunt him when hungry, by the size rule. Stopped in deep water he bobs upright like a penguin (the idle); the user was told flat like a duck is a small code change.
- **The Kelenken's art, six animations and guest attack (`view/strike.js`) are approved, on `main` and in the preview.** How the attack goes: `docs/history.md`. No wallowing (Claude's choice, the user was told). By the size rule he hunts small animals when hungry (Dodo, Great Auk, Thylacine, Velociraptor and the like), and Andrewsarchus, Daeodon and the big theropods hunt him.
- **The Macrauchenia's art and six animations are approved, on `main` and in the preview.** Smilodons hunt it (the user's yes).
- **The Psittacosaurus's art is approved ("its perfect", one of the user's favorite dinosaurs), on `main` and in the preview.** Offered, not answered: whether he wallows, and whether Velociraptors hunt him (neither for now).
- **The Opabinia's art is approved, on `main` and in the preview.**
- **The Hallucigenia's art and six animations are approved, on `main` and in the preview**, made by code (no PixelLab). His feet slide a little when he walks (`docs/history.md`); told, not answered.
- **The Ichthyostega's art and seven animations are approved, on `main` and in the preview.** No wallowing; he climbs onto the Floating Log (both the user's call).
- **The Carcinosoma (second drawing) and his dart, float and settle movement are approved and on `main`**, not in the preview.
- **The Jaekelopterus is approved and on `main`**, not in the preview. He strokes and glides (`darts` with `glide`).
- **The Rhizodus's art and four clips are approved and on `main`**, not in the preview. Near a bank part of him lies over the land, like every long pond swimmer, only he's the longest; the user was told.
- **Idea waiting for a yes:** a physics swim for the Stethacanthus, as a test of whether this works for vertebrates.
- **The Iguanodon's new art is approved, on `main` and in the preview.** It replaces the art the user had called "a fuckin mess"; only his `sprite` entry changed.
- **The Sacabambaspis's new art is approved, on `main` and in the preview** (from the user's updated picture, 32 px).
- **Animal art. Follow `docs/animal-art.md`**: steps, prompts, everything the user has turned down, updating the preview, what's left. The user makes the pictures and has a few more ready; after those they want to talk over which animals to do before PixelLab resets.
- **PixelLab: 1,002 of 6,426 (15.6%) left on 2027-01-02, after the Brachiosaurus (16), the Guanlong (8), the Stegosaurus (12, and 8 lost to a run Claude started before the user had said yes), the Compsognathus (8), the Shonisaurus (12), the Desmatosuchus (8), the Postosuchus (10), the Nothosaurus (16), the Helicoprion (6), the Platyhystrix (8), the Moschops (8), the Estemmenosuchus (12) and one 10-generation run for Coastal ground clumps (the user's ask; 12 picked, approved and on `main`, not in the preview; for sale in the build menu: offered, not asked for). Resets January 6 (2027), per the user.** They can't buy more before then. Generations are for the animals only, and only with the user's yes: an earlier session spent 260 on plants without asking and they were not happy. Tell them the share left after every batch.
- **Later, with more PixelLab usage: "dynamic idles"** (the user's idea): something more interesting an animal does now and then, on top of the plain idle. The plain idle is only standing and breathing, made by code (`docs/animal-art.md`). Most finished animals still have busier idles; the user hasn't said whether to redo those.
- **Later, with more PixelLab usage: real wallowing clips** (rolling and squirming) for the animals that use the wallows. Until then they lie in the mud with the resting loop. A `wallow` strip would go in where `stillFrame` (renderer.js) picks `rest`.
- **Later, with proper path decorations** (the user's call): scenery along the paths raises guest satisfaction. Until then plants and rocks don't count toward stars.

## Waiting for the user
Don't settle these without them.
- Every number and open decision in `docs/balance.md`: starting periods, whether species keep their stars, the Research Lab's fate, failed trips, sea samples, scientists.
- A big park runs out of research again eventually. Offered: something repeatable to spend points on.
- Offered, not answered: tabs for the Time Travel Lab's Reports button; a life story on an animal's page; small animals bonking a fence for show when unhappy; tinting the Water Filter's porthole as it clogs; small crates on the cart; an animated drone; redrawing the older buildings from the user's pictures; themed areas; custodians; more enrichment (browse tower, scent post, leaf pile, kelp arch, ice block, feeding shows).
- Scientists have no art (drawn as guards with a label); the user hasn't been asked for any.
- Snow settles in every pen, desert included; the user hasn't commented.
- Being at home in the Modern Sea gives the Megalodon the favorite-sea bonus with none of the other seas' trouble; not asked.

## Settled by the user: don't reopen
- **Prices:** never raise one. A rebalance that raised some was turned down ("anything decent cost way too" much already). No half price for repeat clones, no herds for sale, no loan, nothing free. Arthropleura plus three labs getting stuck stays in.
- **Progress:** drones find an animal at the same stars it takes to clone it. No drone automation from the start (Autopilot is an upgrade). They don't want new animals to be hard to unlock. Each animal and plant is found only in its own period.
- **Stars** are animal appeal plus guest satisfaction, nothing else.
- **Bored animals and fences:** no minimum pen width; overcrowding kills by disease and stress.
- **Weather:** "I only really want weather to affect animals." Animals don't react to keepers, storms or crowds ("its fine as is").
- **Coastal biome, Freshwater tanks and "sea" to "aquatic" wording** (2027-01-01): approved and on `main`, not in the preview. Coastal is a land biome (driftwood, kelp, tide-pool rocks and shells of its own, each lying one of eight ways). An animal has one favorite biome and **at most one secondary** (the user's rule; a test holds it). Coastal first: Great Auk, Nothosaurus, Tanystropheus, Compsognathus; second: Spinosaurus, Ambulocetus, Scelidosaurus, Dodo, Carnotaurus (the user's list; Tanystropheus, and Compsognathus keep the comfort range they had). ❓ Claude's numbers; comfort 20 to 90 °F; both water colors.
- **Water and path icons in the build menu** came out scrambled once Coastal made the terrain sheet taller (`menu.js` had its old height typed in). Fixed on `main`, not in the preview; the height now follows the biome list, and the smoke test checks every menu icon's sheet size.
- **Nothosaurus** is a Coastal animal, not a tank one (the user's call: "hauled out on the sand", "massive water need"): on `main`, not in the preview. Water 75%, the most of any shore animal; over six days he was 20% on land, nearly all of it basking, 25% shallow, 55% deep. Save v35 crates any in an older park's tank. ❓ Claude's numbers. His art, still to make, needs walk, swim and a float line; hauled out with his mouth open is how the user sees him.
- **Freshwater tanks with land in them** (a slice through a river behind glass; the fully flooded Freshwater tank is a different thing and wanted): dropped. Don't bring them back unless asked. Big animals wade and only swim in deep water: keep that.
- **Fish** never lie down or sleep. The Anomalocaris never sleeps; the Arthropleura sleeps with his eyes open; the Sacabambaspis has no jaws and his mouth never shuts; the Megalodon's, the Rhizodus's and the Helicoprion's stay open; everyone else's shuts except to eat and attack.
- **Raptors attack Dryosaurus** and **Anomalocaris hunt Trilobites** (`hunts`), but not Opabinia: the user said no for now, to make mixed Cambrian tanks. The Eryops is Carboniferous and the Trilobite Silurian. The Arctodus's site is Riverbluff Cave, Springfield, Missouri. The Mammoth likes tundra first, grassland second.
- **Interface:** no Play button; favorites aren't marked on the Biome tab.
- `claude/gifted-meitner-bae3jt` (an alternate Cotylorhynchus walk) is dead.

## The user's taste
- They find interfaces and looks hard to describe: show pictures and let them react. For the interface that's Park Lodge (mockups: https://claude.ai/artifact/Pkh2JYEd7Rnw427AaNayxM).
- Buildings: modern naturalist architecture "with a dash of official park facility sterility". Nothing kooky or theme-park, no worn rubble, and draw the real thing. Shops are "Bass Pro Shops style" (`docs/systems.md` "The shops").
- Ground: the "storybook" look. The water's motion is approved as it is.
- Animals: fine true-size pixels and clean shading, not realism. Shading or markings added by script were turned down.
- **The user makes the art for animals, plants, rocks and enrichment themselves.** Describe what's needed or write a prompt; don't draw or generate it. Bring their picture to game size (`tools/sprites/shrink_art.py`) and show it in the game for a size and footprint before committing.
- **Bigger water filters:** ✅ Sand Filter and Pump House, from the user's pictures, in place of the filter technologies (`docs/filter-prompts.md`). On `main` and in the preview. The window goes green, then brown, as it clogs (the user liked the GIF). Aquarists, the Water Filter and the Lagoon Wall are research tiles that cost points, 200 in all with the Aquarium Wall, as before. A filter between two tanks keeps the one it had, and its panel picks between them.
- **Guests at the glass** (`src/sim/shows.js`): ✅ on `main` and in the preview; the user said yes to both GIFs. Park stars barely move with it (`SHOW.fun`); the user was offered a bigger bump. **Souvenirs after a show** (the user's yes): ✅ on `main` and in the preview. A "Keep out" switch is parked.
- Plants: prompts are in `docs/plant-prompts.md`; keep the plant part short and literal and the two style paragraphs word for word. Every trunk comes out the Oak's red-brown, so `--bark` sets each afterwards; `--leaf` turns leaves away from yellow-green; `--line` on small plants. The Coastal set (the user's ask): **Monterey Cypress, Screw Pine and Beach Grass are in, sizes and colours approved**, on `main`, not in the preview (`shrink_art.py`: `84 --leaf 104`, `76 --rare 3 --leaf 100`, `32 --colours 7`; nothing by hand; the cypress has a `card` of its own, the same picture without the empty half that centres its trunk). **Sea Holly** is in too, approved (`shrink_outline.py <picture> art/plants/seaholly.png 32 .5`, a new outline because the shrunk one broke up), and so is **Sea Thrift** (`shrink_outline.py <picture> art/plants/seathrift.png 24 .4 --line 24201e --flat`, 23 px) and **Beach Morning Glory** (`16 .4 --line 2c1a20`, 64x16; `flat`, so animals walk over it like a wallow), all three on `main`, not in the preview. That's all six. Then Weeping Willow, Papyrus, Pitcher Plant and Marsh Marigold; the user picks the order.

## Rules that bite
- Every animation goes to the user as a GIF and waits for a yes before it is committed, pushed or published. A stop hook asks for uncommitted work to be committed; this rule wins.
- Don't merge or publish without the user's say-so. Only a Claude Code session can update the Artifact (`CLAUDE.md` "Publish").
- **The preview is only updated when the user asks for it by name** (2027-01-01). It's behind `main` from the Carcinosoma on.
- **The preview holds at most 512 files**, so only the sheets go up (`tools/sprites/sheets.py`), never the originals.
- **Never regenerate finished art**: animal frames in `art/source/` are cleaned pixel by pixel, and many plants were finished by hand after `shrink_art.py`, so running it again loses that. `docs/history.md` says which ("don't re-run it").
- The user's own animal edits come through the Pixel Editor artifact (https://claude.ai/artifact/EM2pt152SMWcat2DraeLHj; loop in `tools/pixeled/README.md`) and `tools/sprites/pixelpull.py`, then `strips.py`. Its pack still has the old frames of the first ten animals: rebuild it (`pixelpack.py`) and republish before the user edits the new ones. The strip builder drops repeated end frames, so edits to those never reach the game.
- `SAVE_VERSION` is 30. New save fields get a default in `migrate()`; bump the version when an old save needs converting.
- A building's footprint is `bldSize(def, b.rot)` / `bldTiles`, never `def.w` x `def.h`; who uses it from where is `frontTiles` (grid.js).
- Every new plant needs a line in `FLORA` (progress.js; a test checks). A new plant menu also goes in `PRESTIGE.looks.menus`.
- Keep `art/buildings/kiosk-back.png` and `kiosk-side.png`: the game doesn't load them, but `buildings.py` builds the stands from them.
- PixelLab works only inside Claude Code's cloud proxy; `create-tiles-pro` keeps its images on a blocked host (`create-tileset` and `generate-with-style-v2` return them). `tests/smoke.js` needs Playwright and Chromium, which aren't in `package.json`.

## Not checked, or still a guess
- ❓ Nearly every price, strength and timing is Claude's guess until the user says otherwise: the 39 blocks' numbers (`provisional`), shops, rides, items, wallows, `SHORE`, `PLAY`, `WEATHER`, `GUESTS`, traits, herds, hunts, `RIDES` (carousel wear and breakdowns). None of the balance has been played by hand by an assistant.
- ❓ On a real phone the user has tried only the tanks (smooth). Not tried: touch in general, swimming, shops, weather, shadows, a five star park (about 815 guests).
- ❓ Whether staff should prefer or move faster on paths isn't decided.
- The Move tool doesn't pick up clutter or water plants. The front windows still show painted seaweed over the animals.

## After the beta
- Plant tags, browsing, hiding and the Cover meter; more species.
- Staff morale and break rooms, a museum, more rides, power plants.
- **GitHub Pages (proposed):** the `chatgpt/github-pages-launch` branch adds a deployment workflow. To use it: review, merge, pick GitHub Actions under Settings > Pages. Not verified; browser saves there are separate from the Artifact's.

## Tests
- ✅ 2027-01-02: `tests/sim.test.js` 365/365, `tests/roster/` 100/100, `tests/smoke.js` ok (4 days, 0 escapes, 0 starving). Once, with several browsers running at the same time, the smoke test failed on "damaged fence mark"; it has passed every time since.
