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

## Coastal (four of six done)

Monterey Cypress, Screw Pine, Beach Grass and Sea Holly are in the game; Sea Thrift and Beach Morning Glory are to do. Picked by Claude to cover warm and cold shores, with shapes and colours the other plants don't have. The two to do are tiny: the user's first Beach Grass had thin, fine leaves and broke up, and a second one in very large blocks, nearly at game size, shrank cleanly. So ask for that: "Drawn as a very small sprite, about 32 pixels wide, with very large square pixels, a one-pixel dark outline and only two or three shades per colour." A picture drawn at 40 px and shrunk to 28 had its outline break up (the user called the Sea Holly's a mess): `tools/sprites/shrink_outline.py` shrinks the colours alone and draws the outline new. Sizes and prices of those to do are Claude's guesses. They go under Nature > Modern > Coastal.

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

Sea Thrift: pink pompoms from cold, rocky coasts, for the Great Auk's side of things. About 16 px, 1x1, $40.

```
Use the attached picture only for the art style: pixel size, outline, shading and colours. Do not copy the shape of the tree in it.

16-bit pixel art game sprite with clearly visible square pixels, thin dark outline, large simple shapes, four or five flat shades per material with hard edges between them, muted natural colours, light from the top left, dark shadow on the underside of each leaf clump. No smooth gradients, no realistic texture, no tiny details, no ground, no shadow on the ground, transparent background. The whole plant is visible, with clear empty space on all sides.

A single small sea thrift plant. At the bottom is one low, round, dense green cushion of short grass-like leaves. Out of the cushion grow five short, straight, bare stalks at slightly different heights, and each one ends in one round, bright pink flower head like a ball. A few large, simple parts only. No leaves on the stalks, no separate petals, no rocks.
```

### Beach Morning Glory

Beach Morning Glory: a vine that lies on the sand; animals could walk over it, like lily pads. About 14 px, flat, $40.

```
Use the attached picture only for the art style: pixel size, outline, shading and colours. Do not copy the shape of the tree in it.

16-bit pixel art game sprite with clearly visible square pixels, thin dark outline, large simple shapes, four or five flat shades per material with hard edges between them, muted natural colours, light from the top left, dark shadow on the underside of each leaf clump. No smooth gradients, no realistic texture, no tiny details, no ground, no shadow on the ground, transparent background. The whole plant is visible, with clear empty space on all sides.

A single beach morning glory vine lying flat on the ground, seen from above at a slight tilt. Two long, thin, reddish-purple stems spread out to the left and to the right. Along them are about eight thick, glossy, round green leaves, each with a notch in the end. Between the leaves are three large, open, pink-purple flowers shaped like trumpets, with darker centres. Very low and very wide. Nothing stands upright. No lily pads, no water, no sand, no pot.
```
