# Plant prompts

The style the user settled on for redrawing every plant: the same AI, **the user's new Oak picture attached every time**, and the same two style paragraphs word for word. Only the plant line changes. Done already: Oak, Sunflower, Cycad, Magnolia, Sequoia, Ginkgo, Black Spruce, Saguaro, Creosote, Acacia, Baobab, Eastern Redbud, Grass Tree, Pampas Grass, Coneflower, Wild Tulip, Kapok, Banyan, Coconut Palm, Banana, Bamboo, Monstera, Hibiscus, Bird of Paradise, Heliconia, Elephant Ear, Dwarf Willow, Dwarf Birch, Cotton Grass, Arctic Poppy, Reindeer Moss, Bald Cypress, Mangrove, Cattails, Common Reeds, Lily Pads, Giant Kelp, Coral, Sea Lilies, Horsetail, Prototaxites (new), Tree Fern, Cooksonia (new), Monkey Puzzle, Scale Tree, Archaeopteris, Calamites, Glossopteris, Williamsonia, Wattieza (new), Cordaites (new), Walchia (new), Pleuromeia (new), Dicroidium (new). The old Welwitschia matches them, so it stays (the user's call). Every old plant is redrawn. Left: 4 new prehistoric ones (HANDOFF.md lists them; check what each really looked like before writing its prompt). The tiny plants (under about 35 px) need a few big parts and hardly any detail. If the leaves come out olive, that's fine: `shrink_art.py --leaf` sets the green afterwards.

Attach the big Oak picture, then paste one whole block.

## Prehistoric

### Bjuvia (new: Triassic, tropical)

A cycad relative with whole, undivided leaves up to 1 m long and 30 cm wide. The crown and trunk are modelled on living Cycas. It must not look like the Banana (arching, torn leaves on a smooth green stalk), the Cycad or the Bird of Paradise.

```
Use the attached picture only for the art style: pixel size, outline, shading and colours. Do not copy the shape of the tree in it.

16-bit pixel art game sprite with clearly visible square pixels, thin dark outline, large simple shapes, four or five flat shades per material with hard edges between them, muted natural colours, light from the top left, dark shadow on the underside of each leaf clump. No smooth gradients, no realistic texture, no tiny details, no ground, no shadow on the ground, transparent background. The whole plant is visible, with clear empty space on all sides.

A single prehistoric Bjuvia plant, with a thick, straight, dark brown trunk covered in rough, chunky old leaf bases. At the top of the trunk is a ring of nine large, stiff, paddle-shaped leaves that spread out like a fan. Each leaf is straight, whole and smooth-edged, with a rounded tip and one pale line down the middle. The leaves are dark yellow-green. In the centre of the ring, where the leaves meet, is a small, round, rusty-orange cluster of seeds. No torn leaves, no drooping leaves, no smooth green stalk, no fruit, no flowers, no grass.
```
