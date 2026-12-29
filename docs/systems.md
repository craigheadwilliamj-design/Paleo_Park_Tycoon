# Paleo-Park Tycoon v2.0: how the game works

A draft for discussion. It covers the systems and how they talk to each other; `plan.md` has the build order and the art pipeline.

## The big loop
The player paints tiles. Closed fences become exhibits, and the player sets each exhibit's biome. Animals read their exhibit and their needs, and when something runs low (food, water, a broken fence) it becomes a job on the job board. Staff take jobs. Guests walk the paths, watch the animals they can see, spend money and leave a rating. The rating brings more guests, and money pays for more animals.

```
player commands ──> grid ──> exhibits (derived) ──> animals (needs, behavior)
                                    │                     │
                                    v                     v
                              viewing spots          job board ──> staff
                                    │
                                    v
                guests (needs, wants) ──> money, rating ──> more guests
```
Escapes cut across all of it: an animal outside its exhibit scares guests and posts a recapture job.

## 1. The grid
- The map is W x H tiles of 16 px. Each tile holds a few layers, each stored as a flat typed array (fast to read, small to save):
  - **water:** none, shallow or deep. The only ground the player paints.
  - **structure:** nothing, path, staff path, a fence (type, condition, flags for gate, window and chute) or part of a building.
- Buildings turn in quarter turns and have a **front**: guests use a stand only from the guest path in front of it, staff a shed or lab only from in front. Feeders and enrichment props work from any side. Staff paths keep guests out of the back of house.
  - **object:** a plant, a rock, a shelter or a prop, with its variant.
- The map is flat for v2.0. There is no ground paint: outside the exhibits is **park ground**, a neutral texture of its own that belongs to no biome (mowed turf: a duller green than any biome, faint mowed stripes, packed-earth wear near paths and building fronts), and inside, the ground comes from the exhibit's biome.
- Every edit goes through a command (`paint`, `place`, `bulldoze`) and fires `tilesChanged(area)`. Nothing else writes to the grid.
- **Derived layers** are rebuilt only for the area that changed, never saved:
  - **regions:** flood fill of the tiles that aren't fence. A region that doesn't reach the map edge or an open gate is an exhibit.
  - **who can stand where**, one mask per kind of mover: guests (paths), staff (paths, staff paths, and inside exhibits through a keeper gate), walkers (land inside their region, and the shallows too for the big ones), swimmers (water), amphibians (both).
  - **path network:** connected path areas, used by guests and staff for routing.

## 2. Exhibits
- An exhibit is a region record, rebuilt when its tiles change. It keeps its id across edits by matching the most overlap with its old tiles, so its name and animals stay put.
- It has one **biome**, set by the player after it closes (bare dirt until then). Merging two exhibits keeps the bigger one's biome; splitting one keeps it on both halves. Changing it later costs money and is instant.
- It tallies: tile count, shallow and deep water, plant tags (food by group and height, cover), shelters, keeper gates, feeders, and **viewing spots** (path tiles next to any of its fence tiles). Every fence is see-through; a pen with no path beside it can't be watched.
- It never decides anything. Species read it.

## 3. Species and animals
- **A species file:** real size (for display only), a size class (1 tiny, 2 small, 3 medium, 4 large, 5 huge: for prey and fights), biomes it likes (preferred first, then acceptable), water wants (%, depth), body (tiles covered, long by deep; its space comes from that), group size min and max, social style (solo, herd, pack), diet (plant tags and browse height, or meat), temperament (shy, calm, aggressive), danger (1 to 5: the fence security it needs), movement kind, active hours, period, price and appeal.
- **Space:** an animal needs at least 4 times its body in pen tiles, or it gets sick and stressed, and dies if nothing changes, however well it's fed. At half its room the first deaths come in about a week, in a pen several times over full in 2 to 3 days. Disease takes some sooner than others, so the pen thins out until the rest have room. At 8 times its Space meter is full. Everyone in a pen adds up. A pen must be at least as long, east to west, as the animal.
- **Habitat score:** the species compares its wants with the exhibit and gets one meter per need, plus an overall score. That's the panel. Biome: full marks if preferred, part if acceptable, poor otherwise. The meters: biome, space, water, group and (once plants and shelters exist) **cover**: how much of the pen offers somewhere to hide or sleep, against what the species wants (shy species want more). A pen with nowhere to hide scores lower, which lowers happiness and raises stress.
- **An animal** has three needs, each running from 0 (met) to 100 (desperate) and draining over time. A species' data can speed a need up (`drain`):
  | Need | Filled by | Notes |
  |---|---|---|
  | Hunger | a feeder (later browsing, hunting) | 3 park days from fed to starving |
  | Thirst | drinking beside water | 2 days; swimmers have none |
  | Enrichment | enrichment items in the pen, hunting | 2 days; counts half as much as hunger or thirst toward stress. Past 80, big animals (size 3 and up) attack a fence tile: wear only, so a kept-up fence holds, but a neglected one drops a tier. Past 90, small animals get sick (slower than starving). High boredom also makes an animal test a weak fence sooner, and hunt or fight in a mixed pen |
- **In and out of the water:** the semi-aquatic animals each split their time between land, shallow and deep water in their own way. They bask on the bank by day, dive out of sight in deep water, and the big ambush hunters (Purussaurus, Prionosuchus, Ambulocetus) lie low and burst out at what comes to the water's edge. Big animals wade in the shallows and swim only where it's deep. Their pens need both depths, in the right mix. Big land animals wade into the shallows to cool off, mostly on hot days, herds together; small ones stop at the bank, so shallow water keeps those in and only deep water stops the big ones. A Floating Log does the same out in a pond, for the small ones. The Mud Wallow is for the big plant eaters, Megaloceros and Daeodon, and the shallower Small Mud Wallow for smaller ones that like mud (Scutosaurus, Lystrosaurus, Moschops, Desmatosuchus, Kentrosaurus, Arctodus), and the Giant Mud Wallow for the sauropods and Deinocheirus: on warm days, or bored, they lie down in it one at a time, which eases stress and boredom, and come out muddy for some hours, or until they step into water. The Big Basking Rock gives small and medium semi-aquatic animals somewhere to lie in the sun, and Dimetrodon, Inostrancevia and Smilodon too: it eases their boredom until it gets old, and calms them twice as much as the bank does.
- **Enrichment items get old.** An animal gets less from the same kind of item each time until it won't bother, and gets its interest back over about two days. So two different items keep a pen happy where three of the same don't, and predators, which bore half again as fast, need it most. Every species has a favorite or two that does more for it. The items: log (anyone), forage box (up to medium), scratching post (big plant eaters love it), giant ball (land or water; it rolls), carcass hang (meat eaters; keepers restock it from the shed) bubble jet (swimmers, in water), and the treats: frozen fruit (plant eaters), frozen shank (meat eaters) and frozen fish (fish eaters, in water), which last through many goes but melt, about a day in summer and a week in winter, and a whole melon (plant eaters), smashed by whoever gets there first, which guests enjoy for twice as long. Keepers bring more of anything edible once it's nearly gone, unless everyone in the pen is sick of it. An animal that has just been playing draws and pleases guests more.
- **A need only exists if the player has something to do about it** (a feeder, water, a prop). So social, comfort and rest aren't needs.
- **Weather and shelter:** storms send every land animal for cover, snow most of them, rain only the skittish (bold ones don't care, Tiktaalik enjoy it); fog does nothing and sea animals never notice. Shelters come in three looks (barn, rock den, hut) and three sizes: small for size classes 1 and 2, medium up to 4, large for any. With no room under a roof a herd huddles round its leader, stressed and unhappier until it passes, never ill from it. Rivals won't share one. Animals sleep in them in fine weather too. The pen says "No shelter." or "Shelter too small."
- **Social, comfort and rest:** Social is the habitat **Group** meter: the headcount of the species in the pen against its group range. Too few or too many lowers the meter, which lowers happiness and raises stress, and the exhibit panel says so ("Too few Lystrosaurus."). Herds move together (below). Comfort is the habitat score. Rest is behavior: animals lie down now and then, more in their off hours (day or night species), each on its own rolls so the park never naps at once. Somewhere good to sleep is the Cover meter.
- **Stress** (0 to 100) eases every hour toward a target set by needs above 70 (boredom at half weight), a poor habitat score and being loose.
- **Health** (0 to 100) falls once hunger or thirst passes 90 (starving), faster the closer it gets to 100, while a small animal's boredom passes 90 (a third as fast as starving), and while stress stays high; and heals slowly when all is well. There are no vets in v2.0, so the only cure is fixing the cause. Below 30 the bell warns ("Lystrosaurus is sickly."); at 0 the animal dies. The panel says "Sickly." whatever the cause; its Needs bars show why.
- **Names and traits:** every animal gets a name, its species and a number in the order they come ("Lystrosaurus 1"), which the player can change on its page, and one trait or two (greedy, playful, show-off, lazy, restless, bold, skittish, easygoing). Traits change how it acts, how stressed it gets and how much guests enjoy it, never whether it survives in a pen that suits the others.
- **Herds and relationships:** Lystrosaurus, Cotylorhynchus, Tiktaalik, Sacabambaspis and Trilobites herd: a leader grazes about one patch and now and then moves everyone on. The rest are loners. Two of a kind that share a pen become friends or rivals over a few days, by chemistry and traits. Friends stay close and keep each other calm. Split up, sold or dead, they're missed for days: sad and less happy, never ill from it. Rivals keep apart and now and then squabble, which hurts nobody. A newcomer hangs back for two days.
- **An animal's page:** opened by Info on the ring around it. A portrait with a keeper for scale and its mood stamped on it (the worst trouble first: Starving or Hungry, Parched or Thirsty, Sickly, Cramped, Bored, Stressed), meters for health, happiness, calm and each need, then where it is, what it's doing and the facts of its species.
- **Behavior is a utility picker:** each animal scores its actions by its needs and does the best one it can reach: eat, drink, lie down, play (at a prop), test the fence (only when the fence is below its danger), wander. Later: browse, hunt, flee, fight, regroup, show off. The same list serves every species; data switches actions on, never species checks.
- **Happiness** sums up habitat, needs met and calm. It drives appeal to guests.
- **Mixed pens:** any species can share an exhibit. Each species scores the pen for itself, counting all the animals in it toward space, and only its own kind toward group size. A meat or fish eater hunts any animal in the pen of a smaller size class (a few species' data adds others: Anomalocaris hunts Trilobites and Sacabambaspis, Velociraptor hunts Dryosaurus), driven by hunger and boredom together. It runs the prey down, attacks, and both vanish into a cloud of dust, Zoo Tycoon style; when it clears the prey is a pile of meat and bones that works as a meat feeder until it's eaten or rots. Prey run, and get away if the hunter runs out of breath. A fed, busy predator leaves its pen-mates alone, and nobody hunts while there's a pile to eat, so keeping predators fed and entertained is how a mixed pen stays safe. The game says who is prey for whom before the first of a kind goes in, bought or moved. Every animal that dies of anything leaves a pile. Bitter rivals of one species squabble for show; stressed, they really fight, in the same cloud, and both come out hurt: only one that was already weak dies. Fights between carnivores of different species wait until the roster has two that match in size. The exhibit panel warns ("Lystrosaurus is prey for Dimetrodon."). Herbivores live together, and with carnivores that can't eat them, with no penalty.
- **Breeding and aging** come after v2.0.
- **Fence security:** every fence type has a security tier (hedge 1, log palisade 2, glass 3, stone 4, concrete 5 (very expensive to build, wears slower than any other fence, needs no power), and electric 6, the only fence above 5; the aquarium and lagoon walls hold what they're built for). A pen's security is its weakest tile. Security at or above an animal's danger holds it, full stop. Danger runs from 1 (small and harmless, like Arthropleura) through 2 (Lystrosaurus, Dryosaurus), 3 (Coelophysis, Moschops), 4 (Allosaurus, Inostrancevia) to 5 (Tyrannosaurus, Spinosaurus). A fence one tier above an animal's danger is a buffer against wear. Electric at 6 can't be broken while it has power, so it's the only buffer for a danger 5 animal.
- **Wear:** each fence tile has a condition that drops slowly over time and faster where animals push on it. Good and Worn keep the full tier; Worn posts a repair job for mechanics. Only Damaged, after a long stretch of neglect, drops the tile one tier. Mechanics put it back to Good, from across the pen or the water if a wall has nowhere to stand beside it.
- **Electric:** cheaper to build than concrete (wire and poles), but it costs power every day and needs regular mechanic visits. Tier 6 with power. Without power it's a 2, or a 1 when Worn. A Damaged electric tile loses its power, so an electric fence never breaks while kept up, but a neglected one will let its animals out.
- **Escapes are never instant:** an animal whose danger is above its pen's security tests the weakest tile, and the bell warns ("Tyrannosaurus is testing the fence.") while it does. Only after hours of testing does the tile break; the region opens and an animal that walks out is escaped. One that lives partly in water makes for the nearest pond and hides in it, where guests don't notice it until they're right beside it; guards dart it from the bank. Swimmers can't escape: a sea animal stays in its water while the wall is down. Sea animals live only in sea exhibits, and land animals never go in one. A power cut drops electric fences to 2 (1 if Worn) at once, which starts testing but still gives time to react.

## 4. The job board and staff
- Systems never order staff around. They **post jobs**: "feed exhibit 3", "refill water", "repair fence at (40,12)", "pick up trash at (8,30)", "recapture animal 12". Each job has a role, a place, a priority and how long it takes.
- **Staff claim jobs:** an idle staff member of the matching role takes the job with the best priority for its distance, walks there, does it, and frees it. If they can't reach it, it goes back on the board with a reason ("No keeper gate.").
- **People (built):** staff have names, faces, traits, a favorite animal and stars earned by working. The player picks from three applicants a job, new each morning; after that staff run themselves. The user chose this over zones, morale and more jobs for now (2026-12-25).
- **Zones (not built):** each staff member can be given a painted work zone and then only takes jobs inside it; unzoned staff take anything. A heatmap view shows coverage per role.
- **Roles:** keeper (food, water, cleaning pens), mechanic (fences, power), custodian (trash, restrooms), security guard (escapes, and rowdy guests who vandalize). The slice needs only keepers.
- Keepers enter pens only through keeper gates, and feed carnivore pens through a feeding chute (see Food).
- **Morale:** staff tire as they work and rest in a **break room**; a far-off or missing break room wears morale down, and low morale makes them slower and eventually makes them quit.
- **Security:** unhappy, rowdy guests vandalize props and buildings; guards patrol their zone, deter it and catch vandals, and they're the ones who recapture escaped animals.

## 5. Food
One hop, no supply chain. The only food decisions are where the sheds go and how many keepers you have; everything else runs itself.
- **Food sheds** are buildings you place. Each one holds every food type in one shared space (1,600 units), so a park of plant eaters can fill it with greens; themes change only its look. A delivery comes every night, sized to what the park ate or needs, and paid that night. A park that can't pay for it all gets part of every food. Sheds that keepers use more get more. No orders, no stock screens, no spoiling.
- **Feeders** sit inside a pen. The clam feeder stands on the bottom, in fresh water or a sea exhibit, so a tank needs no beach and semi-aquatic animals can eat without coming ashore; keepers fill it from the keeper gate of a tank, or the bank of a pond, and never wade in. The wooden one goes on land only. Keepers fill them from the nearest shed that has the food, so a pen far from any shed gets slower refills.
- **Food types (3):** greens, meat, fish. A species eats one.
- **Upgrades, not new chains:** paleoflora from the Botany Lab (a happiness bonus for herbivores of that period) and whole carcasses for big carnivores (costs more, counts as enrichment, guests watch).
- **Browsing:** herbivores also eat the plants in their pen when the tags and heights match. Plants get eaten down and grow back slowly, so a well-planted pen needs fewer keeper trips.
- **Feeding chute:** a fence tile with a flag, like a gate or a window. A keeper drops food through it from outside. Pens with dangerous animals are fed only through a chute; keepers walk in only through a keeper gate, and only into safe pens.
- **Shortages** happen on their own: out of money, a shed out of reach, too few keepers, or a new animal the delivery hasn't caught up with yet.

## 6. Guests
- **Opening hours:** 9 AM to 9 PM. The gates are busiest late morning, the park fullest in the early afternoon, and it's empty at night. Staff work around the clock; animals keep their own active hours.
- **Arrivals:** guests come in at the entrance, alone or in families, couples and groups of friends up to five, who stay together. How many depends on the park's stars, ticket price and the roster's appeal.
- **Needs:** hunger, thirst, bladder, energy, fun. Money in pocket.
- **Wants:** a short list of species they came to see, weighted by appeal (the headline animals).
- **Behavior is the same utility picker:** a pressing need sends them to the nearest service. Otherwise they head to the most appealing viewing spot they haven't used yet, and they leave when they're tired, broke or done.
- **Watching:** a guest at a viewing spot gains fun from the exhibit as a whole: its animals' appeal and how happy they are. Where the animals stand doesn't matter.
- **Money:** ticket at the gate, spending at shops. Each shop sells one thing and the player sets its price, for one shop or synced across all of its kind (on by default; turning it back on takes the price of the shop being viewed). Shops just work: always stocked, with a cost per sale. No restocking. A shop serves a few guests at a time and the rest line up; they buy when they need to, when something they pass tempts them, right after an animal they loved, or on the way out. They walk off if it's too dear for them or the line is too slow. Litter becomes custodian jobs.
- **Tastes and opinions:** each guest came for a kind of animal (big hunters, giants, little oddballs, gentle, water, crawly) and has more fun with it. Tapping one shows what they've seen, liked and gone without; the Guests board adds it up with reviews from people going home. Seeing one animal kill another splits them: big-hunter fans love it and rave, most gasp and stay to watch, and those who came for gentle animals leave the pen, lose a star and say so.
- **Satisfaction and prestige:** what guests think on the way out is one number, the park's stars another. Stars add up two things, like most zoo builders (the user's call): how much the park's animals appeal (70 of 100) and what guests think of their visit (30). No number of species or exhibits is needed, but more of the same animal counts for less and less. Stars bring more guests. One animal doing well is 1 star; ten mixed pens with contented guests are 3. A small zoo can have delighted guests and a profit at 1 star. Unlocks go by the most stars the park has ever had.
- **Ticket price:** what guests will pay goes by the park's stars, about $18 at 1 star and $50 at 5 (the user's idea). Past that they stop coming, and nobody pays twice it.
- **Upkeep:** running the park costs more as it grows, by exhibits and visitors, aiming for costs around half of income in a big park. It must not strangle a new save (the user's worry): nothing under 1.5 stars, then a capped share of income up to 3.
- **Difficulty (the user's rule):** it's a game. Getting a park off the ground should be fun and challenging, without being unfair or too easy. Players can fail and don't need their hands held: a bad plan that sinks a park is fine, so don't smooth over every way to lose.
- **Neglect:** starving, sick or miserable animals draw protesters: guests who stay at the pen with signs showing what's wrong. They put other visitors off, and fewer people come until the animals are looked after. One bad pen hurts a small park more than a big one. Escapes and deaths bring fines.
- **Going broke:** a young park can fail, but not because it had to buy the essentials (the user's rule). Nothing is free. The yardstick is the user's beginner park: the labs, three species, a food shed, a restroom and a shop or two, with a skeleton crew, which has to clear a good profit. One animal carrying all of that may go under. Four nights in a row that end in debt and the bank closes the park.
- **Opening animals:** Arthropleura and Lystrosaurus from the start, Dryosaurus at 1 star (the user's pick: the opening was too Paleozoic). Everything is bought and cloned one at a time, never as a herd (the user's rule), then the Dodo as the easiest clone.
- **Fear:** an escaped animal nearby makes guests run for the exit and drops their rating of the visit.
- **Attractions:** buildings with a queue, a capacity, a ride time, a ticket price you set, an appeal that feeds guest fun, upkeep, and breakdowns that post mechanic jobs. The Fossil Dig is the first: kids only, $4, no breakdowns, open from the start. The Dino Carousel is the second: six at a time, kids and grown-ups, $6, researched after the dig. It wears with every run; a mechanic services it between rides, and the more worn it is the likelier it breaks down, which shuts it until it's mended. Flat rides only for v2.0 (4D theater, a drop ride...), opened by stars. Tour rides that pass the pens come later.
- **Once-a-visit attractions:** the Ediacaran Touch Pool (every kid, some grown-ups), the Playground (free, kids only, rests their grown-ups) and the Observation Tower (more fun the more stocked pens are in sight).
- **Museum:** an attraction, one building with no modules. Its appeal grows with the events (Cambrian Explosion, Great Dying, K-Pg Impact...) recorded by Time Travel Lab expeditions to their times.
- **Thoughts:** short lines for the guest panel ("This T. rex is amazing.", "Too expensive.").

### The shops (list picked by the user; all built)
Plain names, no puns: "Burger Stand", not "Bronto Burgers". The split into stands and carts is the user's yes. Prices and what sets each apart were shown to the user but are starting guesses.

| Concession stand (4x3) | Usual price | What sets it apart |
|---|---|---|
| Burgers | $12 | The big meal, slower line |
| Pizza | $10 | Feeds the whole party in one stop |
| Tacos | $9 | A good meal, quick line |
| Fries | $5 | Sells best by burgers and hot dogs; makes them thirsty |
| Smoothies | $8 | Thirst and a little hunger; only the freer spenders |
| Coffee | $5 | Mornings and cold days; adults only (kids never); perks up the tired |

| Food cart (2x2) | Usual price | What sets it apart |
|---|---|---|
| Hot Dogs | $7 | Cheap, quick, fits anywhere |
| Popcorn | $6 | Impulse buy while watching; makes them thirsty |
| Cotton Candy | $5 | Kids beg for it |
| Ice Cream | $6 | Hot days |
| Soda | $4 | Everyday drink, best by food |
| Water | $2 | Everyone, any weather, next to no profit |
| Lemonade | $5 | Warm, sunny days |
| Slushies | $6 | Hot days, kids |
| Hot Cocoa | $5 | Cold and snow, kids and adults |

- **Unlocking** (the user's yes): one food, one drink and one gift shop from the start (Burger Stand, Soda Cart, Plushie Stand: ❓ Claude's picks), the rest researched under Guest Services, a technology each. The Fossil Dig and the fancier enrichment are researched too; the Enrichment Log, Forage Box and Giant Ball stay open so there's always something for every animal, on land or in water.
- Stands serve 3 at once, cost more and have more upkeep; carts serve 1 and are cheap.
- Guests get thirsty, quicker when it's hot and after popcorn or a hot dog.
- Look, by the user's word: a modern zoo with a rustic cabin feel, "Bass Pro Shops style". Not bone, rope and tree-trunk wheels.
- Art: one stand design and one cart design (both the user's pictures), each shop with its own awning color and a big topper, readable without its sign.
- The Snack Stand is now the Burger Stand, in older saves too (the user's yes).
- **Souvenirs** (the user's yes): Plushies (stand, $18, the animal the guest liked best, kids like them more), Hats (stand, $14, warm days), Balloons (cart, $6, an impulse buy for kids), Umbrellas (cart, $10, only while it rains). Guests carry or wear what they bought for the rest of the visit, one of each at most. The Gift Stand is now the Plushie Stand, in older saves too. About 4 in 10 guests bring an umbrella; the rest get wet unless they can buy one, but nobody complains. A fossil dig was suggested for later.
- **Benches and bins:** in the stands' timber. These and the food carts can stand right on a path (the big stands can't), as long as guests can still get by. A bench seats two; anyone who has walked a while may take a free one nearby, so benches fill up without a park ever being punished for having few. With no bin in reach, rubbish lies on the path until morning, where it can be seen.
- **Little moments:** guests point, take photos and throw their arms up at the pens, carry their food and drinks while they last, and now and then a kid drops an ice cream or cotton candy and cries. Just for looks.

## 7. Getting animals and plants
The user's design (Research, Time Travel & Full Roster Overhaul). Three kinds of progress, no more: **stars** open animals, to find and to clone, **research points** open technologies, fences and time, **DNA** opens animals. Every number is provisional until the user has reviewed `docs/balance.md`.
- **Time Travel Lab:** a timeline of Earth's history. Some periods are open from the start and the rest are opened with research points, in any order, for good ("temporal stability", not age, is why). A drone goes to a period, later to an epoch or an age, and brings back random DNA samples from that period's animals (each belongs to one period, even if it really lived into another), likelier from animals with commoner DNA. Drones only find animals the park has, or has had, the stars to clone (the user's rule: no T. rex on day 6 beside an Arthropleura). The first sample discovers the animal, later ones fill in its genome, and a whole genome is never drawn again. The three starters' genomes are whole from the beginning. A Signature Lock can go after an animal once some of its DNA is in hand. No choosing places: fossil sites are only shown for interest. No scouting trips: scouting is a technology that shows what a time holds. Every trip is sent by hand (the user nearly finished the whole Jurassic by accident when they repeated) until Autopilot, an expensive technology, lets a trip be switched to repeat. Upgrades work on the whole fleet.
- **Genetics Lab:** an animal can be cloned once its genome is 100%. No accuracy, no failed clones, no genetic disorders. A finished clone arrives in a crate. A crate you don't want can be destroyed (after an "Are you sure?").
- **Flora (the Botany Lab, folded into Genetics):** flora expeditions fill a period's flora genome. A full one unlocks that period's plants for planting and its paleoflora as a premium food in the sheds. No greenhouses or production.
- **Plants:** prehistoric plants work like the animals (the user's design), without the cloning: Plant Samples, in the research tree, has drones bring plant DNA back too, and a whole genome puts the plant in the Nature menu for good. A small plant takes 3 or 4 samples and a tree 4 to 6 (the user's numbers). Plant samples come on top of the animals', so they never slow those down. Cycad and Horsetails are there from the start; modern plants need nothing.
- **Research:** points come from guests finishing a look at animals, by what each species is worth to science, once a species however many there are, and much less when the same guest sees it again. Nothing comes in by itself. Points buy technologies at once, with no timers, lab or staff: branching trees in Time Travel, Habitats, Park Operations and Guest Services, none closing off another. Nothing needs both stars and research. Every fence but the hedge and the palisade is researched, and a park can hold only so many points until it researches more room (both the user's design).
- **Scientists:** optional staff, opened by research. They walk the park, study the animals by themselves and add a modest number of points for each finished observation; a species just studied has little new to teach for a while. Nobody assigns them.
- **Research Lab:** not needed any more and not for sale. ❓ Whether it goes or gets a new purpose is the user's decision.
- **Lagoons** are researched: the lagoon wall fence and deep sea water, for the big marine animals (Dunkleosteus, Mosasaurus and later the rest of v1's pool roster in `POOLS_PLAN.md` in v1). Sea is an exhibit biome: water in a sea exhibit is sea water (its own ramp). Small sea animals (Anomalocaris, trilobites, Sacabambaspis) live in shallow sea pens walled with the **aquarium wall**, a glass wall that holds shallow sea water and gives full viewing; it's researched before lagoons. A viewing gallery and feeding shows can follow.
- **Water in tanks:** sea animals can't escape, so the water is what a tank needs managing for. It gets dirty by how much its animals eat, faster in a small tank: cloudy, murky (stress), foul (sickness, and death in days). Filters stand against the wall outside, need power and upkeep, and clog until a mechanic comes. Dirty water and slimy glass hide the animals from guests.
- **Seas:** each tank is filled with one of five, unlocked by discovering an animal from a site it's known from. Named by what the water was like, not by period, because the same conditions came back: Modern (safe, no bonus), Slime (slime on the glass), Lime (filters crust up), Dark (oxygen crashes; Bubble Jets help) and Chalk (milky blooms). A species has a favorite and a second choice, like biomes, and is happier and better to watch in them. New sea animals need only those two (the Megalodon and Basilosaurus have just Modern).
- **Starter plants are modern**, available from the start, so the first pens aren't bare.
- **Medicine** is on the back burner: no vet, illness or genome therapy in v2.0.

## 8. Shared machinery
- **The sim tick:** a fixed step in game time. Faster speeds run more steps per frame. The day clock runs on the same tick, with an end-of-day pass for the books and the day report.
- **Events:** `tilesChanged`, `exhibitChanged`, `animalEscaped`, `jobPosted`, `guestLeft`, `dayEnded`. Systems listen to these instead of calling each other.
- **Pathfinding:** A* over the right mask for each kind of mover, cached and thrown away on `tilesChanged`. Guests and staff route on the path network; animals wander inside their region with short hops.
- **"Who's near":** a coarse bucket grid (say 8 x 8 tiles), so checks like "guests near an escaped animal" stay cheap.
- **Commands:** the UI never edits the sim directly. It sends commands (paint, place, hire, set price), and the smoke test drives the game with the same commands.
- **Saving:** the tile layers, the entity lists (animals, staff, guests, jobs) and the clock, with a version number. Derived data is rebuilt on load.
- **Drawing:** the renderer only reads the sim. Each biome's ground is a base tile plus clumps of detail (dirt, tufts, pebbles, litter) picked from the tile's coordinates, so it looks varied but never changes between loads. Water is one tile set (shallow, deep, edges) recolored per biome by swapping its color ramp onto that biome's water ramp, done once at load (water outside any exhibit uses a park ramp that matches the park ground); it's never a tint, so colors stay on the palette. Paths and fences are autotiled from the tile layers; then objects, buildings, animals and people are drawn sorted by their bottom edge.

## Open questions
- Research: everything under "Needs your decision" in `docs/balance.md`.
- Which plants are starters: living fossils (horsetails, ferns, cycads, ginkgo, Araucaria, Metasequoia) count as modern, or only plants that look modern?
- Which species count as dangerous (chute only).
- Terrain height: flat for now, hills or cliffs decided later.
- Game mode: sandbox only, or star goals or scenarios too?
- How long a day is, and how fast the needs drain.
