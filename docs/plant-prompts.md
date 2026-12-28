# Plant prompts

The style the user settled on for redrawing every plant: the same AI, **the user's new Oak picture attached every time**, and the same two style paragraphs word for word. Only the plant line changes. Done already: Oak, Sunflower, Cycad, Magnolia, Sequoia, Ginkgo, Black Spruce, Saguaro, Creosote, Acacia, Baobab, Eastern Redbud, Grass Tree, Pampas Grass, Coneflower, Wild Tulip, Kapok, Banyan, Coconut Palm, Banana, Bamboo, Monstera, Hibiscus, Bird of Paradise, Heliconia, Elephant Ear, Dwarf Willow, Dwarf Birch, Cotton Grass, Arctic Poppy, Reindeer Moss, Bald Cypress, Mangrove, Cattails, Common Reeds, Lily Pads, Giant Kelp, Coral, Sea Lilies, Horsetail, Prototaxites (new), Tree Fern, Cooksonia (new), Monkey Puzzle, Scale Tree, Archaeopteris, Calamites, Glossopteris, Williamsonia, Wattieza (new), Cordaites (new), Walchia (new). The old Welwitschia matches them, so it stays (the user's call). Every old plant is redrawn. Left: 6 new prehistoric ones (HANDOFF.md lists them; check what each really looked like before writing its prompt). The tiny plants (under about 35 px) need a few big parts and hardly any detail. If the leaves come out olive, that's fine: `shrink_art.py --leaf` sets the green afterwards.

Attach the big Oak picture, then paste one whole block.

## Prehistoric

### Pleuromeia (new: Triassic, grassland)

A knee-to-head-high clubmoss: one thick stem, no branches, a tuft of leaves and one cone on top. Small on the map, so few big parts. It must not look like the Prototaxites, the Grass Tree or the Cycad.

```
Use the attached picture only for the art style: pixel size, outline, shading and colours. Do not copy the shape of the tree in it.

16-bit pixel art game sprite with clearly visible square pixels, thin dark outline, large simple shapes, four or five flat shades per material with hard edges between them, muted natural colours, light from the top left, dark shadow on the underside of each leaf clump. No smooth gradients, no realistic texture, no tiny details, no ground, no shadow on the ground, transparent background. The whole plant is visible, with clear empty space on all sides.

A single prehistoric Pleuromeia plant, short and simple, with one thick, straight, upright stem and no branches. The stem is pale green-brown with a few large diamond-shaped marks. At the top of the stem is a tuft of about ten long, thick, pointed green leaves that arch up and outwards. In the middle of the tuft stands one large, upright, egg-shaped cone, reddish-brown with a few big scales. The bottom of the stem swells into a small rounded bulb. No branches, no flowers, no visible roots, no grass.
```
