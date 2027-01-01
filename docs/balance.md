# Research and time travel: numbers for review

Nothing here is final. These are Claude's first values, written down so the user can change them. They live in `src/sim/progress.js` and `SCIENCE` (`src/sim/config.js`); this page is a copy, so change both.

## Needs your decision
What's in the game now is only a stand-in for each.
1. **Starting periods:** Permian, Jurassic, Quaternary. One from each era, with cheap land animals and few that need a tank.
2. **Species' stars:** settled by the user: drones find an animal at the same stars it takes to clone it. 36 animals moved to more stars, from a list Claude proposed. Every price came down 15% at the user's word (3 Styracosaurus took them 20 days). The user wants no price raised, and none changed until they've played with the new upkeep. They don't follow the new stars: Stegosaurus (3.5 stars) is $18,700, Styracosaurus (3) $27,200.
3. **The Research Lab:** off the build menu. One in an older park stays, costs nothing a day and opens the Research board. Remove it or give it a new job.
4. **Failed trips:** kept from before: 5% plus the period's own risk, so 8% to 13%. The trip's cost is lost. No technology lowers it.
5. **Tank waters:** the samples used to come with scouting a site. Now the first discovery of an animal from such a site brings one.
6. **Fences and Research Storage:** fences are researched now, not opened by stars, and points have a limit (both the user's design). The costs and limits below are Claude's.
7. **Buildings behind stars:** guest facilities and other buildings can now have a star requirement, but none does. Which ones, if any?
8. **Scientists:** the wages and rates below, and whether they get art (drawn as guards with a label for now).
9. **Older parks:** finished drone research became the nearest technology (Mk II to Sample Bay, Mk III to Clean Samples, Mk IV to Sample Bay II). Fences already researched stay open. Any period with a scouted site or a known animal is open. Genomes are untouched. Researchers are let go without a refund.

## Points
| What | Now |
|---|---|
| A guest's finished look | the species' research value x 0.03 |
| The same guest, same species again | 25% of that, then 6%, and so on |
| A scientist's observation | the research value x 0.5, less if one was studied in the last 0.75 days |
| An observation takes | 18 to 30 park minutes |
| A scientist | $900 to hire, $120 a day, before skill |
| An aquarist | $800 to hire, $90 a day, before skill. The user's target: annoying, and one can only just feed and clean a medium tank by hand. No filter, starting cloudy (25 murk), eight days: busy 53% of the time with one Dunkleosteus, 90% with two, 99% with one Mosasaurus, and all three tanks stay about 25; two Mosasaurus reach 100 and die. A Clumsy aquarist loses a medium tank too (75 to 90 murk); a Handy one has a quarter of the day to spare. In a tank whose animal never calms down, over 56 days: 0.4 attacks a day and no deaths (Dunkleosteus), 0.9 and 0.5 (Mosasaurus). Attacked by surprise at the feeder, in the middle of the tank, 27 of 60 died |

Measured in the real game over three days: 3 species at 1 star, 61 points a day; 6 at 2 stars, about 250; 14 at 3 stars, about 380; 24 at 4 stars, about 425. Two scientists in the 6-species park add 26 a day, three in the 24-species park 72. Everything there is to research comes to 14,700 points (9,360 before fences and Research Storage).

## Periods
| Period | Animals | To open | Trip cost | Days | Comes back empty |
|---|---|---|---|---|---|
| Cambrian | 3 | 90 | $720 | 0.5 | 10% |
| Ordovician | 2 | 60 | $720 | 0.5 | 10% |
| Silurian | 2 | 60 | $780 | 0.5 | 10% |
| Devonian | 4 | 90 | $840 | 0.5 | 10% |
| Carboniferous | 5 | 90 | $960 | 0.5 | 10% |
| Permian | 10 | open | $1,080 | 0.5 | 11% |
| Triassic | 8 | 130 | $1,200 | 0.75 | 11% |
| Jurassic | 13 | open | $1,680 | 0.75 | 13% |
| Cretaceous | 24 | 220 | $1,800 | 0.75 | 13% |
| Paleogene | 7 | 130 | $1,080 | 0.5 | 10% |
| Neogene | 7 | 140 | $840 | 0.5 | 9% |
| Quaternary | 15 | open | $720 | 0.5 | 8% |

Every animal and plant belongs to one period (the user's rule), even if it really lived into another. The three starters are counted, but their genomes are whole from the start, so drones never bring back their DNA.

## Expeditions
| What | Start | Upgraded |
|---|---|---|
| Samples a trip | 3 | 4, 5, 6 |
| Genome a sample, give or take 35% | 12% | 14%, 15%, 16% |
| Time | full | 15%, 25%, 35% less |
| Signature Lock: a sample is the animal picked | no | 60%, 100% |
| How likely a sample is from rarity 1 to 5 | 10, 6, 3.5, 2, 1 | |
| Samples a plant takes: small, tree (the user's numbers) | 3 to 4, 4 to 6 | nearer the fewest with Clean Samples |

Simulated 40 times with made-up points, money no object and five stars from the start, buying Signature Lock first: first genome on day 4 (8 trips), 10 by day 10, 25 by day 17, 50 by day 22, all 100 by day 30. Four fully upgraded drones finish the Cretaceous in 32 trips, 8 each, over 4 days; it was 24 over 2.3 days before the user found the upgrades too good and they were turned down. Trips a genome fall from 8 to about 1. Opening periods before Signature Lock puts the first genome at day 11. A real park is slower: clones cost money and stars. All the trips together cost about $196,000, which is little next to the animals.

## Technologies

### Time Travel
| Technology | Points | After | Effect |
|---|---|---|---|
| Sample Bay | 60 |  | A drone comes back with more samples. (+1) |
| Sample Bay II | 160 | Sample Bay | A drone comes back with more samples. (+1) |
| Sample Bay III | 380 | Sample Bay II | A drone comes back with more samples. (+1) |
| Faster Trips | 60 |  | Expeditions are back sooner. (15%) |
| Faster Trips II | 150 | Faster Trips | Expeditions are back sooner. (10%) |
| Faster Trips III | 340 | Faster Trips II | Expeditions are back sooner. (10%) |
| Autopilot | 800 | Faster Trips II | A drone can be told to keep going back. Off until switched on for a trip. |
| Clean Samples | 50 |  | Each sample fills in more of a genome. (+2 points of %) |
| Clean Samples II | 100 | Clean Samples | Each sample fills in more of a genome. (+1 point of %) |
| Clean Samples III | 220 | Clean Samples II | Each sample fills in more of a genome. (+1 point of %) |
| Signature Lock | 120 | Clean Samples | Send a drone after one animal whose DNA you already have some of. |
| Signature Lock II | 300 | Signature Lock | The animal you're after is what you get. |
| Life Signs | 30 |  | See how many kinds of animals a time holds. |
| Silhouettes | 80 | Life Signs | See the shapes of animals not found yet. |
| Field Guide | 200 | Silhouettes | Know what every animal is before you have its DNA. |
| Epoch Targeting | 100 | Life Signs | Send drones to one epoch of a period. |
| Age Targeting | 260 | Epoch Targeting | Send drones to one age of an epoch, where there are enough animals to split it. |
| Plant Samples | 60 |  | Drones bring back plant DNA too. (1 a trip, on top of the animals') |
| Plant Samples II | 160 | Plant Samples | Drones bring back more plant DNA. (+1) |

### Habitats
| Technology | Points | After | Effect |
|---|---|---|---|
| Glass Wall | 60 |  | Opens the fence. |
| Stone Wall | 150 | Glass Wall | Opens the fence. |
| Electric | 400 | Stone Wall | Opens the fence. |
| Concrete | 500 | Stone Wall | Opens the fence. |
| Aquarium Wall | 80 | Glass Wall | Opens the Ladder. It, the next three together: 200, what they cost as one. |
| Lagoon Wall | 50 | Aquarium Wall |  |
| Aquarists | 40 | Aquarium Wall |  |
| Water Filter | 30 | Aquarium Wall | 2x2, $800, $20 a day, cleans 30. |
| Feeding Chute | 120 |  | Opens the chute. Until then keepers feed dangerous animals on foot. Keepers eaten per pen a week, measured over 40 days with fences that can't break: with enrichment none; with nothing to do 0.5 (Carnotaurus), 0.7 (Dimetrodon, Smilodon, T. rex), 1 (dire wolf), about 2 (Velociraptor, Allosaurus). $5,000 each (`FINES.person`). They scoop on the same trip (`DUNG`); keepers eaten a week with that, one concrete pen over 120 days: with boredom kept down none (7 species), with nothing to do 0.9 (Dimetrodon), 1.7 to 2.8 (Velociraptor, Smilodon, Carnotaurus, dire wolf), 3.2 to 3.4 (Allosaurus, T. rex). |
| Drone Dock | 200 |  | Opens the dock ($900, $25 a day): its drone cleans the land pen beside it, whatever's in there. With a chute and no drone, keepers go in only to scoop, and only while the animals are calm: `DUNG.wary` is how far from the mood to hunt. Over 80 days with Dimetrodon, T. rex and Allosaurus, none eaten, and a pen with nothing to do never got cleaned. Without that margin up to 1.4 a week were. |
| Hardwearing Fences | 60 |  | Fences last longer. (25%) |
| Hardwearing Fences II | 160 | Hardwearing Fences | Fences last longer. (25%) |
| Sand Filter | 80 | Water Filter | 4x2, $1,800, $45 a day, cleans 75. One Mosasaurus makes 45 dirt a day. |
| Pump House | 200 | Sand Filter | 6x3, $4,000, $100 a day, cleans 180, clogs 30% slower. |
| Enrichment Rotation | 80 |  | Things to play with get interesting again sooner. (25%) |
| Balanced Diets | 140 | Enrichment Rotation | Animals get their health back faster. (50%) |

### Park Operations
| Technology | Points | After | Effect |
|---|---|---|---|
| Filing Cabinets | 200 |  | The park holds 600 research points, up from 300. |
| Records Room | 500 | Filing Cabinets | 1,200 points. |
| Data Center | 1,000 | Records Room | 2,000 points. |
| Tall Shelves | 60 |  | More room in every food shed. (50%) |
| Walk-In Cooler | 150 | Tall Shelves | More room in every food shed. (50%) |
| Deep Freeze | 320 | Walk-In Cooler | More room in every food shed. (50%) |
| Feed Carts | 100 | Tall Shelves | Keepers bring more food at a time. (50%) |
| Faster Incubators | 70 |  | Clones are ready sooner. (25%) |
| Faster Incubators II | 180 | Faster Incubators | Clones are ready sooner. (25%) |
| Cheaper Cloning | 150 |  | Clones cost less. (10%) |
| Cheaper Cloning II | 400 | Cheaper Cloning | Clones cost less. (20% in all) |
| Cheaper Cloning III | 900 | Cheaper Cloning II | Clones cost less. (30% in all) |
| Staff Radios | 80 |  | Staff get where they're needed faster. (10%) |
| Repair Kits | 140 | Staff Radios | Mechanics mend fences, filters and rides faster. (25%) |
| Scientists | 120 |  | Hire scientists, who walk the park and study the animals for extra research points. |
| Field Notebooks | 120 | Scientists | Scientists finish an observation sooner. (25%) |
| Better Methods | 180 | Scientists | Scientists learn more from each observation. (25%) |

### Guest Services
| Technology | Points | After | Effect |
|---|---|---|---|
| Information Board | 70 |  | Opens the board ($120): guests learn more at the exhibits within 3 tiles of its front. (10%, `SIGNS.board`) |
| Recorded Talks | 180 | Information Board | Guests learn more from every board. (another 15%) |
| Park Map | 90 | Information Board | Opens the map ($200): guests who pass within 2 tiles of its front tire slower for 2 hours. (15%, `SIGNS.map`) |
| Quick Tills | 80 |  | Lines at shops and restrooms move faster. (20%) |
| Quick Tills II | 200 | Quick Tills | Lines at shops and restrooms move faster. (15%) |

### Shops (under Guest Services)
Open from the start: Burger Stand, Soda Cart, Plushie Stand.
| Shop | Points | After | |
|---|---|---|---|
| Hot Dog Cart | 25 |  | A quick, cheap bite. |
| Fry Stand | 40 | Hot Dog Cart | Sells best near burgers and hot dogs. |
| Pizza Stand | 90 | Fry Stand | One stop feeds a whole party. |
| Taco Stand | 60 | Hot Dog Cart | A good meal and a quick line. |
| Popcorn Cart | 30 |  | Guests grab it on the way past. |
| Cotton Candy Cart | 45 | Popcorn Cart | Kids love it. |
| Ice Cream Cart | 45 | Popcorn Cart | Sells on warm days. |
| Water Cart | 20 |  | Cheap, and anyone will have one. |
| Lemonade Cart | 35 | Water Cart | Sells on warm days. |
| Slushie Cart | 50 | Lemonade Cart | Sells on hot days, most of all to kids. |
| Smoothie Stand | 80 | Lemonade Cart | Takes the edge off hunger too. |
| Coffee Stand | 45 | Water Cart | For grown-ups, on mornings and cold days. |
| Hot Cocoa Cart | 45 | Coffee Stand | Sells when it's cold. |
| Balloon Cart | 30 |  | Kids want one the moment they see it. |
| Umbrella Cart | 35 | Balloon Cart | Everybody wants one once it rains. |
| Hat Stand | 70 | Balloon Cart | Sells on warm days. |

### Fossil Dig (Guest Services) and enrichment (Habitats)
Open from the start: Enrichment Log, Forage Box, Giant Ball.
| Building | Points | After | |
|---|---|---|---|
| Fossil Dig | 80 |  | Guests dig for fossils and take one home. |
| Dino Carousel | 120 | Fossil Dig | A ride for kids and grown-ups. |
| Playground | 40 |  | Kids play while the grown-ups rest. |
| Ediacaran Touch Pool | 100 |  | Guests touch the oldest animals there are. |
| Observation Tower | 140 |  | Guests see the exhibits around it from the top. |

| Attraction | Build | Ticket | Places | Minutes | Fun (own, party) | Upkeep | Who wants it |
|---|---|---|---|---|---|---|---|
| Touch Pool | $3,000 | $5 | 6 | 12 | 4, 2 | $30 | all kids, 40% of grown-ups |
| Playground | $1,800 | free | 6 | 20 | 5, 0 (grown-ups 30 less tired) | $10 | all kids |
| Observation Tower | $5,000 | $6 | 4 | 10 | 2, 2, plus 25% of each pen within 14 tiles, up to 12 | $35 | all kids, 60% of grown-ups |
| Scratching Post | 35 |  | Big plant eaters love to rub up against it. |
| Whole Melon | 45 | Scratching Post | Plant eaters smash it in one go, and guests love it. |
| Frozen Fruit | 35 |  | A cold treat for plant eaters. |
| Frozen Shank | 50 | Frozen Fruit | A cold treat for meat eaters. |
| Carcass Hang | 90 | Frozen Shank | Meat eaters leap at it. |
| Frozen Fish | 50 | Frozen Fruit | A cold treat for fish eaters, floating in their water. |
| Bubble Jet | 60 |  | For animals that swim. |

## Species
Lived: years ago. Rarity: 1 common DNA to 5 rare. Research: 1 to 10. Lagoon and aquarium animals are marked (sea).
| Species | Period | Lived | Rarity | Research | Stars to find and clone |
|---|---|---|---|---|---|
| Anomalocaris (sea) | Cambrian | 518M to 499M | 3 | 8 | 1.5 |
| Opabinia (sea) | Cambrian | 508M to 505M | 4 | 9 | 0.5 |
| Hallucigenia (sea) | Cambrian | 518M to 505M | 3 | 9 | 0.5 |
| Sacabambaspis (sea) | Ordovician | 467M to 455M | 2 | 8 | 0.5 |
| Cameroceras (sea) | Ordovician | 470M to 425M | 3 | 5 | 3 |
| Trilobite (sea) | Silurian | 433M to 385M | 1 | 4 | 1 |
| Carcinosoma (sea) | Silurian | 433M to 420M | 3 | 6 | 1.5 |
| Dunkleosteus (sea) | Devonian | 382M to 359M | 3 | 6 | 3.5 |
| Tiktaalik | Devonian | 376M to 372M | 4 | 10 | 0.5 |
| Ichthyostega | Devonian | 365M to 360M | 3 | 9 | 0.5 |
| Jaekelopterus | Devonian | 410M to 402M | 3 | 7 | 2 |
| Arthropleura | Carboniferous | 346M to 290M | 2 | 6 | starter |
| Eryops | Carboniferous | 304M to 280M | 2 | 5 | 1 |
| Rhizodus | Carboniferous | 345M to 311M | 3 | 6 | 2.5 |
| Diplocaulus | Carboniferous | 306M to 255M | 1 | 6 | 0.5 |
| Stethacanthus (sea) | Carboniferous | 370M to 300M | 2 | 7 | 1 |
| Lystrosaurus | Permian | 254M to 247M | 1 | 5 | starter |
| Dimetrodon | Permian | 295M to 272M | 2 | 6 | 2 |
| Cotylorhynchus | Permian | 280M to 268M | 3 | 6 | 1.5 |
| Inostrancevia | Permian | 259M to 252M | 4 | 7 | 2.5 |
| Platyhystrix | Permian | 303M to 285M | 2 | 6 | 0.5 |
| Scutosaurus | Permian | 259M to 252.2M | 2 | 5 | 1 |
| Moschops | Permian | 265M to 260M | 2 | 5 | 1 |
| Prionosuchus | Permian | 283M to 272M | 4 | 6 | 2.5 |
| Estemmenosuchus | Permian | 269M to 264M | 3 | 6 | 1.5 |
| Helicoprion (sea) | Permian | 290M to 268M | 3 | 8 | 3 |
| Plateosaurus | Triassic | 214M to 204M | 1 | 4 | 2 |
| Coelophysis | Triassic | 221M to 196M | 1 | 5 | 1.5 |
| Desmatosuchus | Triassic | 232M to 208M | 2 | 5 | 1.5 |
| Erythrosuchus | Triassic | 248M to 243M | 4 | 5 | 2.5 |
| Postosuchus | Triassic | 228M to 202M | 4 | 6 | 2.5 |
| Nothosaurus (sea) | Triassic | 246M to 232M | 2 | 6 | 2 |
| Tanystropheus | Triassic | 245M to 230M | 3 | 8 | 2 |
| Shonisaurus (sea) | Triassic | 237M to 215M | 4 | 6 | 4 |
| Diplodocus | Jurassic | 155M to 149.5M | 2 | 3 | 4 |
| Dryosaurus | Jurassic | 156M to 149M | 1 | 3 | starter, 1 to buy |
| Compsognathus | Jurassic | 151.5M to 149.2M | 3 | 6 | 0.5 |
| Allosaurus | Jurassic | 155M to 148M | 4 | 3 | 4 |
| Stegosaurus | Jurassic | 155M to 149.2M | 2 | 3 | 3.5 |
| Ornitholestes | Jurassic | 154.5M to 150M | 3 | 5 | 0 |
| Scelidosaurus | Jurassic | 197M to 185M | 2 | 6 | 1.5 |
| Kentrosaurus | Jurassic | 155M to 148M | 3 | 4 | 2 |
| Apatosaurus | Jurassic | 155M to 149.5M | 2 | 3 | 4 |
| Ichthyosaurus (sea) | Jurassic | 201M to 182M | 1 | 5 | 1.5 |
| Ceratosaurus | Jurassic | 154M to 149M | 4 | 4 | 3.5 |
| Dilophosaurus | Jurassic | 196M to 183M | 4 | 4 | 2.5 |
| Liopleurodon (sea) | Jurassic | 166M to 150M | 5 | 4 | 4 |
| Tyrannosaurus rex | Cretaceous | 68.5M to 66M | 5 | 2 | 4.5 |
| Mosasaurus (sea) | Cretaceous | 82M to 66M | 4 | 3 | 4.5 |
| Spinosaurus | Cretaceous | 100M to 93.5M | 5 | 7 | 4.5 |
| Styracosaurus | Cretaceous | 75.5M to 74.5M | 2 | 3 | 3 |
| Carcharodontosaurus | Cretaceous | 100M to 93.5M | 5 | 3 | 4.5 |
| Velociraptor | Cretaceous | 75M to 71M | 3 | 4 | 3 |
| Iguanodon | Cretaceous | 126M to 122M | 1 | 5 | 3 |
| Hypsilophodon | Cretaceous | 130M to 125M | 1 | 4 | 0 |
| Oviraptor | Cretaceous | 76M to 71M | 3 | 6 | 1 |
| Parasaurolophus | Cretaceous | 76.9M to 73.5M | 2 | 4 | 2.5 |
| Ankylosaurus | Cretaceous | 68M to 66M | 3 | 3 | 3.5 |
| Carnotaurus | Cretaceous | 72M to 69M | 4 | 4 | 4 |
| Argentinosaurus | Cretaceous | 97M to 93M | 4 | 5 | 4.5 |
| Therizinosaurus | Cretaceous | 71M to 68M | 4 | 8 | 3.5 |
| Elasmosaurus (sea) | Cretaceous | 80.5M to 77M | 3 | 4 | 3.5 |
| Psittacosaurus | Cretaceous | 125M to 101M | 1 | 6 | 0.5 |
| Gallimimus | Cretaceous | 71M to 68M | 1 | 4 | 1.5 |
| Pachycephalosaurus | Cretaceous | 70M to 66M | 3 | 4 | 1.5 |
| Triceratops | Cretaceous | 68M to 66M | 1 | 2 | 4 |
| Utahraptor | Cretaceous | 135M to 125M | 4 | 4 | 3.5 |
| Amargasaurus | Cretaceous | 130M to 122M | 3 | 5 | 3.5 |
| Deinocheirus | Cretaceous | 71M to 68M | 5 | 8 | 3.5 |
| Protoceratops | Cretaceous | 75M to 71M | 1 | 5 | 1.5 |
| Xiphactinus (sea) | Cretaceous | 105M to 66M | 2 | 4 | 2.5 |
| Basilosaurus (sea) | Paleogene | 41M to 34M | 4 | 9 | 4.5 |
| Paraceratherium | Paleogene | 34M to 23.1M | 3 | 6 | 4 |
| Ambulocetus | Paleogene | 50M to 47M | 4 | 10 | 2 |
| Andrewsarchus | Paleogene | 48M to 41M | 5 | 8 | 3 |
| Brontotherium | Paleogene | 37.5M to 34M | 2 | 4 | 2.5 |
| Hyaenodon | Paleogene | 42M to 16M | 2 | 5 | 2 |
| Gastornis | Paleogene | 57M to 45M | 3 | 6 | 1.5 |
| Megalodon (sea) | Neogene | 20M to 3.6M | 4 | 3 | 4.5 |
| Chalicotherium | Neogene | 16M to 5.5M | 3 | 7 | 2 |
| Aepycamelus | Neogene | 20.6M to 4.9M | 2 | 4 | 1.5 |
| Kelenken | Neogene | 15.5M to 14M | 4 | 6 | 2.5 |
| Amphicyon | Neogene | 20.4M to 9M | 3 | 5 | 2.5 |
| Daeodon | Neogene | 23M to 16M | 3 | 4 | 2.5 |
| Purussaurus | Neogene | 13M to 6M | 4 | 5 | 4 |
| Woolly Mammoth | Quaternary | 400,000 to 4,000 | 1 | 3 | 3.5 |
| Dodo | Quaternary | 11,000 to 340 | 2 | 6 | 1 |
| Smilodon | Quaternary | 2.5M to 10,000 | 3 | 3 | 3.5 |
| Megatherium | Quaternary | 400,000 to 10,500 | 3 | 5 | 3 |
| Arctodus | Quaternary | 1.8M to 12,000 | 4 | 4 | 3 |
| Great Auk | Quaternary | 500,000 to 180 | 1 | 6 | 1 |
| Gigantopithecus | Quaternary | 2M to 300,000 | 5 | 8 | 3 |
| Macrauchenia | Quaternary | 2.4M to 12,000 | 2 | 7 | 2 |
| Megaloceros | Quaternary | 400,000 to 7,700 | 2 | 3 | 2 |
| Dire Wolf | Quaternary | 125,000 to 9,500 | 1 | 3 | 2 |
| Doedicurus | Quaternary | 2M to 10,500 | 3 | 5 | 2.5 |
| Elasmotherium | Quaternary | 2.5M to 39,000 | 3 | 5 | 3 |
| Thylacine | Quaternary | 2M to 90 | 3 | 8 | 1.5 |
| American Mastodon | Quaternary | 2.5M to 11,000 | 2 | 3 | 3 |
| Steller's Sea Cow (sea) | Quaternary | 126,000 to 258 | 3 | 7 | 3 |

## Litter and janitors
First guesses, tuned with `LITTER` (config.js) in test parks over three days. Single runs, day 3, bins in place:

| Park | Janitors | Satisfaction | Most litter at once | Bins overflowing | A restroom filthy |
|---|---|---|---|---|---|
| 3 species, 1 restroom | 0 | 3.12 | 188 | 100% of the day | 100% |
| | 1 | 3.97 | 9 | 3% | 0% |
| 14 species, 1 restroom | 0 | 2.57 | 500 (the cap) | 100% | 100% |
| | 1 | 3.42 | 82 | 20% | 8% |
| | 2 | 3.51 | 26 | 11% | 3% |
| 14 species, 2 restrooms | 2 | 3.88 | 30 | 1% | 0% |
| 24 species, 2 restrooms | 1 | 3.14 | 85 | 23% | 8% |
| | 2 | 2.76 | 40 | 10% | 9% |
| | 4 | 2.74 | 53 | 8% | 6% |

The 24-species rows with 2 and 4 janitors had about 120 more visitors than the row with 1 and far longer lines, so their satisfaction isn't comparable. One janitor is busy about a third of the day in a small park and over half in a big one.
