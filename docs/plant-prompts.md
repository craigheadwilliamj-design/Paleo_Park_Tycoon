# Plant prompts

The style the user settled on for redrawing every plant: the same AI, **the user's new Oak picture attached every time**, and the same two style paragraphs word for word. Only the plant line changes. Done already: Oak, Sunflower, Cycad, Magnolia, Sequoia, Ginkgo, Black Spruce, Saguaro, Creosote, Acacia, Baobab, Eastern Redbud, Grass Tree, Pampas Grass, Coneflower, Wild Tulip, Kapok, Banyan, Coconut Palm, Banana, Bamboo, Monstera, Hibiscus, Bird of Paradise, Heliconia, Elephant Ear, Dwarf Willow, Dwarf Birch, Cotton Grass, Arctic Poppy, Reindeer Moss, Bald Cypress, Mangrove, Cattails, Common Reeds, Lily Pads, Giant Kelp, Coral, Sea Lilies, Horsetail, Prototaxites (new), Tree Fern, Cooksonia (new), Monkey Puzzle, Scale Tree, Archaeopteris, Calamites, Glossopteris, Williamsonia, Wattieza (new), Cordaites (new), Walchia (new), Pleuromeia (new), Dicroidium (new), Bjuvia (new), Dawn Redwood (new). The old Welwitschia matches them, so it stays (the user's call). Every old plant is redrawn. Left: 2 new prehistoric ones (HANDOFF.md lists them; check what each really looked like before writing its prompt). The tiny plants (under about 35 px) need a few big parts and hardly any detail. If the leaves come out olive, that's fine: `shrink_art.py --leaf` sets the green afterwards.

Attach the big Oak picture, then paste one whole block.

## Prehistoric

### Tempskya (new: Cretaceous, wetland)

A fern whose trunk was a bundle of stems and roots, with small leaves growing out all over the upper part and no crown on top. Up to 6 m tall, 50 cm thick. It must not look like the Tree Fern (big leaves only at the top) or the Prototaxites.

```
Use the attached picture only for the art style: pixel size, outline, shading and colours. Do not copy the shape of the tree in it.

16-bit pixel art game sprite with clearly visible square pixels, thin dark outline, large simple shapes, four or five flat shades per material with hard edges between them, muted natural colours, light from the top left, dark shadow on the underside of each leaf clump. No smooth gradients, no realistic texture, no tiny details, no ground, no shadow on the ground, transparent background. The whole plant is visible, with clear empty space on all sides.

A single prehistoric Tempskya plant, with a thick, upright, dark brown trunk shaped like a tall, narrow cone, wider at the bottom and rounded at the top. The trunk looks like a bundle of thick ropes running up and down. The bottom half of the trunk is bare. The top half is covered all over with about twenty short, chunky, bright green fern leaves that stick straight out in every direction, on the front, the sides and the top, with bits of the brown trunk showing between them. All the leaves are the same small size. No big leaves at the top, no palm shape, no branches, no flowers, no grass.
```
