# Adding an animal's art: the whole job

For a fresh thread: this is all you need, plus `CLAUDE.md` and the animal's entry in `src/sim/roster.js`. How each finished animal was made is in `docs/history.md`; search it by name, don't read it through.

All 100 species are already in the game and playable. The ones with no `sprite` show as labelled blocks. The user sends a picture and a name; you turn it into six clips (seven for one that also swims, four for a fish).

## Rules
- **Stop for a yes three times:** (1) the still drawing, its size, and using PixelLab for the clips; (2) the clips, as GIFs; (3) merging to `main`. Nothing is committed before the clips are approved. Keep art they haven't approved out of the repo folder when you end a turn (a hook asks for uncommitted work to be committed).
- **PixelLab is scarce.** The balance is in `HANDOFF.md`, or `curl -s https://api.pixellab.ai/v2/balance`. A take is 1 generation in a 256 x 112 window, 2 in 256 x 176 (the Utahraptor's five takes in 256 x 112 cost 2 each). Three takes in 192 x 96 (Stethacanthus) and three in 240 x 96 (Ichthyosaurus) each cost about 6, and four in 128 x 80 (Great Auk) cost 3 each: a small window is not cheaper. Lately a take in 256 x 112 costs 2 (Hyaenodon, Kelenken), and the balance lags: right after a batch it can show half the real cost, so count on 2 a take. One take a clip first; more only where it's bad, with attack and lie down the likeliest. Tell the user before an animal goes past 12, and the share left after every batch.
- Relay the approval question at the end of the message, in words, naming each thing you'd do.

## Steps
1. **Look at the picture up close.** Mouth open? Ask for a shut one or offer to shut it: it can't hang open for good (the Megalodon is the exception the user made). Legs must be under the body, not splayed, and the near thigh must hang from the hip, not the base of the tail (the user caught this on the Utahraptor).
2. **Size.** The width in the park is about `body[0]` x 16 px, stepped to look right beside its neighbors. Draw at **double size and show at half** (`scale: 0.5`): shrunk straight to park size the Allosaurus was "yikes thats bad". Very long ones (Diplodocus) and big swimmers are drawn 1:1.
3. **Drawing:** `python3 tools/animals/snap.py picture.png --out $OUT/name --widths 100 200 --eye X Y`. Then finish the head by hand, pixel by pixel: shut mouth, a dark eye with a **one-pixel glint**. Show it next to two or three finished animals and a guest.
4. **Stand:** paste it in a frame with room for every clip (usually 320 x 112), feet's last row at y = 101, as `art/source/<name>/stand.png`. Also save the 256 x 112 middle of it as `w0.png` there (PixelLab's window; delete it after).
5. **Takes:** `python3 tools/sprites/animate.py <name> <clip> "<prompt>" --frames 16 --seeds 11 --subject "<look>" --first w0.png`, with `--open` for lie. Run the clips at once with `&`. Move the raw takes out of the repo. Look at every frame, large.
6. **Clean up.** Write a script for this animal; `tools/animals/example/` is the Scelidosaurus's, to copy from (`clean.py` helpers, `fix.py` the tail sway and rest, `fix2.py` the final clips). It isn't general: positions and colors in it are his. It snaps colors to the drawing's, drops specks, redraws the outline, puts the drawing's own head and eye back where they fit, and makes the tail sway by code. `rest` (16 frames) is made by code from lie's last frame: slow breathing, eye shut.
7. **Strips:** `python3 tools/sprites/strips.py <name> --shift 0 --anchor-y 101 --keep`. It prints the `box`. Delete frames left over from a longer version first.
8. **GIFs:** `python3 tools/sprites/gifs.py <name> --frame 320 112 --out $OUT/gifs --zoom 3 --s walk=2 idle=4.2 ...`, sent with SendUserFile. Check them yourself against the list below first.
9. **After the yes, the game:** in `roster.js` add the `sprite`, drop `tall`, set `color`, `provisional: DRAWN`, and make `body` long enough to cover the art. Then `python3 tools/sprites/sheets.py`. Decide `wallows` (comment above `SPECIES`, data.js) and ask if unsure. Offer a prey or hunting pairing if one is obvious.
10. **Check:** `npm test` (the sim, the roster and the browser parts can run at the same time); `node tools/animals/poses.mjs <id> $OUT` and look at the pictures; `node tools/animals/pens.mjs <fence> 1 <id> 4` for each fence, with a smaller neighbor, with a hunter, and `--unfed`.
11. **Docs:** the counts and the PixelLab balance in `HANDOFF.md`, the count in `AGENTS.md` section 4, "What's left" below, and a bullet for the animal in `docs/history.md` (size, generations, what was turned down, test pens); "(built early, at the user's request)" in `docs/plan.md`'s roster if it's out of order; anything odd about the art in `docs/architecture.md` "Drawing".
12. **Merge:** fetch first, `main` moves a lot. A conflict in `src/view/sheets.js` or `art/sheets/stands.png`: take either side, rerun `sheets.py`. The preview (below) only if the user asks for it.

## The sprite entry
```js
sprite: { name: "scelidosaurus", frame: [320, 112], frames: 16, anchor: [160, 101], scale: 0.5, cycle: 2,
          idle: { frames: 16, s: 4.2 }, lie: { frames: 10, min: 4 }, rest: { frames: 16, s: 4.4 }, eat: { frames: 16, s: 3.8 }, attack: { frames: 14, s: 1.9 },
          box: { east: [58, 11, 264, 103], west: [56, 11, 262, 103] } }
```
One that walks on four legs and on two (Postosuchus) also has `upright`: a `stride` strip with the frames and cycle of `walk`, and a short `rise` from one to the other (`docs/architecture.md`, "Drawing").

`cycle` is tiles walked per loop: set it so planted feet don't skate. Swimmers also have `swim` and `float`; copy the Ambulocetus (half scale) or Purussaurus (1:1).

## Prompts that work
Subject: the look in one sentence (build, colors, markings, "small round black eye with one tiny white glint, mouth shut"). End every motion with: *Strictly side view facing right the whole time. The markings stay fixed in place on the body, same shape, same colors, same dark outline, same body size. The camera does not move, no dust, no motion lines, no effects, no food, no plants, no grass.*

- **Walk:** a full slow heavy walk cycle on the spot, all four legs step in turn lifting each foot clearly and setting it down flat, diagonal pairs, two full steps, legs under the body, back, head and tail stay level.
- **Idle:** no prompt and no generations. Standing still and breathing, made by code from the still: the back rises and settles a pixel or two, the head and tail follow a beat later, the feet never move. It loops over and over, so nothing in it may stand out (no looking around, sniffing or shifting weight). The user's rule, 2026-12-30. Livelier "dynamic idles" come later (`HANDOFF.md`).
- **Eat (grazer):** leans forward over bent front legs, the neck reaches down in one smooth natural curve from the shoulders with the head tilted in line with it, snout at the ground, crops twice with small movements, then comes smoothly back up. "Empty mouth."
- **Attack:** one big move with the whole body, e.g. rears up with both front legs high, slams both feet down, head and shoulders drop with it, pushes back up. Hind feet planted.
- **Attack (theropod):** a bite, never a headbutt: draws the head back and up while the jaws open very wide, lunges forward with them gaping, snaps them shut at full reach, recovers with the mouth shut. "The lower jaw swings down from the hinge at the back of the head."
- **Eat (meat eater):** the body tips forward from the hips, tail up as a counterweight, **jaws open wide** above the ground, bite, head jerks up tearing, open and bite again, back up. PixelLab adds a red tongue whatever the prompt says: recolor the inside of the mouth to dark gum (74,30,30).
- **Lie:** like a cow: kneels on the front legs first so the chest lowers while the hips are still up, then the hind legs fold and the hips sink, belly flat, legs tucked, chin down, eye shut.
- **Lie (theropod):** like a bird sitting on a nest, feet staying forward under the belly. Asked to go slowly, PixelLab folded the legs out backward; asked plainly, it dropped in five frames. The Utahraptor's is the slow start of one take and the end of the other.
- **Swim:** crocodile swimming in place seen exactly from the side, legs folded back, the tail stays level at one height and ripples gently sideways, away from the viewer and toward, a slow small S wave. PixelLab won't leave a standing first frame: give it a swimming pose with the legs already tucked (made by hand from the drawing) as `--first`.
- **Swim, when PixelLab keeps pumping the tail up and down (Diplocaulus, three takes):** make it by code from the tucked pose. The tail is swung sideways, so it gets shorter where it points toward or away from us and rises a pixel or two when it's away; the feet trail a beat later.
- **Swim, a fish or an ichthyosaur (Stethacanthus and Ichthyosaurus, each right in one take):** the tail fin sweeps sideways, away from the viewer and then toward the viewer, so the tail looks shorter and longer in turn, staying level at one height, never rising and never dropping; a slow S wave runs from behind the head to the tail, the head sways very slightly. The Helicoprion's sweep was right too, but PixelLab let his tail drift 13 px up and down; that was leveled by code, sliding the columns behind the chest back to the drawing's height.
- **Swim, long and thin (Tanystropheus):** like a sea snake, one S wave from the shoulders to the tip of the tail, legs flat against the sides and still, neck stretched forward.

- **Many small parts, by code (Opabinia, no generations, approved the first time):** cut the user's picture into its parts at full size (areas closed in by the dark lines), pose each part there, then snap every frame to game pixels. Flaps lean and shorten from the root in a wave, a trunk bends along its middle line, eyes are drawn by hand at each frame's spot. Bent at full size it isn't blocky.
- **Legs, tentacles and spines, by code (Hallucigenia, no generations, approved the first time):** give each part a middle line and treat it as a ribbon: every point is so far along the line and so far to the side, so bending the line bends the part and never changes its length. The body is a ribbon too, and carries the roots of the rest. Legs reach for a planted foot by folding at a soft knee. Draw far legs, body, near legs, tentacles, the face again (so nothing covers the eye), then spines; snap to game pixels last, and move the body by whole game pixels only.
- **Stiff plates and joints, by code (Carcinosoma, no generations):** the dark lines of the user's picture close off every plate, leg joint and spine, so find the closed areas, give each its own ring of outline, and turn it at its joint. Round off the picture's pixel stairs before turning a piece, or its edge goes fuzzy. Plates run on a little under the next so no gap opens. Feet on the ground are held there by solving for the joints. A limb pointing toward us gets shorter.
- **Underwater, by physics (Carcinosoma):** keyframed, he was "very stiff and mechanical". Script only the muscles (the paddle stroke, the tail flick); thrust comes from the paddles' speed, drag bleeds it off, he rises and sinks slowly, and every joint is a loose damped spring, looser toward the tip, pushed by the water going past. Run it until it repeats, then take frames close together in the kick and far apart in the float.
- **A limb only bends the way the drawing curves.** The Jaekelopterus first folded his claws backward under his head to eat: "its elbow looks like its breaking". Curl each joint further along the curve it already has.
- **A long fish, by code (Rhizodus, no generations):** PixelLab takes at most 256 px, so one over about 224 px wide at double size has no room to move. Bend the user's full-size picture along its middle line as a sideways wave: a stretch turned toward or away from us gets shorter. Lift it only a hair when it's away (more reads as pumping up and down), and darken the stretches angled away, with a slanted edge. Then snap to game pixels, as `snap.py` does.
- **An open mouth is see-through between the jaws.** Each jaw keeps its own lip line and teeth, always the same length; only a small corner at the hinge is dark. A dark red fill that grew as the jaws opened was "rubber mouth".
- **Match the pixel size of the animals it lives with** (`scale`: 0.5 for most, 0.25 only for the tiny ones). One with finer pixels looks too sharp next to them.
- **Details thinner than a game pixel (spines, bristles) don't survive shrinking:** they turn to loose dots or mush. Leave them out of the rig and draw them on the finished frame at game size: a few, evenly spaced (every 3 px), each a solid dark line joined to the limb and turning with it.
- **Check the anatomy before drawing anything out:** where each limb joins, and how many there are. The first Carcinosoma was finished before anyone noticed it was wrong.
- **Six legs walk in two sets of three:** front and back of one side with the middle of the other, then swap. Each leg a third of a beat after the last looked wrong to the user ("they just move almost independently of one another"). Paddles, claws and tail keep the same beat.

## What the user has turned down
- **Eyes:** big white eyes ("anime girl eyes"); flashes and squints between frames.
- **Mouth:** permanently open, except on a fish whose picture has it open (the Megalodon, the Helicoprion, the Rhizodus: "He does NOT need his mouth closed"); a jaw that looks pasted on; food, meat or a red tongue in it, ever.
- **Redrawing a mouth PixelLab got right** (Estemmenosuchus): Claude replaced its open jaw to follow the see-through and no-red-tongue rules, and the user was furious ("The pixellab generations were fine!"). Show the take as it came first; change only specks unless they ask. His red tongue stays.
- **A grazer that eats with its mouth shut** (the same animal): ask for the mouth to open wide.
- **Attack** that's "literally just a little tail wiggle". **Idle** that's "barely there at all" (the breathing has to be visible), and later the opposite: "a little too much", looking around and sniffing on every loop.
- **Eating** with the mouth shut the whole time (a meat eater), and a headbutt from a theropod ("Bite please").
- **Eating:** a level head pasted on a sloping neck; a neck that bends inward; antlers that flip round as the head goes down. Horns, antlers and crests keep one shape and angle. One with arms uses them (Megatherium).
- **Lying down:** legs squashed or shrunk "like the lunar lander". Legs fold; they never get shorter.
- **Tails and swimming:** up-and-down bending on a fish, reptile or amphibian (whales do go up and down); a tail that swells, shrinks or hooks round toward the viewer ("HE LOOKS LIKE A LAVA LAMP!"); a front half that's one frozen picture; a lopsided fluke.
- **Body:** a head frozen while the body moves; feathers or limbs coming apart from it; a missing second thumb, foot or fin; stepped "tetris" backs; legs not under it.
- **Paddling legs** on a long thin swimmer ("noodles"), and a wave made by code by sliding columns of the picture ("too blocky and mechanical").
- **Mess:** stray pixels (they spot single ones), specks under a lying body, shimmer in the shading, motion streaks, PixelLab's dust and blood.
- "We want accurate movements": check how the real animal moved (the Cameroceras shoots backwards).

## Updating the preview
Only when the user asks for it by name; don't offer it. Say "updated the preview", not "published". The Artifact's slug is `e70e491e-1446-40fc-b2ec-64e3b4188aa0`; other sessions update it too.
1. `get_artifact` for the version, `list_files`, then `python3 tools/animals/preview-diff.py <commit it was last updated from>` (`fe732af` on 2026-12-31; replace this when you update it; if a lot differs, another session has updated it since, so try newer commits on `main`). Only `index.html` and `vendor/jersey-15/LICENSE.txt` should differ without you having changed them. Anything that's neither your change nor "same as" the old commit is somebody's: look first.
2. `read_file` each file you'll replace, `art/sheets/stands.png` included, or it answers 409.
3. `publish_files`, `mode: patch`, that `base_version`. An animal is usually `art/sheets/<name>.png`, `art/sheets/stands.png`, `src/sim/roster.js`, `src/view/sheets.js`. Never the originals from `art/animals/`.
4. `list_files` and the diff once more.

## What's left
34 of 100, at about 10 generations each. Cheap now (land walkers up to about 7 tiles, low enough for the 1-generation window): Desmatosuchus, Kentrosaurus, Doedicurus, Protoceratops, Hypsilophodon, Oviraptor, Ornitholestes, Compsognathus, Dire Wolf, Amphicyon. Better after PixelLab resets on January 6, 2027: tall ones (2 generations a take), swimmers and half-swimmers (an extra clip, and swims take retries), and the very long ones. This is Claude's sorting; the user has more pictures ready and wants to talk the list over after those.
