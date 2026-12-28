# Plant prompts

The style the user settled on for redrawing every plant: the same AI, **the user's new Oak picture attached every time**, and the same two style paragraphs word for word. Only the plant line changes. Done already: Oak, Sunflower, Cycad, Magnolia, Sequoia, Ginkgo, Black Spruce, Saguaro, Creosote, Acacia, Baobab, Eastern Redbud, Grass Tree, Pampas Grass, Coneflower, Wild Tulip, Kapok, Banyan, Coconut Palm, Banana, Bamboo, Monstera, Hibiscus, Bird of Paradise, Heliconia, Elephant Ear, Dwarf Willow, Dwarf Birch, Cotton Grass, Arctic Poppy, Reindeer Moss, Bald Cypress, Mangrove, Cattails, Common Reeds, Lily Pads, Giant Kelp, Coral, Sea Lilies, Horsetail, Prototaxites (new), Tree Fern, Cooksonia (new), Monkey Puzzle, Scale Tree, Archaeopteris, Calamites, Glossopteris, Williamsonia, Wattieza (new), Cordaites (new). The old Welwitschia matches them, so it stays (the user's call). Every old plant is redrawn. Left: 7 new prehistoric ones (HANDOFF.md lists them; check what each really looked like before writing its prompt). The tiny plants (under about 35 px) need a few big parts and hardly any detail. If the leaves come out olive, that's fine: `shrink_art.py --leaf` sets the green afterwards.

Attach the big Oak picture, then paste one whole block.

## Prehistoric

### Walchia (new: Permian, desert)

An early conifer whose twigs look like a Norfolk Island pine's. It must not look like the Black Spruce, the Archaeopteris or the Monkey Puzzle.

```
Use the attached picture only for the art style: pixel size, outline, shading and colours. Do not copy the shape of the tree in it.

16-bit pixel art game sprite with clearly visible square pixels, thin dark outline, large simple shapes, four or five flat shades per material with hard edges between them, muted natural colours, light from the top left, dark shadow on the underside of each leaf clump. No smooth gradients, no realistic texture, no tiny details, no ground, no shadow on the ground, transparent background. The whole plant is visible, with clear empty space on all sides.

A single prehistoric Walchia tree, small and slim, with a straight reddish-brown trunk and five flat, level layers of branches with wide gaps of bare trunk between them. The layers are widest at the bottom and smallest at the top. Each branch is straight, points sideways and slightly up, and is covered in short, thick needles. The needles are dusty grey-green. No drooping branches, no cones, no grass.
```
