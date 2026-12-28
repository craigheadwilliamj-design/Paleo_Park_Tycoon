# Plant prompts

The style the user settled on for redrawing every plant: the same AI, **the user's new Oak picture attached every time**, and the same two style paragraphs word for word. Only the plant line changes. Done already: Oak, Sunflower, Cycad, Magnolia, Sequoia, Ginkgo, Black Spruce, Saguaro, Creosote, Acacia, Baobab, Eastern Redbud, Grass Tree, Pampas Grass, Coneflower, Wild Tulip, Kapok, Banyan, Coconut Palm, Banana, Bamboo, Monstera, Hibiscus, Bird of Paradise, Heliconia, Elephant Ear, Dwarf Willow, Dwarf Birch, Cotton Grass, Arctic Poppy, Reindeer Moss, Bald Cypress, Mangrove, Cattails, Common Reeds, Lily Pads, Giant Kelp, Coral, Sea Lilies, Horsetail, Prototaxites (new), Tree Fern, Cooksonia (new), Monkey Puzzle, Scale Tree, Archaeopteris, Calamites, Glossopteris, Williamsonia, Wattieza (new), Cordaites (new), Walchia (new), Pleuromeia (new), Dicroidium (new), Bjuvia (new). The old Welwitschia matches them, so it stays (the user's call). Every old plant is redrawn. Left: 3 new prehistoric ones (HANDOFF.md lists them; check what each really looked like before writing its prompt). The tiny plants (under about 35 px) need a few big parts and hardly any detail. If the leaves come out olive, that's fine: `shrink_art.py --leaf` sets the green afterwards.

Attach the big Oak picture, then paste one whole block.

## Prehistoric

### Dawn Redwood (new: Cretaceous, temperate)

Metasequoia: known from fossils before it was found alive. A neat pyramid with soft, bright leaves and a trunk that flares and folds at the bottom. It must not look like the Sequoia (tall bare trunk), the Black Spruce, the Bald Cypress or the Walchia.

```
Use the attached picture only for the art style: pixel size, outline, shading and colours. Do not copy the shape of the tree in it.

16-bit pixel art game sprite with clearly visible square pixels, thin dark outline, large simple shapes, four or five flat shades per material with hard edges between them, muted natural colours, light from the top left, dark shadow on the underside of each leaf clump. No smooth gradients, no realistic texture, no tiny details, no ground, no shadow on the ground, transparent background. The whole plant is visible, with clear empty space on all sides.

A single Dawn Redwood tree, tall, in a neat, narrow pyramid shape that is widest near the bottom and comes to a point at the top. The branches are seven thick, soft, feathery layers of leaves that point slightly upwards at the ends, with small dark gaps between them. The leaves are bright, light green. Below the leaves is a short stretch of bare orange-brown trunk that gets much wider at the bottom, with four or five deep vertical folds. No drooping branches, no moss, no cones, no visible roots, no grass.
```
