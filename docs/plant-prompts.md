# Plant prompts

The style the user settled on for redrawing every plant: the same AI, **the user's new Oak picture attached every time**, and the same two style paragraphs word for word. Only the plant line changes. Done already: Oak, Sunflower, Cycad, Magnolia, Sequoia, Ginkgo, Black Spruce, Saguaro, Creosote, Acacia, Baobab, Eastern Redbud, Grass Tree, Pampas Grass, Coneflower, Wild Tulip, Kapok, Banyan, Coconut Palm, Banana, Bamboo, Monstera, Hibiscus, Bird of Paradise, Heliconia, Elephant Ear, Dwarf Willow, Dwarf Birch, Cotton Grass, Arctic Poppy, Reindeer Moss, Bald Cypress, Mangrove, Cattails, Common Reeds, Lily Pads, Giant Kelp, Coral, Sea Lilies, Horsetail, Prototaxites (new), Tree Fern, Cooksonia (new), Monkey Puzzle, Scale Tree, Archaeopteris, Calamites, Glossopteris, Williamsonia, Wattieza (new), Cordaites (new), Walchia (new), Pleuromeia (new), Dicroidium (new), Bjuvia (new), Dawn Redwood (new), Tempskya (new), Weichselia (new). The old Welwitschia matches them, so it stays (the user's call). Every old plant is redrawn. None are left; the Coastal set at the end is new. For a new one, check what it really looked like, then write one plant line like the Weichselia's below. The tiny plants (under about 35 px) need a few big parts and hardly any detail. If the leaves come out olive, that's fine: `shrink_art.py --leaf` sets the green afterwards.

Attach the big Oak picture, then paste one whole block.

## Prehistoric

### Weichselia (done; kept as the pattern for the next one)

A tough fern of open, often burnt ground: an upright stem with aerial roots, and big stalks that each carry fronds spread like the fingers of a hand (up to 1.5 m). It must not look like the Tree Fern, the Cycad or the Horsetails.

```
Use the attached picture only for the art style: pixel size, outline, shading and colours. Do not copy the shape of the tree in it.

16-bit pixel art game sprite with clearly visible square pixels, thin dark outline, large simple shapes, four or five flat shades per material with hard edges between them, muted natural colours, light from the top left, dark shadow on the underside of each leaf clump. No smooth gradients, no realistic texture, no tiny details, no ground, no shadow on the ground, transparent background. The whole plant is visible, with clear empty space on all sides.

A single prehistoric Weichselia fern, short and bushy, with a short, thick, dark brown stem held up by five thick roots that spread out at the bottom like stilts. From the top of the stem grow five long, bare, reddish-brown stalks that spread out like a fan. At the end of each stalk is one large leaf shaped like an open hand, with five thick, pointed, feathery fingers. The leaves are dusty olive-green with paler edges. There are clear gaps between the leaves. No single trunk, no palm shape, no flowers, no fruit, no grass.
```

## Coastal (done)

Monterey Cypress, Screw Pine, Beach Grass, Sea Holly, Sea Thrift and Beach Morning Glory are all in the game. Picked by Claude to cover warm and cold shores, with shapes and colours the other plants don't have. Tiny plants need chunky pictures: the user's first Beach Grass had thin, fine leaves and broke up, and a second one in very large blocks, nearly at game size, shrank cleanly. So ask for one like it: "Drawn as a very small sprite, about 32 pixels wide, with very large square pixels, a one-pixel dark outline and only two or three shades per colour." A picture drawn at 40 px and shrunk to 28 had its outline break up (the user called the Sea Holly's a mess): `tools/sprites/shrink_outline.py` shrinks the colours alone and draws the outline new. They go under Nature > Modern > Coastal.

### Monterey Cypress

Monterey Cypress: the big tree of the set: a windswept crown in flat layers. Done: 84 px, 3x1, $300.

```
Use the attached picture only for the art style: pixel size, outline, shading and colours. Do not copy the shape of the tree in it.

16-bit pixel art game sprite with clearly visible square pixels, thin dark outline, large simple shapes, four or five flat shades per material with hard edges between them, muted natural colours, light from the top left, dark shadow on the underside of each leaf clump. No smooth gradients, no realistic texture, no tiny details, no ground, no shadow on the ground, transparent background. The whole plant is visible, with clear empty space on all sides.

A single old Monterey cypress tree, bent by sea wind. It has a short, thick, twisted, pale grey-brown trunk that leans to the right, and a few thick bare branches that all reach to the right. On top are three wide, flat, dense layers of dark green leaves, one above the other, all swept to the right. The tree is wider than it is tall. There are clear gaps between the layers. No round crown, no flowers, no cones, no rocks.
```

### Screw Pine

Screw Pine: Pandanus, a small tropical beach tree on stilt roots. Done: 76 px (smaller, the leaves turn to fuzz), 2x1, $180. Keep it clear of the Mangrove (round crown) and the Weichselia (hand-shaped leaves).

```
Use the attached picture only for the art style: pixel size, outline, shading and colours. Do not copy the shape of the tree in it.

16-bit pixel art game sprite with clearly visible square pixels, thin dark outline, large simple shapes, four or five flat shades per material with hard edges between them, muted natural colours, light from the top left, dark shadow on the underside of each leaf clump. No smooth gradients, no realistic texture, no tiny details, no ground, no shadow on the ground, transparent background. The whole plant is visible, with clear empty space on all sides.

A single screw pine, a small tropical beach tree. It has a thin, pale grey trunk held up by six straight, thick roots that spread out at the bottom like tent poles. The trunk splits into three short, bare branches. Each branch ends in one big tuft of long, narrow, pointed, sword-shaped green leaves that bend down at the tips. Under the middle tuft hangs one large, round, bumpy orange fruit. No palm fronds, no needles, no flowers, no coconuts.
```

### Beach Grass

Beach Grass: the everyday dune filler. Done: 32 px, 1x1, $40. Lower and plainer than the Pampas Grass and the reeds.

```
Use the attached picture only for the art style: pixel size, outline, shading and colours. Do not copy the shape of the tree in it.

16-bit pixel art game sprite with clearly visible square pixels, thin dark outline, large simple shapes, four or five flat shades per material with hard edges between them, muted natural colours, light from the top left, dark shadow on the underside of each leaf clump. No smooth gradients, no realistic texture, no tiny details, no ground, no shadow on the ground, transparent background. The whole plant is visible, with clear empty space on all sides.

A single clump of beach grass from a sand dune. About ten long, thin, pointed, pale grey-green leaves grow from one point at the bottom and bend over to both sides. Three straight, pale straw-coloured stalks stand up above the leaves, each ending in one narrow, plain, straw-coloured seed head. Low and wide. No fluffy plumes, no flowers, no cattails, no sand.
```

### Sea Holly

Sea Holly: the blue one: nothing else in the game has that colour. Done: 32 px, 1x1, $60.

```
Use the attached picture only for the art style: pixel size, outline, shading and colours. Do not copy the shape of the tree in it.

16-bit pixel art game sprite with clearly visible square pixels, thin dark outline, large simple shapes, four or five flat shades per material with hard edges between them, muted natural colours, light from the top left, dark shadow on the underside of each leaf clump. No smooth gradients, no realistic texture, no tiny details, no ground, no shadow on the ground, transparent background. The whole plant is visible, with clear empty space on all sides.

A single small sea holly plant, low and bushy. It has five large, stiff, silvery blue-grey leaves with a few big, sharp points along the edges, like holly leaves. Above the leaves are three round, bright steel-blue flower heads shaped like thimbles, and each one sits on a collar of pointed, silvery-blue leaves like a star. A few large, simple parts only. No red berries, no green leaves, no petals.
```

### Sea Thrift

Sea Thrift: pink pompoms from cold, rocky coasts, for the Great Auk's side of things. Done: 23 px, 1x1, $40.

```
Use the attached picture only for the art style: pixel size, outline, shading and colours. Do not copy the shape of the tree in it.

16-bit pixel art game sprite with clearly visible square pixels, thin dark outline, large simple shapes, four or five flat shades per material with hard edges between them, muted natural colours, light from the top left, dark shadow on the underside of each leaf clump. No smooth gradients, no realistic texture, no tiny details, no ground, no shadow on the ground, transparent background. The whole plant is visible, with clear empty space on all sides.

A single small sea thrift plant. At the bottom is one low, round, dense green cushion of short grass-like leaves. Out of the cushion grow five short, straight, bare stalks at slightly different heights, and each one ends in one round, bright pink flower head like a ball. A few large, simple parts only. No leaves on the stalks, no separate petals, no rocks.
```

### Beach Morning Glory

Beach Morning Glory: a vine that lies on the sand; animals could walk over it, like lily pads. Done: 64x16 px, 4x1 and flat, $60; vines laid end to end join up.

```
Use the attached picture only for the art style: pixel size, outline, shading and colours. Do not copy the shape of the tree in it.

16-bit pixel art game sprite with clearly visible square pixels, thin dark outline, large simple shapes, four or five flat shades per material with hard edges between them, muted natural colours, light from the top left, dark shadow on the underside of each leaf clump. No smooth gradients, no realistic texture, no tiny details, no ground, no shadow on the ground, transparent background. The whole plant is visible, with clear empty space on all sides.

A single beach morning glory vine lying flat on the ground, seen from above at a slight tilt. Two long, thin, reddish-purple stems spread out to the left and to the right. Along them are about eight thick, glossy, round green leaves, each with a notch in the end. Between the leaves are three large, open, pink-purple flowers shaped like trumpets, with darker centres. Very low and very wide. Nothing stands upright. No lily pads, no water, no sand, no pot.
```

## Freshwater tanks (to do)

Plants for the bottom of a Freshwater tank, where kelp, coral and sea lilies can't grow; under Nature > Water. Picked by Claude: sizes, prices and numbers are guesses, and the user hasn't seen them. Each is a `DECOR` entry, **added at the end of the list**, with `water: "sea"` (the bottom of a tank) and a new `fresh: true`, which still has to be built: refused in a salt tank, and a tank they grow in can't be filled with salt water. Over about 31 px one needs a `shallow` picture. One plant at a time: they all touch the same lines of `data.js`.

### Tape Grass

Tape Grass: Vallisneria: the tall one, the freshwater answer to Giant Kelp. About 48 px, with a short picture of about 30 px for shallow tanks, $80, sways 3, cleans 0.5.

```
Use the attached picture only for the art style: pixel size, outline, shading and colours. Do not copy the shape of the tree in it.

Pixel art game sprite drawn as a very small sprite, about 48 pixels tall, with very large square pixels, an even one-pixel dark outline, large simple shapes, and only three shades per colour with hard edges between them. Muted natural colours, light from the top left. No smooth gradients, no tiny details, no ground, no shadow on the ground, no water, no bubbles, transparent background. The whole plant is visible, with clear empty space on all sides.

A single clump of tape grass, an underwater river plant. Seven long, flat, ribbon-shaped bright green leaves grow straight up from one point at the bottom, each the same width all the way up with a rounded tip, gently curving to both sides like ribbons in a current. The leaves are different heights. Tall and narrow. No flowers, no seed heads, no stalks, no roots.
```

### Stonewort

Stonewort: Chara: the old one. Stoneworts go back to the Devonian, so they fit Jaekelopterus and Rhizodus. Low filler, about 22 px, $80, sways 1, cleans 0.5.

```
Use the attached picture only for the art style: pixel size, outline, shading and colours. Do not copy the shape of the tree in it.

Pixel art game sprite drawn as a very small sprite, about 22 pixels tall, with very large square pixels, an even one-pixel dark outline, large simple shapes, and only three shades per colour with hard edges between them. Muted natural colours, light from the top left. No smooth gradients, no tiny details, no ground, no shadow on the ground, no water, no bubbles, transparent background. The whole plant is visible, with clear empty space on all sides.

A single low clump of stonewort, an underwater plant. Five short, thick, upright grey-green stems, each with three rings of short, stubby, upward-curving branches, like a tiny bottle brush with gaps between the rings. Low, wide and bushy. No leaves, no flowers, no cones, no roots.
```

### Amazon Sword

Amazon Sword: The broad-leaved one. About 30 px, $80, sways 1.

```
Use the attached picture only for the art style: pixel size, outline, shading and colours. Do not copy the shape of the tree in it.

Pixel art game sprite drawn as a very small sprite, about 30 pixels tall, with very large square pixels, an even one-pixel dark outline, large simple shapes, and only three shades per colour with hard edges between them. Muted natural colours, light from the top left. No smooth gradients, no tiny details, no ground, no shadow on the ground, no water, no bubbles, transparent background. The whole plant is visible, with clear empty space on all sides.

A single Amazon sword plant, an underwater plant. Eight broad, pointed, sword-shaped fresh green leaves on short stems spread out from one point at the bottom like a fan, the middle ones upright and the outer ones bending over. Each leaf has one pale line down its middle. As wide as it is tall. No flowers, no thin grass blades, no roots.
```

### Red Tiger Lotus

Red Tiger Lotus: The colour: nothing else on a tank floor is dark red. About 24 px, $80, sways 1.

```
Use the attached picture only for the art style: pixel size, outline, shading and colours. Do not copy the shape of the tree in it.

Pixel art game sprite drawn as a very small sprite, about 24 pixels tall, with very large square pixels, an even one-pixel dark outline, large simple shapes, and only three shades per colour with hard edges between them. Muted natural colours, light from the top left. No smooth gradients, no tiny details, no ground, no shadow on the ground, no water, no bubbles, transparent background. The whole plant is visible, with clear empty space on all sides.

A single red tiger lotus growing underwater. Six big, round, wavy-edged leaves, deep wine red with a few darker spots, each on its own short, thin stem, all growing from one point at the bottom. The leaves are at different heights and tilt in different directions. Low and wide. No flower, no floating leaves, no lily pads, no green leaves, no roots.
```

### Sunken Tree

Sunken Tree (the user's idea): a drowned trunk on the bottom with a big tangle of roots at one end. A building like the Sea Arch, not a `DECOR` piece: about 96x48 px, 6x1, $450, with open tiles under the trunk to swim through. On a building `fresh` already means "not in a tank", so this one needs a name of its own (`river`) for "freshwater tanks only".

```
Use the attached picture only for the art style: pixel size, outline, shading and colours. Do not copy the shape of the tree in it.

Pixel art game sprite drawn as a small sprite, about 96 pixels wide and 48 pixels tall, with very large square pixels, an even one-pixel dark outline, large simple shapes, and only four shades per colour with hard edges between them. Muted natural colours, light from the top left. No smooth gradients, no tiny details, no ground, no shadow on the ground, no water, no bubbles, transparent background. The whole tree is visible, with clear empty space on all sides.

A dead tree lying on its side at the bottom of a river, seen from the side. On the left is a big, round tangle of thick, twisted, bare roots, as tall as the whole picture, with a few large open holes between the roots. From it one long, thick, dark brown trunk runs to the right, held up off the ground like a low bridge, with one wide, empty, open space underneath it. The right end of the trunk is broken and jagged and rests on the ground, with one short, bare, broken branch pointing up. A few patches of dull green algae on top of the trunk. No leaves, no thin twigs, no fish, no plants.
```
