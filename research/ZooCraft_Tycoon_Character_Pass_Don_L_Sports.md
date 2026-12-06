# Don L.: the Sports dimension

## Austin's words (verbatim)

2026-12-06 03:10Z:

> Let's have Donnell unlock a dimension for Sports, there will be a main hub and then plenty of tunnels that lead to games like basketball, dodgeball, kickball, capture the flag, volleyball, soccer, hockey, football, etc. He tells you that he had a dream of a place where sports were loved and valued, it was a place built with a stripped oak wood and lit with a flint and steel, the portal should be brown.

2026-12-06 03:11Z:

> Take your time, I want these sports to be clean, smooth, and the spaces you play to be unique and cool

This changes one line of Austin's own earlier spec for Don L. ("Does not unlock a basketball minigame, court, or other sports system"). The earlier line stays in the code as he wrote it, with a note beside it.

## Step 1, built in 0.1.407: the dream, the portal, the clubhouse

Everything below that Austin did not say is Claude's choice, listed for his review in playtest/NPC_batch3_suggestions.md (1152 on).

- The dream. At 100 friendship, the talk after Don L. hands over the Basketball Prototype, he tells the dream: a place where everybody loved and valued sports, with tunnels running off to every game, and a door of stripped oak wood lit with a flint and steel that glowed brown. His page then says how to build the frame.
- The portal. An upright frame of Stripped Oak Wood (Stripped Oak Logs count too), 4 by 5 or bigger like the other portals, lit on the inside with a Flint and Steel (or a Fire Charge). It fills with a brown portal block. Only a player who has heard the dream can light it; for anyone else the lighter makes fire as usual. Once lit, anyone can walk through. For someone who has heard the dream, the lighter never sets Stripped Oak on fire: a frame that is not whole gets a reminder in chat instead. Breaking the frame puts the portal out.
- The clubhouse (dimension zoocraft:sports). A round hall of stripped oak, 33 blocks across, under a glass dome on oak ribs. The way home stands on a quartz dais in the middle. Eight tunnels leave the hall, one to each game, each with its colour over its mouth and a line of that colour along the floor from the ring in the middle of the hall to the game's gate:
  - north Basketball (orange), north-east Soccer (lime), east Hockey (light blue), south-east Football (brown), south Volleyball (yellow), south-west Capture the Flag (purple), west Dodgeball (red), north-west Kickball (cyan).
- A sign by each tunnel names its game. Eight quartz plinths ring the dais: each game's trophy will stand on its plinth once that game is won.
- Until a game is built its tunnel ends at a barred gate and its sign says "Opening soon".
- No rain and no mobs in the dimension. Falling out of the building sets a player back on the dais.

## The plan for the games (Claude's, to be built one at a time)

Each game gets its own hall at the end of its tunnel, built to look like nowhere else, and is shipped only when it plays cleanly on the test server. Order: Basketball first (it is Don L.'s game, and the Basketball Prototype he gave is the ball), then the others.

Ideas for the halls, open to change:

- Basketball: the Lions' Den, a hardwood court with stands, Don L.'s team colours.
- Hockey: a frozen lake in an ice cave.
- Volleyball: a beach cove at sunset.
- Dodgeball: Don L.'s "Lava Dodgeball", a glass floor over lava.
- Soccer: a green stadium with stands.
- Football: a gridiron under lights.
- Capture the Flag: two forts across a wooded valley.
- Kickball: a schoolyard sandlot.

"etc.": there is room to add more games later.

## Files

- packs/BP/scripts/sports/hubRules.js (the plan), sports/hub.js (the portal, the build, the way there and back)
- packs/BP/dimensions/sports.json, packs/BP/biomes/sports_dream.biome.json, packs/RP/biomes/sports_dream.client_biome.json
- packs/BP/blocks/sports_portal.json, packs/RP/textures/blocks/zoocraft/sports_portal.png
- Don L.'s reward `sports_dream` and his line `dream` in data/residents.js; BALANCE.sports
