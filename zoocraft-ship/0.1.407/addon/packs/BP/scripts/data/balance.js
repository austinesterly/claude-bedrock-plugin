// Balance values (spec sections 2, 7, 10, 13). Proposed defaults: tune here, never in module code.

// 0.1.330: the game's own growth steps a second for one plant (bt330m on the game's server, randomtickspeed 1)
const BASE_RATES = {"minecraft:wheat": 0.001444, "minecraft:carrots": 0.001611, "minecraft:potatoes": 0.001611, "minecraft:beetroot": 0.001363, "minecraft:nether_wart": 0.000972, "minecraft:sweet_berry_bush": 0.001597, "minecraft:reeds": 0.009479, "minecraft:sugar_cane": 0.009479, "minecraft:cactus": 0.008806, "minecraft:melon_stem": 0.001319, "minecraft:pumpkin_stem": 0.001319, "default": 0.001499};

export const BALANCE = {
  clock: {
    dayLength: 1200, // active park seconds per park day (20 real minutes)
    simEvery: 10, // welfare aggregation cadence, park seconds
    visitorEvery: 60, // guest arrivals cadence, park seconds
  },
  economy: {
    startingFunds: 500,
    admissionPrice: 10,
    demandTarget: 20, // admissions per park day for a small, well-run park
    // 0.1.178 balance pass: past the third, each kind of animal on show draws a tenth of demandTarget more guests a day,
    // up to 30 kinds (so a big zoo's food and keepers stay paid for; before, guests stopped growing at 3 exhibits).
    drawPerSpecies: 0.1,
    drawFromSpecies: 3,
    drawSpeciesCap: 30,
    // The supply shop buys back at most this many rations a park day (0.1.178: so a bamboo or kelp farm can't mint coins
    // without the zoo; a stack a day still clears surplus food or helps a broke park recover).
    sellBackPerDay: 64,
    ledgerKeep: 2000, // newest ledger entries kept (they are also the replay guard)
  },
  needs: {
    // Drain per park day with no support.
    drainPerDay: { satiety: 25, cleanliness: 20, enrichment: 15 },
    // Comfort and social move toward their target by this much per park day.
    adjustPerDay: 50,
    weights: { satiety: 0.25, comfort: 0.25, cleanliness: 0.2, enrichment: 0.15, social: 0.15 },
    // Lower bound of each band; below "urgent" is critical.
    bands: { healthy: 60, attention: 35, urgent: 20 },
    illAfterCriticalSeconds: 600, // half a park day of critical care
    startNeeds: { satiety: 80, comfort: 70, cleanliness: 90, enrichment: 70, social: 70 },
  },
  care: {
    playEnrichment: 20, // hand play with an empty hand
    playCooldown: 120, // park seconds per animal
    rakeCleanliness: 50, // per Cleaning Rake use
    rakeCooldown: 60, // park seconds per exhibit
    exhibitDirtPerExtraAnimal: 0.25, // cleanliness drains faster per extra resident
  },
  feeder: {
    capacity: 32, // ration units
    lowAt: 8,
  },
  // Exhibit equipment (spec sections 7 and 10).
  trough: {
    capacity: 16, // water units
    bucketUnits: 8, // one water bucket
    unitsPerAnimalPerDay: 1,
    lowAt: 4,
    dryComfortCap: 50, // comfort can't rise above this without drinking water
  },
  basket: {
    capacity: 8, // ration units
    unitsPerDay: 1, // one ration a park day keeps a basket interesting, however many animals
  },
  // Breeding (spec section 9): opt-in per exhibit. Young count as part of an animal for space
  // and food, and need a sheltered corner (tree leaves or a roof over some of the floor).
  breeding: {
    juvenileWeight: 0.5, // share of an adult's space a youngster needs
    juvenileFeed: 0.5, // share of an adult's rations a youngster eats
    welfareMin: 60, // every adult at least this (the healthy band)
    goodDays: 2, // park days of good care in a row before a pair starts expecting
    minFoodDays: 2, // park days of food in the feeders
    shelterFraction: 0.1, // of the usable floor, under leaves or a roof
    shelterMin: 2, // blocks, for small exhibits
  },
  // Quiet cover (deer, spec section 5.2): trees or a roof over part of the exhibit's ground.
  cover: {
    height: 8, // blocks above the animals' headroom to look for leaves or a roof
    comfortCap: 60, // comfort can't rise above this without enough cover
  },
  // Cooling Unit (penguins, spec item list: cold-habitat support). Units are cold days' worth of ice.
  cooler: {
    capacity: 32,
    lowAt: 4,
    unitsPerDay: 2, // per exhibit, however many animals
    warmComfortCap: 40, // comfort can't rise above this for a cold species without a stocked unit
    ice: { "minecraft:snow": 1, "minecraft:ice": 2, "minecraft:packed_ice": 6, "minecraft:blue_ice": 18 },
  },
  // Thermal Regulator (Nether wing, spec section 10: "Nether exhibit heat supply"). Units are warm
  // days' worth of fuel. Without heat a Nether animal is never comfortable, and after the recovery
  // window it goes to recovery holding (spec: "warns immediately, gives a recovery window, then sends
  // animals to recovery holding"). It never sets anything alight.
  heater: {
    capacity: 32,
    lowAt: 4,
    unitsPerDay: 2, // per exhibit, however many animals
    coldComfortCap: 30, // comfort can't rise above this for a Nether species without heat
    graceSeconds: 600, // park seconds without heat (half a park day) before recovery holding
    fuel: { "minecraft:charcoal": 2, "minecraft:coal": 2, "minecraft:blaze_rod": 6, "minecraft:coal_block": 18 },
  },
  // Basking pads (Basalt Tortoise, spec section 5.3: "Hot stones, basalt ground"): magma blocks in the
  // exhibit floor.
  bask: {
    comfortCap: 55, // comfort can't rise above this without enough magma blocks
  },
  // Ash bed (Ember Fox, spec section 5.3: "Ash bed, den, heat supply"): Warm Ash blocks in the floor.
  ash: {
    comfortCap: 55, // comfort can't rise above this without enough Warm Ash
  },
  // Den (Ember Fox): an Ember Den on the exhibit floor.
  den: {
    comfortCap: 55, // comfort can't rise above this without a den
  },
  // Mud wallow (elephants, spec section 5.2): blocks of vanilla mud in the exhibit floor.
  mud: {
    comfortCap: 55, // comfort can't rise above this without enough mud
  },
  // End ground (Chorus Deer, spec section 5.4): end stone in the exhibit floor.
  endGround: {
    comfortCap: 55, // comfort can't rise above this without enough end stone
  },
  // Containment Anchor (Rift Ferrets, spec section 10 and the items list): charged with ender pearls.
  // While it has charge the ferrets' blinks land only inside their exhibit; without charge they stop
  // blinking and are unsettled (comfort capped), and the keeper is told (AC-11).
  anchor: {
    capacity: 24,
    lowAt: 4,
    unitsPerDay: 2, // per exhibit, however many animals
    comfortCap: 45, // comfort can't rise above this for a rift species without a charged anchor
    charge: { "minecraft:ender_pearl": 6, "minecraft:ender_eye": 12, "minecraft:popped_chorus_fruit": 2 },
  },
  // Rift Tunnels (Rift Ferrets, spec 5.4 "hiding tunnels"): blocks on the floor to blink between and hide in.
  tunnel: {
    comfortCap: 55, // comfort can't rise above this without enough tunnels
  },
  // Climbers (raccoons, 0.1.71; exhibits/geometry.js floodClimb): an exhibit is climb-proof when a
  // climber can't get out over the walls. It follows a climber this many blocks above the highest
  // floor (and below the lowest): walls taller than that keep them in.
  climb: {
    rise: 24,
  },
  // Something to climb (raccoons): a climbing tree (a trunk 3 or more logs high standing on the floor)
  // or a Climbing Frame.
  climbTree: {
    comfortCap: 55, // comfort can't rise above this without one
  },
  // Water to wash food in (raccoons): a pool in the floor, even one block.
  wash: {
    comfortCap: 60, // comfort can't rise above this without it
  },
  // Raccoons (animals/raccoon.js). Times in ticks (20 a second); [a, b] is anywhere from a to b.
  raccoon: {
    bait: ["zoocraft:fruit_ration"], // held this close (8 blocks) by someone, a raccoon stops what it's doing for them
    scraps: 4, // litter a raccoon drags out of a bin it knocks over, on top of what was in it
    newsRange: 64, // blocks: park members this close to a bin hear about a raid
    warnEvery: 2400, // ticks between "tried the latched bin" messages for one bin
    interestTicks: 400, // it looks for one kind of thing for this long to twice this long
    otherChance: 0.15, // each half second: does something else it happens to be beside
    coolTicks: 60, // a rest between two things it does
    maxUp: 8, // blocks: the highest it climbs a trunk
    maxDown: 24, // blocks: the furthest it goes on down the outside after climbing out (then it lets go)
    hug: 0.18, // blocks toward the trunk it sits while it clings, so its paws are on the bark
    gripTicks: 4, // onto the bark at the foot of the trunk, and off it at the bottom
    climbTicks: 8, // per block up
    downTicks: 6, // per block down, head first
    acrossTicks: 6, // per block over the top and along it
    dropTicks: 2, // per block of a drop with nothing to hold
    pauseChance: 0.4, // a stop to cling partway up a tall trunk
    pauseTicks: 50,
    topTicks: [200, 500], // looking out from the top, by day
    sleepTicks: [600, 1200], // a nap on top, at night
    clingTicks: [80, 200], // clinging under a leafy crown
    washTicks: [100, 200],
    puzzleTicks: [160, 320],
    rummageTicks: 60, // at a Litter Bin before it tips or gives up
    scrapsTicks: 80, // picking through a spilled bin
    escapeChance: 0.25, // each half second near the start of the way out of an exhibit that isn't climb-proof (they're escape artists)
    escapeReach: 2, // blocks from the start of the way out
  },
  // Flamingos (animals/flamingo.js, animals/flamingoRules.js). Times in ticks (20 a second); [a, b] is
  // anywhere from a to b.
  flamingo: {
    bait: ["zoocraft:flamingo_pellets"], // held this close (8 blocks) by someone, a flamingo stops what it's doing for them
    shyRange: 8, // blocks: a wild flock walks away from anyone this close who isn't sneaking (the entity's avoid_mob_type max_dist)
    fleeRange: 14, // and goes on till they're this far off (the entity's max_flee): no display or preening till then
    shyHoldTicks: 200, // held shy of them that long at most after they were last within shyRange (0.1.153)
    // Pink (a.pink, 0 to 100): rosy from rosyAt, fading from fadingAt, else pale. A park day eating mostly
    // Flamingo Pellets (pelletShare of what it ate, or more) adds pinkUp; any other park day takes pinkDown.
    rosyAt: 70,
    fadingAt: 35,
    pinkUp: 34,
    pinkDown: 20,
    pelletShare: 0.5,
    // A flock's mood lasts moodTicks. By day it displays now and then (keen: breeding on with a flock big
    // enough to nest, or a Flock Mirror; wild; any other zoo flock); otherwise it wades or rests.
    displayChance: { keen: 0.45, wild: 0.2, other: 0.1 },
    wadeChance: { day: 0.65, night: 0.35 },
    moodTicks: [600, 1200],
    marchEvery: [160, 320], // between two marches while the flock displays
    marchSteps: [3, 6], // blocks out before the turn
    marchTicks: 9, // per block of a march
    walkTicks: 10, // per block, walking over to its nest or its chick
    walkSteps: 12, // blocks: further than this, the engine walks it there
    coolTicks: 30, // a rest between two things it does
    feedTicks: [100, 220], // filter feeding, head upside down
    stampTicks: [60, 120], // treading the bottom to stir food up
    preenTicks: [80, 160],
    restTicks: [240, 600], // on one leg (a chick lies down)
    flagTicks: [60, 120], // head-flagging
    saluteTicks: [30, 50], // the wing salute
    buildTicks: [100, 200], // scraping mud onto the nest
    tendChance: 0.3, // each half second, the chance a parent goes over to build the nest up
    sitTicks: 1200, // one turn sitting on the egg (a minute)
    cropEvery: 1200, // a chick is fed crop milk this often
    cropReach: 8, // blocks: a parent this close comes over to feed it
    cropTicks: 100,
  },
  // Broad grazing (zebras, 0.1.74, species.graze): grass blocks in the exhibit floor.
  graze: {
    comfortCap: 55, // comfort can't rise above this without enough grass
  },
  // Zebras (animals/zebra.js, animals/zebraRules.js). Times in ticks (20 a second); [a, b] is anywhere
  // from a to b; distances in blocks.
  zebra: {
    // Feeding places (equid guidance: forage in several places, so the low-ranking ones get theirs): how
    // many grown zebras eat at once at a Basic Feeder, a Puzzle Feeder and a Hay Rack, and drink at a
    // Water Trough.
    places: { feeder: 2, puzzle: 1, rack: 4, trough: 2 },
    pushedSatiety: 50, // a zebra pushed off the food gets what the others leave: satiety no higher than this
    rivalComfortCap: 45, // comfort can't rise above this for any zebra while rival stallions share the mares
    bait: ["zoocraft:grain_ration"], // held this close (8 blocks) by someone, a zebra stops what it's doing for them
    shyRange: 8, // a wild herd moves off from anyone this close who isn't sneaking (the entity's avoid_mob_type max_dist)
    fleeRange: 14, // and goes on till they're this far off (the entity's max_flee): no file, herding or rejoining toward them
    shyHoldTicks: 200, // held shy of them that long at most after they were last within shyRange (0.1.153)
    // A herd's mood lasts moodTicks: grazing, trekking off in single file now and then, resting (more
    // around midday).
    moodTicks: [600, 1200],
    restChance: { day: 0.2, midday: 0.45 },
    trekChance: 0.3,
    herdReach: 16, // wild zebras this close together are one herd
    // Startled: someone sprinting up who isn't sneaking (this close to a zoo herd; further off in the
    // wild), a hurt zebra, or (a zoo herd, each half second) now and then nothing at all.
    startleRange: 6,
    wildStartleRange: 16,
    randomStartle: 0.0005,
    barkTicks: 24, // the first to notice barks, the rest stop and look; then they run
    startleTicks: 200, // the whole fright: the bark, the run and the stare
    runSteps: [8, 12], // blocks they gallop off (the stallion 3 fewer, so he ends up nearest the threat)
    wildRunSteps: [14, 22],
    easeTrot: 2, // blocks before the end of a run that it slows to a trot
    easeWalk: 0.6, // and to a walk
    stareTicks: [80, 140], // stopped, turned round, staring back at the threat
    calmTicks: 600, // after a fright a herd stays calm this long
    // Grazing: a rest between two things it does, then grazing a while (and a slow step or two on), now
    // and then up to a feeder with a free place, or the trough. One walking about that comes up against
    // another stops there and grazes (or, the herd not grazing, stands stopTicks).
    coolTicks: [40, 160],
    stopTicks: [40, 80],
    feedChance: 0.15,
    drinkChance: 0.08,
    grazeChance: 0.6,
    stepChance: 0.6,
    grazeTicks: [100, 260],
    feedTicks: [160, 320],
    drinkTicks: [80, 140],
    walkSteps: 400, // blocks of a way through the exhibit, at most
    wildWalkSteps: 24, // in the wild
    wildNodes: 600, // blocks looked at for a way in the wild, at most (each one read from the world)
    // Foals: nursing at the mother's left flank (nurseSide: blocks to her left and ahead), keeping within
    // foalStray blocks of her, playing in bursts.
    nurseEvery: [1200, 2400],
    nurseTicks: [100, 200],
    nurseSide: [0.5, 0.05],
    foalStray: 6,
    playChance: 0.25,
    playTicks: [40, 80],
    playSoundEvery: 60,
    imprintRange: 3, // a newborn's first park day, its mother drives off any grown-up this close
    // The stallion herds a straggler (this far out from the others) back in; greetings; fights between
    // rival stallions (one walks up to the other from as far as rivalReach blocks) and sparring between
    // bachelors. Each comes round when its time is up and those in it are free (standing about, or
    // grazing: they look up from the grass for it); when they aren't, it's tried again tryAgain later.
    tryAgain: [60, 140],
    rivalReach: 24,
    herdEvery: [600, 1200],
    strayDist: 8,
    greetEvery: [800, 1600],
    greetTicks: [60, 100],
    fightEvery: [1200, 2400],
    sparEvery: [800, 1600],
    fightTicks: [80, 120],
    sparTicks: [100, 160],
    kickTicks: 24, // the kick out behind that ends a fight
    // Single file: blocks between one and the next (a foal closer behind its mother). In the wild they
    // walk off wildTrekSteps blocks; in a zoo to the water, a feeder or across the exhibit (trekReach
    // blocks away at least). A trek ends after trekTicks however far it got.
    fileGap: { adult: 3, foal: 2 },
    wildTrekSteps: [16, 24],
    trekReach: 8,
    trekTicks: 900,
    // Resting: a share of the grown-ups pair up (grooming side by side facing opposite ways, the partner
    // groomSide blocks to the left and ahead; or resting head to tail, restSide), the others doze; one may
    // lie down (lieChance), maybe for a roll in the dust (rollChance, rollAfter ticks after it settles),
    // then up and a shake.
    pairShare: 0.3,
    groomSide: [0.85, 0.9],
    restSide: [0.8, 0.55],
    groomTicks: [200, 400],
    restPairTicks: [300, 600],
    dozeTicks: [200, 500],
    lieChance: 0.5,
    lieTicks: [400, 900],
    rollChance: 0.5,
    rollAfter: 40,
    shakeTicks: 36,
    // Night: one stands watch (a turn of watchTicks); the others lie down, now and then flat out asleep.
    watchTicks: [600, 1200],
    sleepChance: 0.025,
    sleepTicks: [400, 1200],
    // Sounds, one herd's worth at a time: tearing grass, a snort or a whinny.
    eatEvery: 60,
    idleEvery: [400, 800],
    // How long the client takes to lie down, get up, roll, fall asleep and wake (gen/zebra_anim.py), so
    // nothing changes under it.
    downTicks: 48,
    upTicks: 46,
    rollTicks: 76,
    toSleepTicks: 30,
    wakeTicks: 26,
  },
  // Big predators (0.1.75: lions; 0.1.76: tigers; 0.1.77: crocodiles; animals/predators.js,
  // animals/predatorRules.js, research/predators_plan.md). Times in ticks (20 a second); distances in blocks.
  predators: {
    // Inside a dangerous exhibit ("Warn, then swipe"): a loose animal this close to a player in Survival
    // or Adventure warns (crouched, ears flat, a growl); stay within strikeRange for warnTicks (sneaking:
    // sneakWarnTicks), or come within closeRange, and it charges for up to chargeTicks; within reach it
    // swipes once (3 hearts and a shove), then backs off for backTicks (missBackTicks after a miss).
    danger: { warnRange: 8, leaveSlack: 4, strikeRange: 5, closeRange: 2.5, warnTicks: 60, sneakWarnTicks: 120, chargeTicks: 40, reach: 1.8, damage: 6, knock: 1.2, lift: 0.35, backTicks: 200, missBackTicks: 100 },
    // Holding Dens: an animal called in comes within callTicks or the call lapses; a keeper gives up
    // shifting them after shiftSeconds (park seconds); too few dens caps comfort.
    dens: { callTicks: 600, shiftSeconds: 90, comfortCap: 60 },
    // The double Keeper Gate: the outer gate 2 to 4 blocks from the inner one, in line with it.
    gates: { pairMin: 2, pairMax: 4 },
    // A Meat Ration thrown down: wild predators within range go to it, and stay calm calmTicks after eating.
    bait: { range: 16, calmTicks: 300, releaseCalmTicks: 600 }, // a released one: 30 s to walk away
    // Fast days: big cats fasted one park day in fastEvery (keepers skip their feed that day, as zoos do);
    // that day their satiety drains at fastDrain of the usual rate, so it's no hardship.
    fastEvery: 7,
    fastDrain: 0.25,
  },
  // Lions (animals/lion.js, animals/lionRules.js). Times in ticks; [a, b] is anywhere from a to b.
  lion: {
    // The pride's mood through the day, by weight: resting (lions rest 20 hours of the 24, most around
    // midday), social (head rubs, licking), patrol (the fence walk, scent marking), the roaring chorus
    // (at dusk and before dawn) and the cubs' play. A mood lasts moodTicks.
    moods: {
      day: { rest: 6, social: 2, patrol: 1, roar: 0, play: 1 },
      midday: { rest: 9, social: 1, patrol: 0.3, roar: 0, play: 0.5 },
      dusk: { rest: 2, social: 2, patrol: 3, roar: 3, play: 2 },
      night: { rest: 4, social: 2, patrol: 3, roar: 1, play: 1 },
      dawn: { rest: 2, social: 2, patrol: 2, roar: 3, play: 1 },
    },
    moodTicks: [1200, 2400],
    prideReach: 16, // wild lions this close together are one pride
    // Resting together: side by side, touching (gap blocks between bodies, rows rowGap apart, perRow to a
    // row), a grown male maleOff blocks off the end of the pile.
    pile: { gap: 0.8, rowGap: 2.4, perRow: 4, maleOff: 3 },
    ledgePerLion: 2, // ledge blocks (a floor block 1 or 2 higher than the floor beside it) for each grown lion
    ledgeComfortCap: 60, // comfort can't rise above this without enough ledges
    coalitionMax: 2, // grown males a pride holds; more fight
    coalitionComfortCap: 45, // comfort can't rise above this while too many males share the pride
    coolTicks: [60, 200], // a pause between two things it does
    lieTicks: [600, 1600],
    sleepChance: 0.45, // a rest flat out asleep (on its side, or now and then on its back) rather than on its chest
    backChance: 0.2,
    yawnChance: 0.15,
    nurseChance: 0.5, // a lioness with cubs nurses them in her rest
    nurseTicks: [300, 600],
    socialTicks: [80, 160],
    scentTicks: [80, 140],
    roarTicks: 240, // a bout of roaring (each roar a few seconds, then grunts)
    playTicks: [120, 240],
    feedChance: 0.12,
    drinkChance: 0.08,
    feedTicks: [200, 400],
    drinkTicks: [80, 160],
    besideGap: 0.8, // blocks between two rubbing heads or licking
    suckleGap: 0.9, // a cub suckling, from its mother's middle
    cubStray: 6, // a cub keeps this close to its mother
    patrolReach: 10, // a patrol walk without a Scent Post goes this far
    backOff: 6, // after a swipe it backs off this far
    walkSteps: 400, // blocks of a way through the exhibit, at most
    wildWalkSteps: 24,
    wildNodes: 1200, // a way search's cells, at most: enough for wildWalkSteps across open ground on the diagonal
    chaseSteps: 32, // a charge plans this far ahead, at most
    chaseNodes: 2100, // enough for chaseSteps on the diagonal (a pride 16 blocks off, hurt from 24)
    idleEvery: [300, 700], // a grunt or a moan now and then
    // The wild hunt (Austin, 2026-10-15: "Also make them very dangerous in the wild"): a pride spots
    // anyone in Survival or Adventure within spotDay blocks by day and spotNight at dusk, by night and at
    // dawn (sneaking: sneakFactor of that), stalks for up to stalkTicks, charges from chargeRange (6 blocks
    // a second, faster than a sprint), and bites and swipes (damage 8: 4 hearts) every biteTicks within
    // reach. A male holds back roaring for maleHoldTicks first. It keeps after them until they're
    // leaveSlack blocks beyond its spotting range; after chaseTicks of charging it rests restTicks.
    // Hurt by someone, it and its pride go after them for hurtTicks. Stalking, the lionesses fan out
    // flankDeg apart round the one they're after, so the charge comes from several sides.
    hunt: { spotDay: 16, spotNight: 24, sneakFactor: 0.5, leaveSlack: 8, chargeRange: 8, reach: 1.8, stalkTicks: 200, maleHoldTicks: 80, damage: 8, biteTicks: 30, knock: 0.4, lift: 0.2, hurtTicks: 600, chaseTicks: 400, restTicks: 300, growlRange: 12, tellEvery: 600, flankDeg: 45 },
  },
  // Tigers (0.1.76; animals/tiger.js, animals/tigerRules.js, animals/tigerTurns.js). Times in ticks; [a, b]
  // is anywhere from a to b; distances in blocks.
  tiger: {
    // A tiger's mood through the day, by weight (each its own: they live alone): resting (a zoo tiger sleeps
    // a third of the day and rests another quarter: Biolatti et al. 2016), patrol (the boundary walk and
    // marking), swim (across the pool and out), soak (lying in the shallows, mostly in the midday heat),
    // roar (rare: tigers call far less than lions) and play (a tigress's cubs). No pool: no swim; no
    // shallows: no soak; no cubs: no play.
    moods: {
      day: { rest: 6, patrol: 2, swim: 1, soak: 1, roar: 0, play: 1 },
      midday: { rest: 6, patrol: 0.3, swim: 1.5, soak: 3, roar: 0, play: 0.5 },
      dusk: { rest: 2, patrol: 4, swim: 1, soak: 0.3, roar: 0.6, play: 2 },
      night: { rest: 4, patrol: 3, swim: 0.5, soak: 0, roar: 0.2, play: 1 },
      dawn: { rest: 2, patrol: 3, swim: 1, soak: 0, roar: 0.6, play: 1 },
    },
    moodTicks: [1200, 2400],
    coolTicks: [60, 200], // a pause between two things it does
    lieTicks: [600, 1600],
    sleepChance: 0.5, // a rest flat out asleep (on its side, or now and then on its back) rather than on its chest
    backChance: 0.15,
    groomChance: 0.25, // a rest spent licking its paws and face
    groomTicks: [120, 240],
    yawnChance: 0.15,
    nurseChance: 0.5, // a tigress with cubs nurses them in her rest
    nurseTicks: [300, 600],
    socialTicks: [60, 120], // a cub sitting by its mother while she marks or calls
    scentTicks: [80, 140],
    rollTicks: [80, 140], // rolling on its back in the grass
    soakTicks: [600, 1400],
    roarTicks: 160, // a long "aaonh" or two
    playTicks: [120, 240],
    feedChance: 0.12,
    drinkChance: 0.1,
    feedTicks: [200, 400],
    drinkTicks: [80, 160],
    // Chuffing (prusten: soft puffs through the nose, the friendly greeting): to a player standing still at
    // the fence within chuffRange, at most once in chuffEvery; a tigress to her cubs; one let out of its den.
    chuffRange: 6,
    chuffEvery: 600,
    chuffTicks: 40,
    sparTicks: [60, 100], // two grown tigers loose together rear up and swat, then break off a while
    sparRest: [200, 400],
    suckleGap: 0.9, // a cub suckling, from its mother's middle
    cubStray: 6, // a cub keeps this close to its mother
    patrolReach: 10, // a patrol walk without a Scent Post goes this far
    backOff: 6, // after a swipe it backs off this far
    walkSteps: 400, // blocks of a way through the exhibit, at most
    wildWalkSteps: 24,
    wildNodes: 1200,
    chaseSteps: 32,
    chaseNodes: 2100,
    idleEvery: [400, 900], // a grunt or a moan now and then
    // The turns and introductions (animals/tigerTurns.js): one park day in introEvery, while breeding is on,
    // a grown male and a tigress without cubs are let out together; breeding needs one in the last
    // introWindow park days (tigers meet only to mate: AZA, introductions during oestrus and for breeding).
    introEvery: 4,
    introWindow: 2,
    // Privacy (AZA: "rock outcroppings, hills, and foliage" to get out of sight): screened floor blocks for
    // each grown tiger; fewer caps comfort. Two grown tigers loose together cap it lower.
    screenPerTiger: 6,
    privacyComfortCap: 60,
    solitaryComfortCap: 40,
    // The wild ambush (Austin, 2026-10-15: "Also make them very dangerous in the wild"; animals/tigerRules.js
    // huntStep): it spots anyone in Survival or Adventure within spotDay blocks by day and spotNight at
    // dusk, by night and at dawn (sneaking: sneakFactor of that) and keeps after them till they're
    // leaveSlack beyond. It creeps up only while their back is turned (more than lookDeg off its way);
    // looked at, it freezes flat (grass rustles within rustleRange), and stared at for stareTicks it gives
    // up for giveUpTicks (the Sundarbans masks). From rushBack blocks behind them, or rushAny whatever, it
    // rushes (7 blocks a second) for up to rushTicks, then rests restTicks; within pounceRange it leaps on
    // them once a rush (pounceDamage 10: 5 hearts, a hard shove), and within reach it bites (damage 8)
    // every biteTicks. Hurt by someone, it goes for them for hurtTicks.
    hunt: { spotDay: 20, spotNight: 28, sneakFactor: 0.5, leaveSlack: 10, lookDeg: 50, stareTicks: 160, giveUpTicks: 600, rushBack: 10, rushAny: 6, pounceRange: 4, reach: 1.8, pounceDamage: 10, pounceKnock: 1.4, pounceLift: 0.45, damage: 8, biteTicks: 30, knock: 0.4, lift: 0.2, rushTicks: 80, restTicks: 300, hurtTicks: 600, tellEvery: 600, rustleRange: 10 },
  },
  // Crocodiles (0.1.77; animals/croc.js, animals/crocRules.js). Times in ticks; [a, b] is anywhere from a to b;
  // distances in blocks.
  croc: {
    // A crocodile's mood for a while, by weight: bask (on the sunny bank, gaping: Cott 1961, "the hours from
    // 9:00 a.m. to 4:00 p.m. continuously basking with their jaws open"), shade (gaping in the shade at the
    // hottest time), halfout (lying at the waterline, the back end in the water), float (eyes up), submerge
    // (resting on the bottom), swim (cruising along the shore) and display (a grown male at dawn and dusk with
    // a female about). Nights are in the water; rain keeps them in it too.
    moods: {
      day: { bask: 6, shade: 0, halfout: 2, float: 2, submerge: 1, swim: 1, display: 0 },
      midday: { bask: 2, shade: 3, halfout: 3, float: 2, submerge: 2, swim: 0.5, display: 0 },
      dusk: { bask: 0.5, shade: 0, halfout: 1, float: 4, submerge: 1, swim: 2, display: 3 },
      night: { bask: 0, shade: 0, halfout: 0.5, float: 5, submerge: 2, swim: 2, display: 0 },
      dawn: { bask: 1, shade: 0, halfout: 1, float: 3, submerge: 1, swim: 2, display: 3 },
    },
    moodTicks: [1200, 2400],
    coolTicks: [40, 160], // a pause between two things it does
    lieTicks: [600, 1600],
    floatTicks: [400, 1200],
    driftEvery: [200, 500], // floating, it drifts to another spot now and then
    underTicks: [400, 1200], // resting on the bottom
    slidePace: 1.6, // blocks a second, the belly slide down the bank
    displayTicks: 280, // two of the client's 7 s display cycles
    rubChance: 0.3, // a male displaying in the breeding season goes to rub jaws with a female floating near
    rubRange: 8,
    rubTicks: 200,
    meetRange: 3, // two grown ones this close: the smaller gives way (the snout lift)
    meetChance: 0.5,
    meetEvery: 1200,
    snoutTicks: 50,
    feedTicks: 52, // reared up snapping the meat off the feeder (two jerks)
    rollTicks: 70, // the death roll, tearing the meat (about 1.6 rolls a second: Fish et al. 2007)
    swallowTicks: 48, // the head tossed up three times (the client's 2.4 s)
    mealShowTicks: 2400, // a meal is played for players within 2 minutes of it
    digTicks: 240, // digging the nest with the hind feet
    guardTicks: [600, 1400], // lying by it
    guardLeave: 0.1, // now and then a while in the water near it
    crecheRange: 6, // the young keep this close to their mother
    chirpChance: 0.04,
    chirpTicks: 40,
    backOff: 6, // after a snap it backs off this far
    walkSteps: 400,
    wildWalkSteps: 24,
    wildNodes: 1200,
    chaseSteps: 32,
    chaseNodes: 2100,
    // The exhibit (crocRules.js): a sunny basking bank, bankPerCroc blocks within bankReach of the water for
    // each grown crocodile ("at least one land basking area per crocodile": SA DENR), open to the sky (sky
    // blocks up) and not rough; spots bankGap apart (one lies across 3 or 4 blocks). The smallest go without
    // when there are too few: their comfort is capped at bankComfortCap. Deep water for all to go under at once
    // without touching (SA DENR; GB 2025 A3.40): deepPerCroc spots 2 deep for each grown one and deepPerYoung for
    // each young one, or comfort is capped at submergeComfortCap. Shore clearance: the inner Keeper Gate at
    // least gateToWater blocks from the water.
    bankPerCroc: 4,
    bankReach: 3,
    bankGap: 2.5,
    sky: 12,
    bankComfortCap: 55,
    deepPerCroc: 4,
    deepPerYoung: 1,
    submergeComfortCap: 50,
    gateToWater: 4,
    // The nest: sand or red sand floor nestNear to nestFar blocks from the water ("a few metres from the
    // bank"); in full sun about sunMales of the hatchlings are males (34 C: about 81%, Hutton 1987), shaded
    // all females; the dug-open nest stays nestHatchedDays after the hatching.
    nestNear: 2,
    nestFar: 5,
    sunMales: 0.8,
    nestHatchedDays: 2,
    // The wild (Austin, 2026-10-15: "Also make them very dangerous in the wild"; crocRules.js huntStepCroc): it
    // spots anyone in Survival or Adventure within spotDay blocks by day and spotNight at dusk, by night and at
    // dawn (sneaking: sneakFactor of that), keeping after them till they're leaveSlack beyond. From the water it
    // stalks under the surface (stalkPace blocks a second), up to look every checkEvery for checkTicks; within
    // lungeRange of it and lungeWater of the water it lunges (lungePace blocks a second, lungeTicks), and within
    // grabReach at the end it bites (biteDamage), holds on, drags them in (dragPace, up to dragTicks) and rolls
    // (rolls times, one every rollEvery, rollDamage each); hit, it lets go and backs off letGoTicks; a miss,
    // missTicks. A swimmer it chases at swimChase. On land: within landWarn it gapes and hisses, within
    // landSnap it lunges; hurt there it chases (landChasePace) up to landChaseTicks, no further than landReach
    // from the water. Hurt by someone, it goes for them for hurtTicks.
    hunt: { spotDay: 12, spotNight: 18, sneakFactor: 0.5, leaveSlack: 6, stalkPace: 1.5, checkEvery: 80, checkTicks: 30, lungeRange: 5, lungeWater: 3, lungePace: 8, lungeTicks: 14, grabReach: 2.2, biteDamage: 8, dragPace: 2, dragTicks: 80, rolls: 3, rollEvery: 20, rollDamage: 3, letGoTicks: 200, missTicks: 100, swimChase: 5, landWarn: 6, landSnap: 3, landReach: 6, landChasePace: 3.5, landChaseTicks: 60, hurtTicks: 600, tellEvery: 600 },
  },
  // Red pandas (0.1.79; animals/redpanda.js, animals/pandaRules.js). Times in ticks; [a, b] is anywhere from a
  // to b; distances in blocks. The day (world time of day: 0 sunrise, 6000 noon, 12000 sunset, 18000
  // midnight): active at dawn, at dusk and for a spell around midnight (crepuscular, with a smaller peak near
  // midnight: Bugler et al. 2023), resting through the day, asleep through the night.
  redpanda: {
    dawn: [22500, 1500],
    dusk: [11000, 13500],
    midnight: [17000, 19000],
    // The exhibit: canopyPer canopy blocks for each grown one (up in the trees, reached by climbing), a Nest Box
    // for each, and in a hot biome (hotTags) shade over `shade` of the floor; without them comfort stays under
    // the caps (heat above 27 C is critical for them: the AZA manual, so the shade cap is the lowest).
    canopyPer: 6,
    canopyComfortCap: 55,
    nestComfortCap: 55,
    hotTags: ["desert", "savanna", "mesa"],
    shade: 1 / 3,
    shadeComfortCap: 45,
    nestDays: 1, // cubs stay in the Nest Box their first park day
    bait: ["zoocraft:leafy_ration"], // held this close (8 blocks) by someone, a red panda stops what it's doing for them
    interestTicks: 400, // how long it heads for something (a tree, the feeder, a Nest Box) before giving up
    coolTicks: 60, // a pause between two things it does
    // Climbing (the raccoon's legs, animals/climbRules.js): at most maxUp blocks up a trunk, hug blocks off the
    // bark, gripTicks to take hold, climbTicks a block up, downTicks a block down (head first), acrossTicks a
    // block along the canopy; a pause on the way up now and then (pauseChance, pauseTicks); clinging to the
    // trunk where it can't get onto the canopy (clingTicks).
    maxUp: 10,
    hug: 0.18,
    gripTicks: 4,
    climbTicks: 9,
    downTicks: 7,
    acrossTicks: 7,
    pauseChance: 0.3,
    pauseTicks: 50,
    clingTicks: [80, 200],
    // Up on the canopy: it maps canopyCells blocks of it; active, it makes `trips` trips along it, each tripMin
    // to tripMax blocks, stopping to look about (lookTicks); resting or asleep, it lies there restTicks
    // (draped over a branch by day, curled up at night, sprawled panting in the heat), or goes into a Nest Box
    // beside the canopy (nestNight at night, nestDay by day; nestTicks to get in). drapeShift: how far toward the
    // edge it lies, so its legs and tail hang over.
    canopyCells: 96,
    trips: [1, 3],
    tripMin: 3,
    tripMax: 12,
    lookTicks: [60, 160],
    restTicks: [1200, 2400],
    nestNight: 0.7,
    nestDay: 0.3,
    nestTicks: 10,
    drapeShift: 0.25,
    // In the Nest Box: its head out of the hole. The box's front is nestFront in front of its middle, the back of
    // a grown one's head headBack in front of its own middle (gen/redpanda.py), its floor nestFloor up.
    nestFront: 0.1875,
    headBack: 0.179,
    nestFloor: 0.0625,
    // On the ground: sat up at the feeder chewing bamboo (eatTicks), grooming (groomTicks), a cub's play
    // (playTicks), each started now and then (actChance); lying down where it is with nowhere to climb
    // (groundRestChance, groundRestTicks).
    eatTicks: [160, 300],
    groomTicks: [100, 200],
    playTicks: [100, 200],
    actChance: 0.25,
    groundRestChance: 0.1,
    groundRestTicks: [600, 1200],
    // The warning: someone in Survival or Adventure within standRange of one on the ground makes it stand up on
    // its hind legs, arms up, hissing (standTicks), at most once every standCool. It does no harm. A wild one
    // goes up a tree when someone comes within shyRange.
    standRange: 2,
    standTicks: 50,
    standCool: 300,
    shyRange: 8,
    // Getting out of an exhibit that isn't climb-proof (as the raccoon's): within escapeReach of the way out,
    // escapeChance each look; dropTicks a block dropping, at most maxDown blocks.
    escapeReach: 2,
    escapeChance: 0.2,
    dropTicks: 2,
    maxDown: 24,
  },
  // Gorillas (0.1.80; animals/gorilla.js, animals/gorillaRules.js). Times in ticks; [a, b] is anywhere from a
  // to b; distances in blocks.
  gorilla: {
    // The ape measure (exhibits/geometry.js floodApe): how far above its feet one pulls itself up onto a top
    // (a silverback's reach is about 2.4 m standing; EAZA 2024: non-climbable walls 4 m or higher).
    reach: 3.5,
    // The troop: one silverback with the females and young; two grown males with females fight (comfort
    // can't rise above rivalComfortCap); a bachelor group of males only gets on with bachelorMax at most.
    bachelorMax: 4,
    rivalComfortCap: 45,
    // They can't swim: water 2 or more deep anywhere in the exhibit keeps comfort under deepComfortCap.
    deepComfortCap: 40,
    rideDays: 2, // an infant rides on its mother's back this many park days
    // The troop's mood through the day, by weight (gorillaRules.js dayPart, pickMood): feeding in the morning,
    // a midday rest in day nests while the young play, feeding again, night nests built before dusk, asleep
    // through the night. A mood lasts moodTicks.
    moods: {
      morning: { feed: 6, travel: 2, social: 2 },
      midday: { rest: 6, social: 3, feed: 1 },
      afternoon: { feed: 5, travel: 2, social: 2, rest: 1 },
      nesting: { nest: 1 },
      night: { sleep: 1 },
    },
    moodTicks: [900, 1800],
    troopReach: 16, // wild gorillas this close together are one troop
    restRing: 2.2, // resting round the silverback this far off
    follow: 8, // the troop keeps within this of him; further and one goes to him
    travelReach: 12, // a travel goes this far at most
    coolTicks: [40, 160], // a pause between two things it does
    eatTicks: [300, 600],
    browseTicks: [200, 400],
    puzzleTicks: [300, 600],
    groomTicks: [200, 400],
    restTicks: [600, 1200],
    sitTicks: [100, 300],
    nestTicks: 200, // building its nest, then asleep in it
    playTicks: [100, 240],
    topTicks: [200, 500], // sat on top of a trunk or a Climbing Frame
    climbChance: 0.3, // a female or a young one in a social mood goes up a trunk or a Climbing Frame
    displayChance: 0.04, // a silverback's chest-beat display, each thing he does
    // Climbing (feet first both ways): at most maxUp blocks up; hug blocks off the bark (a grown one's middle);
    // gripTicks to take hold, climbTicks a block up, downTicks a block down, acrossTicks a block along the top.
    maxUp: 6,
    hug: 0.18,
    gripTicks: 6,
    climbTicks: 10,
    downTicks: 10,
    acrossTicks: 10,
    // Walking: the longest way in an exhibit (blocks) and in the wild (and the search's size there); a charge
    // or a chase is a short way at a time.
    walkSteps: 400,
    wildWalkSteps: 24,
    wildNodes: 1200,
    chaseSteps: 24,
    chaseNodes: 1600,
    // Getting out of an exhibit without strong walls (the ape measure's way out): within escapeReach of its
    // start, escapeChance each look; dropTicks a block dropping, at most maxDown blocks.
    escapeReach: 2,
    escapeChance: 0.1,
    dropTicks: 3,
    maxDown: 24,
    idleEvery: [300, 700], // a contented grumble now and then
    // A wild silverback's bluff (Austin's card, "Bluff"; gorillaRules.js bluffStep): within displayRange of
    // someone in Survival or Adventure he hoots and beats his chest (displayTicks); still within chargeRange
    // he charges and stops stopShort off; within closeRange, or after they hurt one of the troop (for
    // hurtTicks), the charge is real: a shove for `damage` within reach. Then he lets them be (backTicks;
    // missBackTicks when he missed). tellEvery: how often a player is told what's happening.
    bluff: { displayRange: 10, leaveSlack: 4, chargeRange: 6, closeRange: 3, stopShort: 2.5, reach: 1.8, displayTicks: 80, chargeTicks: 40, standTicks: 100, backTicks: 400, missBackTicks: 200, damage: 6, knock: 1.4, lift: 0.35, hurtTicks: 600, tellEvery: 600 },
  },
  // Owls (0.1.81; animals/owl.js, animals/owlRules.js). Times in ticks; [a, b] is anywhere from a to b; distances
  // in blocks; speeds in blocks a tick.
  owl: {
    // The night bird's day (world time of day: 0 sunrise, 6000 noon, 12000 sunset, 18000 midnight): the twilights
    // it hoots in and goes out or comes back, the night between; the rest is day, roosting.
    phases: { dusk: [11800, 13800], night: [13800, 22200], dawn: [22200, 23950] },
    // Flights: a take-off gathering speed (accel), a cruise of a few wingbeats (flapTicks) and a glide (glideTicks),
    // slowing to land (brake), feet first over the last landStretch. About 6 m/s in an aviary, 8 in the wild;
    // an owlet just out of the box only flutters.
    fly: { cruise: 0.32, slow: 0.04, accel: 0.03, brake: 0.035, landStretch: 1.2, takeoffStretch: 1, flapTicks: 16, glideTicks: 14 },
    wildFly: { cruise: 0.42, slow: 0.04, accel: 0.035, brake: 0.04, landStretch: 1.4, takeoffStretch: 1.2, flapTicks: 14, glideTicks: 20 },
    owletFly: { cruise: 0.14, slow: 0.03, accel: 0.02, brake: 0.025, landStretch: 0.8, takeoffStretch: 0.6, flapTicks: 30, glideTicks: 4 },
    maxNodes: 6000, // the most air blocks one search for a way looks through
    retryTicks: 200, // no way to where it wanted: it looks again after this
    // The aviary (AZA 2019: perches at varied heights): 2 Perches or more, the highest and the lowest perchSpread
    // or more apart, else comfort stays under perchComfortCap. A Perch lowPerch or less over the floor is low.
    minPerches: 2,
    perchSpread: 2,
    perchComfortCap: 50,
    lowPerch: 2,
    // By day: roosting, eyes half shut (open, watching, with someone within wakeRange), preening now and then.
    wakeRange: 5,
    preenChance: 0.03,
    preenTicks: [80, 160],
    // Dusk: a bout of hoots (bout of them, hootGap apart, the first after firstHoot), its mate answering within
    // `answer`; now and then one in the night too.
    bout: [4, 8],
    firstHoot: [20, 200],
    hootGap: [120, 220],
    answer: [25, 50],
    hootTicks: 40,
    hootVolume: 2.5,
    nightHootChance: 0.01,
    // The night: watching from a perch a while, then off: to the feeder (feedChance, at most once a mealGap),
    // mantling over the food (eatTicks), or to another perch. At dawn, a pellet.
    watchTicks: [300, 700],
    feedChance: 0.35,
    mealGap: 2400,
    eatTicks: [160, 260],
    pelletTicks: 50,
    // The threat display at someone in Survival or Adventure this close (on the ground, a low perch or in the
    // Nest Box), and how long before it can display again.
    displayRange: 3,
    displayTicks: 80,
    displayCool: 160,
    // Owlets: their first nestDays park days in the Nest Box, begging (begChance a look) at a parent; then hops of
    // up to owletRange about the floor and the low perches, owletHop apart.
    nestDays: 2,
    begChance: 0.3,
    owletRange: 5,
    owletHop: [200, 500],
    // The wild: a Meat Ration within baitRange draws it down to land baitLand from you; it roosts and hops among
    // treetops within treeRange of where it was found (treeSamples columns looked at), pounces on the ground
    // within pounceRange (pounceChance of a night move, there for pounceTicks), and someone within flushRange of
    // it up a tree (or still by it after the display) sends it to a tree fleeMin or more from them.
    baitRange: 12,
    baitLand: 2,
    treeRange: 16,
    treeSamples: 40,
    pounceChance: 0.3,
    pounceRange: 10,
    pounceTicks: [100, 160],
    flushRange: 4,
    fleeMin: 10,
  },
  // Crimson Grazers (0.1.84; animals/grazer.js, animals/grazerRules.js; on the musk ox, research/nether_facts.md).
  // Times in ticks; [a, b] is anywhere from a to b; distances in blocks. The day (world time of day: 0 sunrise,
  // 6000 noon, 12000 sunset, 18000 midnight): grazing through the morning and the afternoon, lying down together
  // round noon (chewing the cud) and through the night (mostly asleep).
  grazer: {
    morning: [23000, 5000],
    midday: [5000, 7000],
    afternoon: [7000, 12500],
    // The exhibit: nyliumCells crimson nylium blocks in the floor and a crimson stem to rub on; without them
    // comfort stays under the caps.
    nyliumCells: 16,
    nyliumComfortCap: 55,
    rubComfortCap: 60,
    bait: ["zoocraft:fungal_ration", "minecraft:crimson_fungus", "minecraft:warped_fungus"], // held this close (8 blocks) by someone, a grazer stops what it's doing for them, and they aren't a threat
    interestTicks: 400, // how long it heads for something (the feeder, a stem) before choosing again
    coolTicks: 60, // a pause between two things it does
    actChance: 0.3, // grazing: the chance each half second that it stops to crop where it stands
    grazeTicks: [100, 240],
    eatTicks: [120, 240],
    rubTicks: [80, 160],
    restTicks: [600, 1200],
    restNear: 4, // lying down within this of the lead (a calf of its mother), or anywhere after interestTicks
    gruntChance: 0.006,
    // The herd: wild grazers within herdRange of another are one herd. The ring (the musk ox's defence) forms
    // against someone in Survival or Adventure within ringRange of a grown one (a zoo herd: inside the exhibit
    // and within ringRangeZoo), and breaks up ringCalmTicks after they've gone. Places: the grown ones round the
    // middle ringSpacing apart (at least ringMin out), the young ringYoung from it; gliding there at ringPace a tick.
    herdRange: 32, // as far as the follow goal looks for the lead (search_range 32): a stray within it is pulled back
    ringRange: 8,
    ringRangeZoo: 6,
    ringCalmTicks: 100,
    ringMin: 2,
    ringSpacing: 1.8,
    ringYoung: 0.5,
    ringHold: 3, // once ringed, they hold it while the threat stays within this much more of the ring range
    strayRange: 10, // a herd member this far from its lead stops going to feeders and stems, and follows it back
    ringGap: 1.5, // the front of the ring stays this far from the threat (the middle draws back from someone among them)
    ringPace: 0.12,
    // The rush: the bull nearest someone within rushRange of the ring runs at them at rushPace a tick, stopping
    // rushShort from them (its nose a block off), at most once every rushCool. At someone who hurt one of a wild
    // herd (grudgeTicks; the ring forms against them within grudgeRange) it runs right up (realShort) and shoves:
    // shoveDamage (2 hearts), knock and lift, if they're within reach. Not in Peaceful.
    rushRange: 3,
    rushPace: 0.3,
    rushShort: 2.2,
    rushCool: 160,
    stampTicks: 20, // with no room to lunge (someone right at the ring, or something in the way) it stamps where it stands
    grudgeTicks: 1200,
    grudgeRange: 16,
    realShort: 1.4,
    reach: 1.8,
    shoveDamage: 4,
    knock: 1.0,
    lift: 0.3,
    tellEvery: 600,
  },
  // Warped Geckos (0.1.85; animals/gecko.js, animals/geckoRules.js; on the New Caledonian giant gecko,
  // research/nether_facts.md). Times in ticks; [a, b] is anywhere from a to b; distances in blocks, speeds in blocks
  // a tick. The day (world time of day: 0 sunrise, 6000 noon, 12000 sunset, 18000 midnight): out at dusk, calling;
  // climbing and hunting through the night; back to its hide at dawn, asleep there by day. A nocturnal house turns
  // it a half-day round.
  gecko: {
    phases: { dusk: [11800, 13800], night: [13800, 22200], dawn: [22200, 23950] },
    // The exhibit: wallFaces wall faces to cling to for each gecko, a hide each (a crack or a Burrow Shelter), one
    // grown male; without them comfort stays under the caps. The wall measure keeps where the first crackKeep cracks are.
    wallFaces: 16,
    wallsComfortCap: 55,
    hideComfortCap: 60,
    rivalComfortCap: 50,
    crackKeep: 32,
    bait: ["zoocraft:insect_ration"], // held this close (8 blocks) by someone, a gecko comes down to the floor for them, and they aren't a threat
    walk: 0.06,
    run: 0.16,
    stalk: 0.02, // creeping the last move up to a moth
    limit: 900, // spots a route search looks at
    zooUp: 6, // an exhibit not measured for its walls yet: routes keep to its floor's box and this far up
    wildReach: 10, // a wild one keeps within wildReach of where it was met, wildDown below and wildUp above
    wildDown: 6,
    wildUp: 12,
    // The night: a grown male keeps within maleLow of the floor (the males hold the lower branches); each move
    // wanderMin to wanderMax steps; between moves it clings still for watchTicks. Each time it chooses, now and then
    // it calls (callChance; callTicks, then callRest still) or licks an eye (lickChance; lickTicks).
    maleLow: 2,
    wanderMin: 3,
    wanderMax: 14,
    watchTicks: [100, 300],
    callChance: 0.05,
    callTicks: 40,
    callRest: [100, 200],
    lickChance: 0.15,
    lickTicks: [30, 50],
    // By day: asleep sleepTicks at a time; one that found no hide looks again after hideLook.
    sleepTicks: [400, 800],
    hideLook: 1200,
    // Moths: at night a stocked Insect Feeder lets one out every mothEvery, onto a wall within mothReach of it; it
    // stays mothTicks. A gecko within mothRange goes for it, creeping the last move; a freeze (freezeTicks), the snap
    // (snapTicks), a lick of the lips. A wild one draws a moth to its glow now and then (wildMothChance).
    mothEvery: [300, 700],
    mothTicks: 600,
    mothReach: 3,
    mothRange: 10,
    wildMothChance: 0.03,
    freezeTicks: 20,
    snapTicks: 10,
    // Rivals: two grown males within rivalRange at night bob their heads at each other (bobTicks), at most once every rivalCool.
    rivalRange: 3,
    bobTicks: 60,
    rivalCool: 600,
    // Someone in Survival or Adventure within threatRange (not tempting it): the threat (threatTicks), then it runs
    // off and up (a score of up to fleeUp blocks up, and away from them, within fleeMax moves); not again for threatCool.
    threatRange: 2,
    threatTicks: 30,
    threatCool: 200,
    fleeUp: 3,
    fleeMax: 12,
    // An exhibit whose air leads out: at night, escapeChance each time it chooses, it climbs out (up to escapeReach
    // past the walls; a search of escapeLimit spots), and the park members hear where.
    escapeChance: 0.05,
    escapeReach: 4,
    escapeLimit: 2000,
  },
  // Cinder Boars (0.1.87; animals/boar.js, animals/boarRules.js; on the wild boar, research/nether_facts.md). Times in
  // ticks; [a, b] is anywhere from a to b; distances in blocks. The day (world time of day: 0 sunrise, 6000 noon,
  // 12000 sunset, 18000 midnight): foraging through the morning and from the afternoon into the night, wallowing in
  // the heat of the day, asleep late at night.
  boar: {
    morning: [23000, 3000],
    midday: [3000, 9000],
    afternoon: [9000, 18000],
    // Without Thermal Mud enough in the floor (species.wallow) comfort stays under this: the heat is too much for them.
    wallowComfortCap: 50,
    bait: ["zoocraft:ember_ration", "zoocraft:fungal_ration", "minecraft:crimson_fungus"], // held this close (8 blocks) by someone, a boar stops what it's doing for them, and they aren't a threat
    interestTicks: 400, // how long it heads for something (the feeder, ground to root in, a rock to rub on) before choosing again
    seekTicks: 800, // mud, or a rock to rub on, it can't get to in this long: it gives up for now
    coolTicks: 60, // a pause between two things it does
    actChance: 0.3, // foraging: the chance each half second that it stops to root where it stands
    rootTicks: [100, 240],
    eatTicks: [120, 240],
    wallowTicks: [120, 240],
    rubTicks: [80, 160],
    restTicks: [600, 1200],
    sleepTicks: [1200, 2400],
    restNear: 4, // lying down within this of the lead (a piglet of its mother), or anywhere after interestTicks
    muddyTicks: 3600, // the mud coat dries and flakes off after 3 minutes
    gruntChance: 0.006,
    // The sounder: wild sows and young within sounderRange of another are one sounder (a wild grown boar lives alone);
    // one strayRange from its lead stops going to things and follows it back.
    sounderRange: 24,
    strayRange: 10,
    // The sow's defence (boarRules.js defenceStep; Forestry England): someone in Survival or Adventure within
    // alertRange of a piglet (a zoo sounder: inside the exhibit and within alertRangeZoo) and her mother trots between
    // them (guardGap from the piglets toward them; the piglets huddle behind her) and stands alert. Within bluffRange
    // of her or a piglet she charges and stops short (bluffShort from them); within realRange, or at someone who hurt
    // one of a wild sounder (grudgeTicks; within grudgeRange), for real: right up (realShort) and, within reach,
    // sowDamage (a grown boar boarDamage) and a knockback. At most one charge every chargeCool; calm again calmTicks
    // after they've gone. Glides at trotPace and chargePace a tick. Nothing in Peaceful. Standing guardGap in front of
    // her piglets, she is that much nearer the threat than they are: the bluff starts about 5.5 from them, the real
    // charge about 3.5.
    alertRange: 8,
    alertRangeZoo: 7,
    bluffRange: 4,
    realRange: 2,
    calmTicks: 100,
    guardGap: 1.5,
    huddle: 0.8,
    trotPace: 0.16,
    chargePace: 0.35,
    bluffShort: 2.2,
    realShort: 1.2,
    reach: 1.8,
    chargeCool: 100,
    sowDamage: 3,
    boarDamage: 4,
    knock: 0.9,
    lift: 0.3,
    grudgeTicks: 1200,
    grudgeRange: 16,
    // A wild boar, or a sow without piglets about, trots off walkOff blocks from someone within shyRange, and again
    // each time they're that near once shyAgain has gone by: it keeps its distance.
    shyRange: 6,
    walkOff: 5,
    shyAgain: 40,
    tellEvery: 600,
    buttTellEvery: 6000, // the butting news (mobGriefing off: the wood holds) at most this often an exhibit
    // Getting out through wood (the boar measure's way out): a grown one picking what to do next goes to try it one
    // time in probeChance (pigs test their fences); within escapeReach of its start, escapeChance each look; it butts
    // the wooden block buttTicks first and, through, trots on outRun blocks before it stops to forage.
    probeChance: 0.15,
    escapeReach: 2,
    escapeChance: 0.1,
    buttTicks: 40,
    outRun: 6,
  },
  // Soul Moths (0.1.88, animals/moth.js, animals/mothRules.js; research/nether_pair_plan.md): the hawk moth's day (world
  // time of day: 0 sunrise, 6000 noon, 12000 sunset, 18000 midnight; a moth house turns it a half-day round): out at
  // dusk, at the lights and the feeder through the night, back to a wall at dawn, at rest by day.
  moth: {
    phases: { dusk: [12000, 13500], night: [13500, 22500], dawn: [22500, 24000] },
    // Flights (blocks a tick): quick and short in a moth house (about 3 m/s), faster in the wild; a caterpillar's crawl.
    fly: { cruise: 0.14, slow: 0.03, accel: 0.02, brake: 0.025 },
    wildFly: { cruise: 0.2, slow: 0.03, accel: 0.025, brake: 0.03 },
    crawl: { cruise: 0.02, slow: 0.008, accel: 0.004, brake: 0.004 },
    maxNodes: 4000, // the most air blocks one search for a way looks through
    retryTicks: 200, // no way to where it wanted: it looks again after this
    // Round a soul light (Fabian et al. 2024: a moth keeps its back to the light): a circle orbitRadius blocks out,
    // `under` blocks below a hanging light, `over` above one on the floor, `out` from a wall torch; orbitSpeed blocks a
    // tick for orbitTicks, orbitGap or more behind the next one round it (closer, it slows); now and then (a chance each
    // second) a stall climbing toward a light above (stallRise high, stallTicks long) or an inversion over one below
    // (invertDrop deep, invertTicks long).
    orbitRadius: [0.9, 1.4],
    under: 1.2,
    over: 1.3,
    out: 1.3,
    orbitSpeed: 0.08,
    orbitTicks: [160, 400],
    orbitGap: 0.8,
    stallChance: 0.12,
    stallRise: 0.8,
    stallTicks: 30,
    invertChance: 0.12,
    invertDrop: 0.9,
    invertTicks: 30,
    // At night, by turns: the feeder (sipChance once sipGap ticks have passed since it last sipped; at dusk half that,
    // and the feeder first), a light (orbitChance), a flit to a block up to flitRange away; a hover between.
    sipGap: 1200,
    sipChance: 0.5,
    sipTicks: [80, 160],
    orbitChance: 0.7,
    flitRange: 4,
    hoverTicks: [20, 80],
    // By day up a wall: restMin or more over the floor, high first, and lightBonus more within lightNear of a soul light.
    restMin: 1,
    lightNear: 3,
    lightBonus: 2,
    // The startle display at someone in Survival or Adventure this close to one at rest (flashTicks), then off to a
    // wall fleeMin or more from them.
    flashRange: 1.5,
    flashTicks: 40,
    fleeMin: 3,
    soulComfortCap: 40, // without a soul light comfort can't rise above this
    // The young: a caterpillar crawls to a host plant within larvaRange and munches it (munchTicks), resting between
    // (larvaRest); burrowing in takes burrowTicks; a new moth pumps its wings out for emergeTicks. The measure keeps
    // where the first plantKeep host plants are.
    larvaRange: 8,
    larvaRest: [60, 200],
    munchTicks: [100, 240],
    burrowTicks: 60,
    emergeTicks: 120,
    plantKeep: 64,
    // The wild: wall spots looked for within wildRange of home (wildSamples tries); the soul lights round home found by
    // a scan r blocks out, `down` and `up` from it, perTick blocks a tick; a Nectar Ration held within baitRange draws
    // one over to hover baitGap from their hands.
    wildRange: 8,
    wildSamples: 24,
    // With no wall near home by day (a flat field): up to wildSearches flights searchRange blocks off to look further,
    // then down onto the ground to rest (0.1.90).
    wildSearches: 3,
    searchRange: [10, 16],
    wildScan: { r: 10, down: 4, up: 6, perTick: 300 },
    baitRange: 10,
    baitGap: 1.2,
  },
  // Quartz Beetles (0.1.89, animals/beetle.js, animals/beetleRules.js; research/nether_pair_plan.md): the rhinoceros
  // beetle's day (world time of day: 0 sunrise, 6000 noon, 12000 sunset, 18000 midnight; a dark cave turns it a
  // half-day round): it digs out at dusk and goes to the feeder, walks, eats and wrestles through the night, goes back
  // to its bed at dawn and lies buried in it by day.
  beetle: {
    phases: { dusk: [12000, 13500], night: [13500, 22500], dawn: [22500, 24000] },
    // Out walking: now and then (feederChance each interestTicks or so) it heads for the feeder. At dawn it gives up
    // the walk to its bed after seekTicks and stands still restTicks before it looks again.
    interestTicks: 400,
    feederChance: 0.3,
    seekTicks: 600,
    restTicks: 600,
    eatTicks: [100, 200],
    // Into the bed and out of it (ticks); buried, now and then (a chance each half second) it tunnels tunnelNear to
    // tunnelFar blocks through the bed in a straight line, tunnelPace blocks a tick.
    digTicks: 50,
    emergeTicks: 50,
    tunnelChance: 0.01,
    tunnelNear: 2,
    tunnelFar: 5,
    tunnelPace: 0.04,
    // The script's walking (blocks a tick): a step onto the bed or into place, the scurry off (backing off, walking
    // off), the chase; it rests coolTicks after anything it did before the engine walks it again.
    stepPace: 0.05,
    scurryPace: 0.08,
    chasePace: 0.065,
    chaseShort: 1.0, // the chase ends this far short of where the loser stopped
    backOff: 3, // blocks the loser goes off
    walkOff: 3, // blocks it walks off from someone it hissed at, off its bed
    coolTicks: 40,
    // The hiss: someone in Survival or Adventure within hissRange of one on its feet (not holding its food or a
    // carrier), at most once each hissAgain; hissTicks long. On its bed it then digs in and stays in hideTicks.
    hissRange: 2,
    hissAgain: 200,
    hissTicks: 40,
    hideTicks: 600,
    // A new beetle out of its pupa walks about newOutTicks before it goes to bed, whatever the time.
    newOutTicks: 600,
    // Two grown males within meetRange: a chance each half second they wrestle, once each wrestleCool for a pair.
    // faceGap apart, they face off (faceTicks), then (matched horns) shove (shoveTicks); the winner pries (pryTicks)
    // and the loser lies flipped (flipTicks), then rights himself (rightTicks).
    meetRange: 2.5,
    wrestleChance: 0.25,
    wrestleCool: 1200,
    faceGap: 0.9,
    faceTicks: [40, 80],
    shoveTicks: [40, 80],
    flipTicks: [60, 100],
    pryTicks: 20,
    rightTicks: 20,
    // The grubs, buried in the bed: a curl up at the surface now and then (peekChance, peekTicks), a tunnel of a block
    // or two (grubTunnelChance, grubTunnel blocks, grubPace blocks a tick); one out of the bed looks each grubLook
    // ticks for a bed cell within grubReach to crawl to.
    peekChance: 0.005,
    peekTicks: [40, 80],
    grubTunnelChance: 0.01,
    grubTunnel: 2,
    grubPace: 0.02,
    grubLook: 100,
    grubReach: 6,
    // Held up, these draw one over (the entities' tempt): its food, or a nether quartz.
    bait: ["zoocraft:mineral_pellets", "minecraft:quartz"],
    // Without Mineral Substrate enough in the floor (species.substrate) comfort can't rise above this.
    bedComfortCap: 50,
  },
  // End Hoppers (0.1.91, animals/hopper.js, animals/hopperRules.js; research/end_plan.md): the springhare's leaps with a
  // jerboa's escape. The End has no day or night, so it keeps to bouts: up and about activeTicks, then a nap of napTicks
  // where it is.
  hopper: {
    activeTicks: [800, 1800],
    napTicks: [400, 800],
    // Up and about, what it does next (weights): a run of leaps (to the pads, or across the floor), foraging, sitting up
    // to look round, listening with its head on the ground, hopping about where the engine takes it (walkTicks). Each act
    // lasts its ticks; walking to the feeder it gives up after interestTicks; after anything it did, coolTicks before
    // it chooses again.
    choices: { circuit: 0.35, forage: 0.25, sit: 0.15, listen: 0.1, walk: 0.15 },
    walkTicks: [100, 200],
    forageTicks: [60, 140],
    sitTicks: [20, 60],
    listenTicks: [60, 100],
    eatTicks: [60, 120],
    interestTicks: 300,
    coolTicks: 20,
    // A leap: it crouches crouchTicks, then flies an arc of baseTicks and ticksPerBlock more each block across (within
    // leapTicks), peaking arcPeak over the higher end and arcPeakPerBlock more each block; it lands (landTicks). Every
    // point of the arc has ground within voidLook blocks under it (never out over the void).
    crouchTicks: 10,
    baseTicks: 10,
    ticksPerBlock: 2.5,
    leapTicks: [15, 25],
    arcPeak: 0.8,
    arcPeakPerBlock: 0.1,
    landTicks: 8,
    voidLook: 8,
    // A leap's reach, from where it stands to where it lands: reachUp blocks up, reachAcross across, dropMax down (a
    // rock-wallaby lands from drops twice its leap).
    reachUp: 3,
    reachAcross: 5,
    dropMax: 6,
    // A run of leaps in a zoo: circuitLeaps of them from pad to pad, each time a chance floorChance it goes back down
    // instead. Across the floor (no pad to leap to): floorAcross blocks.
    circuitLeaps: [2, 5],
    floorChance: 0.3,
    floorAcross: [2, 4],
    // The Landing Pads: one counts with padClear blocks of air over it, within a leap of the floor or of another pad
    // that counts; one standing highMin or more over the floor is a high one. minPads or more, one for each grown
    // hopper over that, and a high one; without them comfort can't rise above padComfortCap.
    padClear: 3,
    highMin: 2,
    minPads: 3,
    padComfortCap: 50,
    // In the wild: up onto ground wildUp blocks higher, wildAcross blocks off, with wildClear blocks of air over it;
    // with nothing higher, down off a height or across flat ground flatAcross blocks.
    wildUp: [1, 3],
    wildAcross: [2, 5],
    flatAcross: [2, 4],
    wildClear: 2,
    // Getting away from someone in Survival or Adventure, not sneaking (nor holding its food or a carrier): a wild one
    // within fleeRange, one in a zoo within startleRange inside its exhibit. The zigzag: darts (zooDarts in a zoo)
    // darts of dartAcross blocks, each turned dartTurn degrees off the straight way from where they are then, left and
    // right by turns, dartGap ticks on the ground between; a dart is a low quick leap (dartPeak, dartBase and
    // dartPerBlock ticks, within dartTicks), so it draws away from someone walking after it (0.1.91 mock world: darts
    // of 9 to 14 ticks, 3 apart, let them walk up onto it). Boxed in, it doubles back past them. Once they're
    // watchFrom or more off (in a zoo, out of its startle) it sits up watchTicks watching them (nearer, it keeps
    // going, up to dartsMax darts), and goes again if they come comeOn blocks nearer, or within startleRange.
    fleeRange: 6,
    startleRange: 3,
    darts: [3, 5],
    zooDarts: [2, 3],
    dartAcross: [2.5, 4],
    dartTurn: [20, 60],
    dartGap: 1,
    dartPeak: 0.45,
    dartBase: 3,
    dartPerBlock: 1.25,
    dartTicks: [6, 9],
    watchFrom: 5,
    dartsMax: 12,
    comeOn: 1,
    watchTicks: [40, 80],
    // A held Chorus Browse: within sniffReach (the tempt stops 1.5 blocks off) it sits up and sniffs, sniffTicks at a
    // time.
    sniffReach: 2,
    sniffTicks: 30,
    // The game moving it by the push: told to move minWant or more and moving less than movedShare of it, slowTicks
    // ticks running, it's carried by teleport from then on.
    minWant: 0.04,
    movedShare: 0.25,
    slowTicks: 2,
    idleSoundChance: 0.02,
  },
  // Shimmer Snails (0.1.92, animals/snail.js, animals/snailRules.js; research/end_plan.md): the rock snails' crevices and
  // grazing, Quantula's glowing trail. The End has no day or night, so it keeps to bouts: out outTicks, then sealed in
  // its shell restTicks at its resting place.
  snail: {
    outTicks: [1800, 3000],
    restTicks: [800, 1600],
    // Out, what it does next (weights): crawl about (crawlAcross blocks), graze (the Mineral Substrate within grazeReach,
    // or the end stone in the wild, grazeTicks), feed (at the feeder, eatTicks), look about (lookTicks), follow another's
    // fresh trail (touchTicks touching tentacles when it catches up). After anything, coolTicks before it chooses again.
    choices: { crawl: 0.3, graze: 0.25, feed: 0.15, look: 0.15, follow: 0.25 },
    crawlAcross: [2, 5],
    grazeTicks: [120, 240],
    eatTicks: [120, 240],
    lookTicks: [60, 120],
    touchTicks: 40,
    coolTicks: 20,
    grazeReach: 10,
    // Crawling (blocks a tick): pace grown, youngPace a hatchling (0.2 and 0.12 blocks a second: the slowest thing in the
    // park), turning turn degrees a tick; up a step's face climbPace a tick, down off one dropPace a tick. Its ways:
    // walkSteps blocks at most (wildSteps in the wild), looking through zooNodes (wildNodes) cells.
    pace: 0.01,
    youngPace: 0.006,
    turn: 6,
    climbPace: 0.03,
    dropPace: 0.05,
    walkSteps: 40,
    zooNodes: 4000,
    wildSteps: 16,
    wildNodes: 600,
    // Resting: within restReach blocks across and restRise up or down (snailRules.js restOrder); a wall's foot within
    // gatherReach of where another rests first. The wild look reads scanChunk cells a half second. Turned back on its way
    // homeTries times, it rests where it is.
    restReach: 8,
    restRise: 2,
    gatherReach: 2,
    scanChunk: 300,
    homeTries: 3,
    // Pulling in: someone in Survival or Adventure, not sneaking (nor holding its food or a carrier), within
    // startleRange of a wild one (zooStartleRange inside its exhibit), coming on comeOn blocks or more since it last
    // looked (it looks at everyone within watchRange): in withdrawTicks, out again in emergeTicks. Each time again within
    // habitWindow ticks habitFactor of the time before (withdrawMin at least); after habitAfter times it stops pulling in
    // for them until they've left it alone habitWindow ticks.
    startleRange: 3,
    zooStartleRange: 2,
    watchRange: 6,
    comeOn: 0.5,
    withdrawTicks: [80, 160],
    withdrawMin: 20,
    emergeTicks: 30,
    habitFactor: 0.6,
    habitAfter: 4,
    habitWindow: 1200,
    // A held Mineral Pellet within baitRange: it crawls to a block reachFrom blocks from them and reaches up at it,
    // reachTicks at a time.
    baitRange: 6,
    reachFrom: [0.8, 1.8],
    reachTicks: 40,
    // The trail: a mark every markEvery blocks it crawls, kept trailTicks (the particle fades over as long); grazing or
    // eating a dim one (feedBright) under its head every feedMarkEvery ticks; a hatchling's youngBright. Another's marks
    // laid within trailFresh ticks and within followReach blocks are a trail to follow; within touchReach of it at the
    // end, they touch.
    markEvery: 0.2,
    trailTicks: 900,
    trailFresh: 600,
    followReach: 3,
    touchReach: 0.9,
    // Crawling, another grown one within giveWay blocks ahead: it waits for the way to clear, waitTicks at most, then
    // goes round where it was, avoidTicks.
    giveWay: 0.6,
    waitTicks: 60,
    avoidTicks: 400,
    feedMarkEvery: 40,
    feedBright: 0.5,
    youngBright: 0.7,
    // A hatchling keeps within youngNear[1] blocks of its parent.
    youngNear: [1, 3],
    crawlSoundChance: 0.02,
    // The crevice measure keeps where the first creviceKeep crevices are. Without a crevice each (species.crevices), or
    // Mineral Substrate enough (species.mineralBed), comfort can't rise above these.
    creviceKeep: 32,
    creviceComfortCap: 50,
    bedComfortCap: 50,
  },
  // Obsidian Crabs (0.1.93, animals/crab.js, animals/crabRules.js; research/end_plan.md): the coconut crab's burrow and
  // bouts, the true crabs' sideways walk, the rock crabs' scraping. The End has no day or night, so it keeps to bouts:
  // out outTicks, then dug in restTicks (digging in over digTicks, out over emergeTicks).
  crab: {
    outTicks: [2400, 3600],
    restTicks: [600, 1200],
    digTicks: 60,
    emergeTicks: 30,
    // Out, what it does next (weights): walk about side-on (walkAcross blocks), scrape a rock face within rockReach (or
    // the ground, scrapeTicks), feed (at the Mineral Feeder, eatTicks), sift (in ground it can dig, the Mineral
    // Substrate within siftReach in a zoo, siftTicks), look about (lookTicks). After anything, coolTicks before it
    // chooses again. Scraping or eating it stands scrapeGap blocks from its cell's middle toward the rock or the feeder.
    choices: { walk: 0.3, scrape: 0.3, feed: 0.15, sift: 0.1, look: 0.15 },
    walkAcross: [3, 6],
    scrapeTicks: [100, 200],
    eatTicks: [100, 200],
    siftTicks: [80, 140],
    lookTicks: [60, 100],
    coolTicks: 20,
    rockReach: 8,
    siftReach: 8,
    scrapeGap: 0.15,
    // Walking (blocks a tick): pace side-on (a block a second), forwardPace forward (the last forwardLast blocks up to a
    // rock, the feeder or a held pellet), scuttlePace bolting (3 a second), youngPace a crablet; turning turn degrees a
    // tick; up a step's face climbPace a tick, down off one dropPace a tick. Its ways: walkSteps blocks at most
    // (wildSteps in the wild), looking through zooNodes (wildNodes) cells.
    pace: 0.05,
    forwardPace: 0.03,
    scuttlePace: 0.15,
    youngPace: 0.03,
    forwardLast: 1,
    turn: 12,
    climbPace: 0.08,
    dropPace: 0.1,
    walkSteps: 40,
    zooNodes: 4000,
    wildSteps: 16,
    wildNodes: 600,
    // Resting: within restReach blocks across and restRise up or down (crabRules.js restOrder). The wild looks read
    // scanChunk cells a half second. Turned back on its way homeTries times, it rests where it is.
    restReach: 8,
    restRise: 2,
    scanChunk: 300,
    homeTries: 3,
    // Someone in Survival or Adventure, not sneaking (nor holding its food or a carrier), coming at it comeOn blocks or
    // more since it last looked (it looks at everyone within watchRange): within startleRange of a wild one
    // (zooStartleRange inside its exhibit) it rears rearTicks; within boltRange (zooBoltRange), or hitting it, it bolts
    // boltAcross blocks (in a zoo to its burrow) and digs in hideTicks.
    watchRange: 8,
    startleRange: 4,
    boltRange: 2,
    zooStartleRange: 3,
    zooBoltRange: 1.5,
    comeOn: 0.5,
    rearTicks: [30, 50],
    boltAcross: [4, 8],
    hideTicks: [200, 400],
    // Face-offs: two grown ones out within faceOffRange both rear faceOffTicks; the smaller sidles sidleAcross blocks off.
    // Not the same two again for faceOffCool ticks.
    faceOffRange: 1.5,
    faceOffTicks: 40,
    faceOffCool: 600,
    sidleAcross: [2, 4],
    // A held Mineral Pellet within baitRange (it smells them): it walks to a block reachFrom blocks from them and reaches
    // up at it, reachTicks at a time.
    baitRange: 10,
    reachFrom: [0.8, 1.6],
    reachTicks: 40,
    // Walking, another grown one within giveWay blocks ahead: it waits for the way to clear, waitTicks at most, then goes
    // round where it was, avoidTicks.
    giveWay: 0.8,
    waitTicks: 40,
    avoidTicks: 300,
    // A crablet keeps within youngNear[1] blocks of its mother.
    youngNear: [1, 3],
    stepSoundChance: 0.04,
    // The rock measure keeps where the first rockKeep rock faces are. Without rock enough (species.rockFaces), or Mineral
    // Substrate enough to dig into (species.burrows), comfort can't rise above these.
    rockKeep: 64,
    rockComfortCap: 50,
    burrowComfortCap: 50,
  },
  // Chorus Moths (0.1.94, animals/chorusMoth.js, animals/chorusMothRules.js; research/end_pair_plan.md): the elephant
  // hawk-moth's bouts (ticks), out boutFly working its way round the chorus flowers, then boutRest at rest on a wall,
  // folded into an arrowhead. In a dim house and in the wild at any hour; in a bright house only at dusk and through the
  // night (world time of day: 0 sunrise, 12000 sunset).
  chorusMoth: {
    phases: { dusk: [12000, 13500], night: [13500, 22500], dawn: [22500, 24000] },
    boutFly: [2400, 3600],
    boutRest: [800, 1600],
    // Before every flight from rest it shivers its wings warm (warmTicks; a real one shivers for minutes in the cool);
    // startled, startleWarm, then off; not startled again for startleGap after.
    warmTicks: [60, 100],
    startleWarm: 20,
    startleGap: 100,
    // Flights (blocks a tick): quick and short in a moth house (about 2.5 m/s), faster in the wild; a caterpillar's crawl.
    fly: { cruise: 0.12, slow: 0.025, accel: 0.02, brake: 0.025 },
    wildFly: { cruise: 0.18, slow: 0.025, accel: 0.025, brake: 0.03 },
    crawl: { cruise: 0.018, slow: 0.007, accel: 0.004, brake: 0.004 },
    maxNodes: 4000, // the most air blocks one search for a way looks through
    retryTicks: 200, // no way to where it wanted: it looks again after this
    // Out, by turns: a chorus flower (flowerChance; hoverTicks at it, never one of the last recentFlowers again while
    // there are others, one it found no way to left flowerSkip ticks), the feeder (sipChance once sipGap ticks have
    // passed since it last sipped; sipTicks at the dish), a flit to a block up to flitRange away; a hover between
    // (pauseTicks).
    flowerChance: 0.75,
    hoverTicks: [60, 160],
    recentFlowers: 3,
    flowerSkip: 600,
    sipGap: 1200,
    sipChance: 0.5,
    sipTicks: [80, 160],
    flitRange: 4,
    pauseTicks: [10, 40],
    // At rest up a wall: restMin or more over the floor, high first. Someone in Survival or Adventure, not sneaking,
    // this close to one at rest startles it off to a wall fleeMin or more from them.
    restMin: 1,
    startleRange: 1.5,
    fleeMin: 3,
    // Without chorus flowers enough (species.chorusFlowers), or low light (species.lowLight), comfort can't rise above
    // these. The measure keeps where the first flowerKeep flowers and plantKeep chorus plants on the floor are.
    flowerComfortCap: 50,
    dimComfortCap: 50,
    flowerKeep: 48,
    plantKeep: 64,
    // The young: a caterpillar crawls to chorus within larvaRange and munches it (munchTicks), resting between
    // (larvaRest); someone within rearRange makes it rear (rearTicks, not again for rearGap after); burrowing in takes
    // burrowTicks; a new moth pumps its wings out for emergeTicks.
    larvaRange: 8,
    larvaRest: [60, 200],
    munchTicks: [100, 240],
    rearRange: 1.5,
    rearTicks: 40,
    rearGap: 60,
    burrowTicks: 60,
    emergeTicks: 120,
    // The wild: wall spots looked for within wildRange of home (wildSamples tries; with none at all, wildSearches
    // flights searchRange blocks out, then the ground); the chorus flowers round home found by a scan r blocks out,
    // `down` and `up` from it (up the chorus trees), perTick blocks a tick, the first wildFlowerKeep kept, looked for
    // again every `every` ticks (chorus grows, and flowers get placed or broken); never a flight
    // with no ground within voidLook blocks under it (the void); a Nectar Ration held within baitRange draws one over to
    // hover baitGap from their hands.
    wildRange: 8,
    wildSamples: 24,
    wildSearches: 3,
    searchRange: [10, 16],
    wildScan: { r: 10, down: 6, up: 14, perTick: 300, every: 1200 },
    wildFlowerKeep: 24,
    voidLook: 24,
    baitRange: 10,
    baitGap: 1.2,
  },
  // Starback Tortoises (0.1.95, animals/starback.js, animals/starbackRules.js; research/end_pair_plan.md): the Indian star
  // tortoise's day as bouts (the End has no day or night): restTicks under its low roof, drawn halfway in, then out
  // outTicks, basking warm and browsing.
  starback: {
    restTicks: [1800, 3000],
    outTicks: [3600, 6000],
    // Warmth (0 to 1, the script's): met at `start`; basking on a Warm Pad up padRise a tick (full in about 45 seconds),
    // in the open openRise (a third as fast) to openMax at most; at rest down restFall a tick, out outFall (a little
    // faster: cooled about 2 minutes after a full bask), to floor at least. It basks till `basked` (in the open, openMax) and browses till it has cooled to
    // `cooled`. A bask lasts baskMaxTicks at most.
    warm: { start: [0.25, 0.45], floor: 0.2, padRise: 0.0011, openRise: 0.00037, openMax: 0.7, restFall: 0.00015, outFall: 0.00025, basked: 0.9, cooled: 0.35 },
    baskMaxTicks: 2400,
    baskReach: 6,
    // Browsing: browseTicks at a chorus (or at the feeder, eatTicks: once a bout, by feedChance; or grazing the ground,
    // eatTicks, grazeStep blocks on each time, where there's no chorus), pauseTicks between, never back to the last
    // recentPlants. In the wild it looks for chorus within wildReach blocks, scanChunk cells a half second. It stands
    // browseGap blocks from its cell's middle toward the chorus or the feeder (short of it: a female is 0.7 wide).
    browseTicks: [200, 400],
    eatTicks: [100, 200],
    grazeStep: [2, 4],
    pauseTicks: [40, 120],
    lookTicks: [60, 100],
    recentPlants: 2,
    feedChance: 0.35,
    wildReach: 8,
    scanChunk: 300,
    browseGap: 0.12,
    coolTicks: 20,
    // Walking (blocks a tick): pace a quarter block a second, youngPace a hatchling; turning turn degrees a tick; down off
    // a step dropPace a tick (climbPace is the snail's crawl's: it never climbs). Its ways: walkSteps blocks at most
    // (wildSteps in the wild), looking through zooNodes (wildNodes) cells.
    pace: 0.0125,
    youngPace: 0.0075,
    turn: 3,
    climbPace: 0.02,
    dropPace: 0.05,
    walkSteps: 40,
    zooNodes: 4000,
    wildSteps: 16,
    wildNodes: 600,
    // Resting: within restReach blocks across and restRise up or down (starbackRules.js restOrder). Turned back on its
    // way homeTries times, it rests where it is.
    restReach: 8,
    restRise: 2,
    homeTries: 3,
    // Someone in Survival or Adventure, not sneaking (nor holding its food or a carrier), coming on comeOn blocks or more
    // since it last looked (it looks at everyone within watchRange), within startleRange of a wild one
    // (zooStartleRange inside its exhibit): it pulls into its shell withdrawTicks (a hit, hitTicks), then the head comes
    // out over peekTicks and it looks about lookTicks.
    watchRange: 8,
    startleRange: 3,
    zooStartleRange: 1.5,
    comeOn: 0.5,
    withdrawTicks: [120, 240],
    hitTicks: [300, 500],
    peekTicks: 60,
    // A held Chorus Browse or chorus fruit within baitRange: it plods to a block reachFrom blocks from them and nibbles
    // at it, baitTicks at a time.
    baitRange: 8,
    reachFrom: [0.8, 1.6],
    baitTicks: 40,
    // Walking, another within giveWay blocks ahead: it waits for the way to clear, waitTicks at most, then goes round
    // where it was, avoidTicks.
    giveWay: 0.8,
    waitTicks: 60,
    avoidTicks: 300,
    stepSoundChance: 0.02,
    // Nesting: she digs nestTicks, pats it flat patTicks; with no Mineral Substrate free, she looks again after nestRetry.
    // The father comes to her within courtRange and grunts courtTicks.
    nestTicks: 400,
    patTicks: 120,
    nestRetry: 1200,
    courtTicks: 120,
    courtRange: 12,
    // The tortoise measure keeps where the first `keep` chorus, pads and retreat cells are. Without chorus enough
    // (species.endPlants), Warm Pads enough (species.warmPads) or a retreat big enough (species.retreat), comfort can't
    // rise above these.
    keep: 64,
    plantComfortCap: 50,
    padComfortCap: 50,
    retreatComfortCap: 50,
  },
  // Lush Okapis (0.1.137; animals/okapi.js, okapiRules.js; research/cave_plan.md). Ticks unless said.
  okapi: {
    day: [23500, 12500], // out from just before sunrise to sunset (world time); at night they lie down
    // What it heads for next (okapiRules.js pickInterest), and how long it keeps at it.
    weights: { browse: 5, feeder: 2, clay: 1.5, groom: 1.5, rub: 1, flehmen: 0.6, wander: 2, rest: 1 },
    interestTicks: [300, 600],
    coolTicks: 40, // between one thing and the next
    wanderTicks: [100, 240],
    browseTicks: [80, 160], // 4 to 8 seconds stripping a plant
    lickTicks: [60, 120],
    groomTicks: [40, 60],
    rubTicks: [50, 70],
    flehmenTicks: 40,
    alertTicks: [40, 70],
    startleTicks: 20, // a wild one looks a second before it walks off (0.1.153: the zoo's long look let a keeper reach it)
    restTicks: [1200, 2400], // a lie-down at night, renewed till morning
    dayRestTicks: [300, 600],
    getUpTicks: 24, // the client's get-up animation (1.2 s)
    alertRange: 6, // someone sprinting this close in a zoo startles one
    alertCool: 400,
    shyRange: 14, // a wild one walks off from someone this close (the entity's avoid_mob_type max_dist; 10 till 0.1.153)
    fleeRange: 18, // and goes on till they're this far off (the entity's max_flee)
    shyHoldTicks: 200, // held shy of them that long at most after they were last within shyRange (0.1.153)
    baitRange: 8, // a Leafy Ration held this close brings one over (the wild entity's tempt within_radius)
    flehmenRange: 6,
    hideDays: 1, // a calf lies hidden its first park day
    nurseEvery: [1800, 3000],
    nurseTicks: [100, 160],
    nurseReach: 2, // close enough to its mother to nurse
    nurseFar: 3.5, // near enough when its time to get to her is up (the engine may stop it short)
    nurseTimeout: 600,
    motherRange: 16, // a calf goes to its mother from this far (the entity's to_mother search_range)
    bait: ["zoocraft:leafy_ration"],
    ambientChance: 0.01, // a soft chuff, each half second
    lushComfortCap: 50,
    clayComfortCap: 60,
    hideKeep: 8, // hide spots the okapi measure keeps
    coverRise: 6, // cover over a hide spot is looked for up to this many blocks up
  },
  // Earth Molebears (0.1.138; animals/molebear.js, molebearRules.js; research/cave_plan.md). Ticks unless said.
  // 0.1.140: twice the size (1.8 blocks across, 3 long), its tunnels 2 blocks wide and 2 high.
  molebear: {
    day: [23000, 13000], // out from before sunrise to after sunset (world time); at night they curl up
    // What it heads for next (molebearRules.js pickInterest), and how long it keeps at it.
    weights: { dig: 4, feeder: 2, sniff: 2.5, stand: 1, wander: 2, rest: 1 },
    interestTicks: [300, 600],
    coolTicks: 40, // between one thing and the next
    wanderTicks: [100, 240],
    shuffleStep: 0.35, // blocks a step (each half second) as it shuffles to where it digs from
    digTicks: 60, // the breaststroke into a block of Burrow Soil (3 seconds)
    snapTicks: 10, // a grub snapped up as the block comes away: gone in a blink
    crawlSteps: 3, // half-second steps to crawl a block along its tunnel
    tunnelWide: 2, // a tunnel's width (blocks)
    tunnelHigh: 2, // and height: each block deeper it digs is a slice of 2 by 2 blocks of Burrow Soil
    tunnelMax: 3, // blocks deep a tunnel goes at most (its whole body inside at the end)
    digsPerDay: 3, // blocks deeper it digs a park day (slices: 12 blocks of soil)
    // Where its body stands in a slice: drawn back this far from the slice's middle, so its nose (2.1 blocks ahead of
    // where it stands) just reaches the soil it digs and its body (0.9 each way) never touches it.
    bodyBack: 1.5,
    tunnelRoom: 3, // blocks of open floor, 2 wide, in front of a face for it to dig from (its body and head)
    startReach: 2, // blocks round where the walk to the soil left it that it looks for that floor
    // With a body this big the engine's walk to the soil stops short or never sets off; after this long trying it creeps
    // over to a face the measure found, this far at most, this far a step (each half second).
    approachTicks: 100,
    approachRange: 12,
    approachStep: 0.5,
    denTicks: [200, 400], // curled up in the den at the tunnel's end
    feedTicks: 30,
    sniffTicks: [60, 100],
    standTicks: [40, 70],
    restTicks: [1200, 2400], // curled up at night, renewed till morning
    dayRestTicks: [300, 600],
    hideTicks: [200, 400], // a wild one dug in from someone close (and while they stay)
    getUpTicks: 24, // the client's rest_up (0.8 s), with time to spare
    climbTicks: 30, // the client's dig_up (1.2 s), with time to spare
    alertRange: 6, // someone sprinting this close in a zoo has one stand up to look
    alertCool: 100,
    hideRange: 5, // a wild one digs itself in from someone this close, not sneaking
    standRange: 10, // and stands up to sniff at them from this far
    baitRange: 8, // an Insect Ration held this close brings one over (the entity's tempt within_radius)
    bait: ["zoocraft:insect_ration"],
    ambientChance: 0.01, // a low huff, each half second
    soilComfortCap: 50,
  },
  // Skulkers (0.1.139; animals/skulker.js, skulkerRules.js, ancientCityRules.js; research/cave_plan.md). Ticks unless said.
  skulker: {
    day: [23000, 13000], // up from before sunrise to after sunset (world time); at night they rest
    // What it does next (skulkerRules.js pickInterest), and how long it keeps at it.
    weights: { feeder: 2, wander: 3, sit: 1, listen: 1.5 },
    interestTicks: [300, 600],
    coolTicks: 40, // between one thing and the next
    wanderTicks: [100, 240],
    hearRange: 8, // someone moving this close without sneaking is heard
    moveMin: 0.3, // blocks moved in half a second that make a sound
    listenTicks: 40, // stopped to listen, turned to the sound, before it walks over
    listenIdleTicks: [60, 100], // listening to nothing much now and then
    followRange: 16, // it walks over to someone no farther than this (the entity's follow_mob search_range)
    visitTicks: 300, // gives up on the walk over after this
    meetRange: 2.5, // close enough to sniff them
    stuckTicks: 40, // stopped short this long (a wall, the glass)...
    meetReach: 5, // ...and this close, it sniffs from there
    meetTicks: [60, 90],
    hearCool: 400, // after sniffing someone it pays no heed to sounds this long (half after giving up)
    feedTicks: 60,
    sitTicks: [200, 400],
    restTicks: [1200, 2400], // resting at night, renewed till morning
    getUpTicks: 24, // the client's sit_up (0.8 s), with time to spare
    digTicks: 52, // the client's dig_down (2.5 s): rising waits for it to finish
    emergeTicks: 54, // the client's emerge (2.5 s)
    baitRange: 8, // an Insect Ration held this close brings one over (the entity's tempt within_radius)
    bait: ["zoocraft:insect_ration"],
    ambientChance: 0.01, // a low rumble, each half second
    sculkComfortCap: 50,
    shriekComfortCap: 30,
    // The Ancient City find (animals/skulker.js tickAncientCities): each player looked at every `every` ticks, below
    // `depth` in the deep dark; `score` city blocks in the sample round them (cityScore: 324 blocks read, 76 to 95 in the
    // bench's city, 0 outside it); a city `spacing` blocks from every one found is a new one; its Skulker placed `hide`
    // blocks off.
    city: { every: 100, depth: -30, score: 24, spacing: 160, hide: [12, 24] },
  },
  // Griffins (0.1.151; animals/griffin.js, griffinRules.js; research/mythical_plan.md). Ticks unless said.
  griffin: {
    day: [23000, 12800], // up from before sunrise to just after sunset (world time); at night they land and sleep
    airTicks: [400, 900], // 20 to 45 seconds flying round between landings
    groundTicks: [300, 700], // 15 to 35 seconds on the ground before it takes off again
    // What it lands for (griffinRules.js pickGroundAct; guard half as likely again with gold, a third as likely without,
    // eat only with meat in a feeder, a chick never screeches).
    weights: { guard: 3, eat: 2, screech: 1, preen: 1.5, stand: 2 },
    guardTicks: [240, 480],
    standTicks: [80, 200],
    preenTicks: [120, 240],
    eatTicks: [100, 180],
    screechTicks: 48, // the client's screech (2.2 s), with time to spare
    sleepTicks: [1200, 2400], // a night's sleep, renewed till morning
    wakeTicks: [20, 200], // in the morning, up within 1 to 10 seconds
    takeoffTicks: 24, // hovering up before it flies off
    hoverHeight: 3, // blocks over its landing spot it comes in at, and rises to taking off
    glideChance: 0.3, // a flight to the next spot that is a glide rather than beating
    diveChance: 0.25, // a flight to the next spot that climbs to the top of the hall to dive from there
    chickScale: 0.4, // the client's chick (species.breeding.juvenileScale)
    shyRange: 12, // a wild one screeches and takes off from someone this close in Survival, not sneaking, without meat
    scareCool: 400, // before one scared up can be scared again
    baitRange: 16, // a Meat Ration held this close brings one down beside you
    bait: ["zoocraft:meat_ration"],
    wildHeight: [6, 14], // blocks over the ground (or a treetop) a wild one flies at
    wildRange: 24, // blocks from where it was met that a wild one keeps to
    hoardComfortCap: 50,
  },
  // Dragons (0.1.150; animals/dragon.js, dragonRules.js; research/mythical_plan.md). Ticks unless said.
  dragon: {
    day: [23000, 12800], // up from before sunrise to just after sunset (world time); at night they land and sleep
    airTicks: [500, 1100], // 25 to 55 seconds flying round between landings
    groundTicks: [300, 700], // 15 to 35 seconds on the ground before it takes off again
    // What it lands for (dragonRules.js pickGroundAct; bask half as likely again by a campfire, eat only with meat in a feeder).
    weights: { bask: 3, eat: 2, roar: 1, fire: 1.2, stand: 2 },
    baskTicks: [200, 400],
    standTicks: [80, 200],
    eatTicks: [100, 180],
    roarTicks: 56, // the client's roar (2.6 s), with time to spare
    fireTicks: 72, // the client's fire (3.4 s), with time to spare
    sleepTicks: [1200, 2400], // a night's sleep, renewed till morning
    wakeTicks: [20, 200], // in the morning, up within 1 to 10 seconds
    takeoffTicks: 30, // hovering up before it flies off
    hoverHeight: 4, // blocks over its landing spot it comes in at, and rises to taking off
    glideChance: 0.35, // a flight to the next spot that is a glide rather than beating
    hatchlingScale: 0.35, // the client's hatchling (species.breeding.juvenileScale): where its fire would come from
    shyRange: 14, // a wild one roars and takes off from someone this close in Survival, not sneaking, without meat
    scareCool: 400, // before one scared up can be scared again
    baitRange: 16, // a Meat Ration held this close brings one down beside you
    bait: ["zoocraft:meat_ration"],
    wildHeight: [6, 14], // blocks over the ground a wild one flies at
    wildRange: 24, // blocks from where it was met that a wild one keeps to
    warmthComfortCap: 50,
  },
  // Unicorns (0.1.149; animals/unicorn.js, unicornRules.js; research/mythical_plan.md). Ticks unless said.
  unicorn: {
    day: [23000, 12800], // out from before sunrise to just after sunset (world time); at night they lie down
    // What it heads for next (unicornRules.js pickInterest), and how long it keeps at it.
    weights: { flowers: 4, graze: 4, dip: 2, feeder: 2, rear: 0.8, wander: 3, rest: 1 },
    interestTicks: [300, 600],
    coolTicks: 40, // between one thing and the next
    wanderTicks: [100, 240],
    grazeTicks: [80, 160], // 4 to 8 seconds grazing (grass, the glowing flowers, at the feeder)
    dipTicks: [60, 100], // 3 to 5 seconds with its horn at the water
    dipReachTicks: 16, // the client lowers the horn over 0.8 s: the sparkles start then
    rearTicks: 44, // the client's rear (2 s), with time to spare
    alertTicks: [40, 70],
    restTicks: [1200, 2400], // a lie-down at night, renewed till morning
    wakeTicks: [20, 200], // in the morning, up within 1 to 10 seconds
    dayRestTicks: [300, 600],
    getUpTicks: 24, // the client's get-up animation (1.2 s)
    alertRange: 6, // someone sprinting this close in a zoo startles one
    alertCool: 400,
    shyRange: 10, // a wild one neighs and canters off from someone this close (the entity's avoid_mob_type max_dist)
    fleeRange: 16, // and goes on till they're this far off (the entity's max_flee); then it turns and rears at them
    shyHoldTicks: 200, // held shy of them that long at most after they were last within shyRange (0.1.153)
    lookRange: 24, // it rears at them only if they're no further off than this
    baitRange: 8, // a Grain Ration held this close brings one over (the wild entity's tempt within_radius)
    bait: ["zoocraft:grain_ration"],
    ambientChance: 0.01, // a soft snort or whinny, each half second
    flowerComfortCap: 50,
  },
  // Giant Yetis in a zoo (0.1.159): comfort can't rise above this without snow underfoot (species.snowFloor). The
  // fight's and the lairs' numbers are animals/bossRules.js YETI; the zoo yeti's day, ZOO_DAY there.
  yeti: {
    snowComfortCap: 50,
  },
  // Soul Sloths in a zoo (0.1.161): comfort can't rise above these without soul sand or soul soil underfoot
  // (species.soulFloor) or without a beam to hang from (species.beam). The fight's and the lairs' numbers are
  // animals/slothRules.js SLOTH; the zoo sloth's day, SLOTH_DAY there.
  sloth: {
    soulComfortCap: 50,
    beamComfortCap: 60,
  },
  // Hostile mobs in the zoo (0.1.163, module 11; animals/mobs.js, mobRules.js; research/mobhouse_plan.md).
  // The farmyard four (0.1.168, animals/farmRules.js).
  farm: {
    hayComfortCap: 55, // without their hay bedding under a roof comfort can't rise above this
    woolDays: 1, // park days a shorn sheep's wool takes to grow back (with its grass)
  },
  // Horses and donkeys (0.1.175, animals/paddockRules.js, paddock.js). Ticks are game ticks; chances are each second.
  paddock: {
    runComfortCap: 60, // without the straight run to gallop along comfort can't rise above this
    groomComfortCap: 65, // ungroomed (no brush in groomDays park days, no keeper on the round)
    groomDays: 2, // park days a grooming lasts
    grazeChance: 0.04, // one on grass at its own life starts grazing (about every 25 seconds)
    grazeTicks: [100, 240], // a graze lasts this long
    gallopChance: 0.008, // a grown one with its run starts a gallop round the paddock (about every 2 minutes; a donkey half: species.run.gallop)
    gallopTicks: [100, 200], // a gallop lasts this long
  },
  // Goats (0.1.180, animals/goatRules.js, goat.js). Ticks are game ticks; chances are each half second.
  goat: {
    // A leap's reach, from where it stands to where it lands: leapUp blocks up, leapAcross across, leapDown down. The
    // goats' walk in the exhibit measure leaps leapUp too, so walls, fences and gates need leapUp + 1 blocks of height.
    leapUp: 3,
    leapAcross: 4,
    leapDown: 6,
    // A rock ledge: the top of a rock block with a drop of ledgeDrop or more beside it; perGoat for each goat, minLedges at
    // least, one lookout or more blocks over the lowest floor. Without them comfort can't rise above ledgeComfortCap. The
    // measure keeps the spotKeep highest.
    ledgeDrop: 2,
    lookout: 4,
    perGoat: 2,
    minLedges: 4,
    spotKeep: 64,
    ledgeComfortCap: 60,
    // On its own life on the ground, a grown one leaps onto a ledge (leapChance: about every 15 seconds); on a ledge it
    // stands looking out (perchTicks), then leaps on to another (onChance) or back down (offChance). Of the ledges it can
    // reach it picks the highest highChance of the time.
    leapChance: 0.035,
    onChance: 0.15,
    offChance: 0.15,
    highChance: 0.6,
    perchTicks: [100, 300],
    // Two grown ones on the ground, buttMin to buttRange blocks apart, butt heads buttChance of the time (a pair close
    // together: about every 50 seconds): they bow buttTicks, then clash, knocked back buttPush.
    buttChance: 0.01,
    buttMin: 1,
    buttRange: 2.5,
    buttTicks: 36,
    buttPush: 0.35,
    // The leap (the End Hopper's arc): a pause facing the way (crouchTicks), then an arc of baseTicks and ticksPerBlock
    // more each block across (within leapTicks), peaking arcPeak over the higher end and arcPeakPerBlock more each block.
    // Every point of it has ground within voidLook blocks under it.
    crouchTicks: 6,
    baseTicks: 8,
    ticksPerBlock: 2,
    leapTicks: [10, 20],
    arcPeak: 0.6,
    arcPeakPerBlock: 0.1,
    voidLook: 8,
    // The game moving it by the push: told to move minWant or more and moving less than movedShare of it, slowTicks
    // ticks running, it's carried by teleport from then on.
    minWant: 0.04,
    movedShare: 0.25,
    slowTicks: 2,
  },
  // Camels (0.1.181, animals/camelRules.js, camel.js). Ticks are game ticks; chances are each second.
  camel: {
    // Sand or red sand under sandShare of the usable floor; shade (leaves or a roof) over shadePerCamel floor blocks for
    // each. Without either, comfort can't rise above its cap.
    sandShare: 0.5,
    sandComfortCap: 60,
    shadePerCamel: 6,
    shadeComfortCap: 60,
    // Midday (the game's time of day): a camel in the sun goes into the shade (seekTicks to get there, else it tries again
    // retryTicks on) and kneels there till midday ends. Shaded: something other than air 2 to coverLook blocks over its feet.
    midday: [4000, 9000],
    coverLook: 10, // the measure's reach: the desert's 3 of headroom and the cover's 8 over it, less the feet
    seekTicks: 600,
    retryTicks: 1200,
    // Out of the midday, standing on sand: a dust bath now and then (bathChance a second: about every 3 minutes), kneeling
    // bathTicks with sand thrown up round it every second.
    bathChance: 0.005,
    bathTicks: [100, 160],
    // Its own kneel now and then, at the game camel's rate (its sitting goal: probability 0.001 a tick, so 0.02 a second;
    // 2 to 5 looks round of 80 to 100 ticks each). On the test server the game's goal never fired for the zoo copy.
    sitChance: 0.02,
    sitTicks: [160, 500],
    // The walk into the shade: blocks a tick (the game camel's stroll is about 2 blocks a second), and a walk that goes less
    // than stuckBlocks in stuckTicks has got stuck.
    walkPace: 0.1,
    stuckTicks: 40,
    stuckBlocks: 0.3,
  },
  // Sea turtles (0.1.183, animals/turtleRules.js, turtle.js). Ticks are game ticks.
  turtle: {
    // Night by the game's clock: a female carrying her eggs crawls up the beach to her nest spot (seekTicks to get there; a
    // walk that sticks tries again retryTicks on, and the night they're due she lays where she has got to), digs digTicks,
    // lays, and is walked back to the water (homeTicks at most).
    night: [13000, 23000],
    seekTicks: 900,
    digTicks: 200,
    homeTicks: 600,
    retryTicks: 1200,
    // The walk: blocks a tick on the sand (the game's turtle crawls at about 1 block a second on land), and a walk that goes
    // less than stuckBlocks in stuckTicks has got stuck.
    walkPace: 0.06,
    swimRise: 0.08, // in the water she's carried (a push hardly moves her there): up or down this much a tick at most
    climbRise: 0.3, // and up out of the water at the beach's edge this much a tick (inferred: a slow rise could lose to her weight out of it)
    stuckTicks: 60,
    stuckBlocks: 0.3,
    // A nest in full sun hatches warmShare of its young female, a shaded one that share male (SWOT: warmer nests hatch more
    // females; Cape York 2024: shaded nests 1.8 C cooler).
    warmShare: 0.8,
    // Water each turtle needs (USFWS 2019, scaled to the game's shell): the journal's line.
    waterEach: 27,
    // Basking by day (green turtles haul out onto beaches to bask): each grown turtle in the water and not nesting crawls up
    // onto the sand with baskChance a second (to a spot within baskReach blocks, 2 or less from the water; ashoreTicks to
    // get there), lies there baskTicks (between the two), is walked back to the water, and rests baskRest before the next.
    baskChance: 0.01,
    baskReach: 10,
    ashoreTicks: 600,
    baskTicks: [400, 1000],
    baskRest: 1200,
  },
  // Frogs (0.1.184, animals/frogRules.js).
  frog: {
    frogsPerPad: 2, // a lily pad or big dripleaf on the water for every this many grown frogs
    minPads: 1,
    padComfortCap: 60, // comfort can't rise above this without enough pads (and the tadpoles have nothing to graze)
    spawnKeep: 48, // open water spots kept from a measure to lay frogspawn on
    leapRise: 0.2, // the journal's leap: up off the ground and rising faster than this (blocks a tick)
    leapUp: 4, // how many blocks up a frog leaps onto the top of something (the test server: walls 4 high let them out, 5 held)
    leapReach: 8, // and how far off sideways (the game's jump_to_block search_width 8, read as the vertical search_height 4 is: the
    // test server's frogs reached 4 up, so 8 each way; inferred, the test server's leaps across were too rare to measure)
    leapDown: 8, // and how far down it jumps (the game's frog takes little fall damage): off a wall top it's out
  },
  // Axolotls (0.1.185, animals/axolotlRules.js).
  axolotl: {
    plantsPerAnimal: 2, // water blocks with seagrass or kelp growing in them for each grown axolotl (a young one half)
    plantComfortCap: 60, // comfort can't rise above this without enough plants (cover from the light, and their enrichment)
    gravelComfortCap: 60, // nor with gravel under any of the water (they swallow it: impaction)
    gravelKeep: 8, // gravel spots kept from a measure, to say where
    floorDepth: 24, // how far down a column of water the floor is looked for (the sand count's depth)
    bottomMove: 0.02, // the journal's walk along the bottom: on the floor under water, moving faster than this (blocks a tick)
  },
  // Dolphins (0.1.186, animals/dolphinRules.js): a stretch `stretch` by `stretch` columns at least `diveDepth` deep (the
  // EAAM's 3.5 m, the US rules' 7.32 m across), at least `openShare` of the water open to the air, comfort capped at
  // `depthComfortCap` without either; the columns read `floorDepth` down at most. (Their leaps take them half a block out
  // of the water at most, the test server: any wall stops them.) The journal: a leap rises faster than `leapRise`; swimming alongside, within `alongside`
  // blocks of a swimming player, faster than `alongsideSpeed`.
  dolphin: { stretch: 8, diveDepth: 4, openShare: 0.5, depthComfortCap: 60, floorDepth: 24, leapRise: 0.05, alongside: 4, alongsideSpeed: 0.1,
    // The scripted leap (animals/dolphin.js): now and then (leapEvery ticks, the first firstLeap after it's seen), when it's
    // within leapFrom of the surface, an arc from leapStart under the water's top to leapPeak over it (the game's own,
    // measured on the test server: about half a block), leapLength blocks on in leapTicks ticks; tried again every retry
    // ticks while it's due; zoo dolphins within range of a player.
    leapEvery: [2400, 7200], firstLeap: [400, 2400], retry: 20, leapFrom: 1.6, leapStart: 0.6, leapPeak: 0.45, leapLength: 3, leapTicks: 14, range: 48 },
  // Bees (0.1.187, animals/beeRules.js): the game's bee flowers in the garden, flowersPer for each bee and flowersMin at
  // least (a game choice: the sources give acres a colony, not flowers); with enough they're all the bees' food (the
  // share), short of them a Nectar Feeder makes up the rest and comfort can't rise above flowerComfortCap. A Beehive or
  // Bee Nest for each perHive bees (the game's hive holds 3), its front opening into the garden; without enough comfort
  // can't rise above hiveComfortCap. hiveKeep: the hives kept (for the clipboard and the test server).
  bee: { flowersPer: 2, flowersMin: 6, share: 1, flowerComfortCap: 60, perHive: 3, hiveComfortCap: 60, hiveKeep: 8, flowerKeep: 32 },
  // Parrots (0.1.188, animals/parrot.js and parrotRules.js). Dancing: while a jukebox beside the aviary's air plays, each
  // parrot within danceRadius blocks of it dances (the game's 3: the Minecraft Wiki), checked every second; the dance is
  // music enrichment for musicDays park days after. jukeboxKeep: the jukeboxes kept. Imitating: a parrot with a monster
  // within imitateRange blocks (the game's 20) makes its sound one time in nearChance each imitateEvery ticks; with none,
  // one time in farChance a monster's that isn't there (not on Peaceful). How often is a game choice (the wiki says
  // "occasionally"). The Field Journal hears one for heardMs after. range: zoo parrots within this of a player.
  parrot: { danceRadius: 3, musicDays: 1, jukeboxKeep: 4, imitateRange: 20, imitateEvery: 100, nearChance: 6, farChance: 60, heardMs: 6000, range: 48 },
  // Bats (0.1.194, animals/bat.js and batRules.js). A hanging one flies off when someone who isn't sneaking comes within
  // wakeRange (the Java game's 4: its source; Bedrock's isn't written down) for startleTicks; in a dark house they fly for
  // flyTicks and hang for hangTicks in turns; one that settles flies to a free roost within reach, glideSpeed blocks a
  // tick. A hanging one turns about once in turnEvery ticks, turnChance of the time. roostKeep: the roosts kept from the
  // measure. Without roosts for each (species.batRoost) or the flight (species.flight) comfort can't rise above the caps.
  bat: { wakeRange: 4, startleTicks: [200, 400], flyTicks: [600, 1800], hangTicks: [1200, 3600], reach: 4, glideSpeed: 0.25, turnEvery: 200, turnChance: 0.3, range: 48, roostKeep: 256, roostComfortCap: 55, flightComfortCap: 55 },
  // Allays (0.1.194, animals/allay.js and allayRules.js). They dance within danceRadius of a jukebox that's playing (the
  // Java game's jukebox reach, 10; Bedrock's isn't written down); after splitting in two both rest dupTicks (the game's
  // 6000: 5 minutes). noteKeep: the note blocks kept from the measure.
  allay: { danceRadius: 10, dupTicks: 6000, noteKeep: 4 },
  // Golems (0.1.195, animals/golemRules.js and copperGolem.js). A snow golem's yard in a biome warmer than it can stand
  // caps comfort at warmComfortCap; range: how far from a player the zoo's copper golems' records follow their copper.
  golem: { warmComfortCap: 55, range: 48 },
  // Happy ghasts (0.1.196, animals/ghastRules.js): without glass over enough of their pen's roof (species.skyRoof), comfort
  // can't rise above skyComfortCap.
  ghast: { skyComfortCap: 55 },
  // Sulfur cubes (0.1.197, animals/sulfurCubeRules.js): without sulfur or cinnabar under enough of the floor
  // (species.sulfurFloor), comfort can't rise above floorComfortCap.
  sulfurCube: { floorComfortCap: 55 },
  // Ocelots and cats (0.1.189, animals/catRules.js and cats.js). Without the logs or seats they rest on (species.restSpots)
  // comfort can't rise above restComfortCap; restKeep: the spots kept. trustOdds: the game's trusting chance, one time in
  // this many (its probability 0.33, entities/zoo_ocelot.json and zoo_cat.json), for the lines that tell it. seatReach: a
  // cat that sits down within this many blocks across of a seat's middle is moved onto it (its goal stops it at the
  // edge). bedSitOdds: a cat awake by a free bed hops up onto it one time in this many each 2 seconds (the goal never
  // takes one to a bed); range: the zoo cats within this of a player looked at.
  cat: { restComfortCap: 55, restKeep: 16, trustOdds: 3, seatReach: 1.5, bedSitOdds: 6, range: 48 },
  // Armadillos (0.1.190, animals/armadilloRules.js). Without the sand underfoot (species.sandFloor) comfort can't rise above
  // sandComfortCap; in a cold biome (the biome at the floor carries one of coldTags: the game's "cold" and "frozen") without
  // a fuelled Thermal Regulator, above coldComfortCap (they can't keep themselves warm; no recovery holding, that's the
  // Nether animals' rule).
  armadillo: { sandComfortCap: 60, coldComfortCap: 40, coldTags: ["cold", "frozen"] },
  // Sniffers (0.1.192, animals/snifferRules.js). Without the ground to dig in under their share of the floor
  // (species.digBed) comfort can't rise above digComfortCap.
  sniffer: { digComfortCap: 55 },
  // Wolves and foxes (0.1.169, animals/woodlandRules.js).
  woodland: {
    soilMin: 2, // blocks of Burrow Soil in the floor or beside it a fox digs in (dig enrichment)
  },
  mobs: {
    floorComfortCap: 55, // without the floor they like (species.mobFloor) comfort can't rise above this
    calmAt: 0.25, // the Passivity Serum works on a zombie or skeleton at this share of its health or less
    dazeTicks: 60, // a calmed mob stands dazed this long (slowness)
    sayChance: 0.03, // each zoo or calmed mob groans or rattles with this chance a second
    penReach: 3, // a pen's floor this many blocks or less from a Mob House's hall is beside it (a wall or two between)
  },
  // Glowhorn Stags (0.1.152; animals/glowhorn.js, glowhornRules.js; research/mythical_plan.md). Ticks unless said.
  glowhorn: {
    day: [23000, 12800], // out from before sunrise to just after sunset (world time); at night they lie down
    twilight: [[11000, 12800], [23000, 1000]], // dusk and dawn (world time), when they show their glow most
    // What it heads for next (glowhornRules.js pickInterest), and how long it keeps at it; at twilight the glow's weight
    // is twilightGlow times.
    weights: { graze: 4, feeder: 2, rub: 2, bellow: 0.8, glow: 0.6, wander: 3, rest: 1 },
    twilightGlow: 8,
    interestTicks: [300, 600],
    coolTicks: 40, // between one thing and the next
    wanderTicks: [100, 240],
    grazeTicks: [80, 160], // 4 to 8 seconds grazing (grass, at the feeder)
    rubTicks: [80, 140], // 4 to 7 seconds rubbing its antlers on the bark
    rubReachTicks: 12, // the client lowers the antlers to the bark over 0.6 s: the knocks start then
    rubStep: 1.2, // blocks: how far it steps (to a cell's middle) to rub from there
    // Lining up for a rub (glowhornRules.js lineUp) once the engine's walk has left it against the bark (still: moved
    // under `stall` blocks in half a second): up to `range` blocks on or back, `side` to a side, at a walk (blocks a
    // tick; the client's legs keep time with these).
    lineUp: { range: 2.6, side: 0.75, stepPace: 0.09, backPace: 0.06, stall: 0.15 },
    bellowTicks: 56, // the client's bellow (2.6 s), with time to spare
    bellowSound: "mob.camel.ambient",
    bellowPitch: 0.45,
    puffTicks: 10, // the breath puffs out half a second in, as the mouth opens wide
    mouth: { ahead: 1.8, up: 2.35 }, // blocks: where its mouth is in the bellow (a grown one; a fawn half that)
    glowTicks: [100, 160], // 5 to 8 seconds showing its glow
    glowRiseTicks: 20, // the client lifts the head over a second: the motes and the chime start then
    antlers: { ahead: 0.7, up: 3.0, spread: 1.6 }, // blocks: the middle of its antlers in the glow, and how wide
    motes: 3, // motes each half second while it glows
    alertTicks: [40, 70],
    startleTicks: 20, // a wild one stares a second before it bounds off
    restTicks: [1200, 2400], // a lie-down at night, renewed till morning
    wakeTicks: [20, 200], // in the morning, up within 1 to 10 seconds
    dayRestTicks: [300, 600],
    getUpTicks: 24, // the client's get-up animation (1.2 s)
    alertRange: 6, // someone sprinting this close in a zoo startles one
    alertCool: 400,
    shyRange: 14, // a wild one bounds off from someone this close (the entity's avoid_mob_type max_dist; it runs till 18 off)
    baitRange: 8, // a Leafy Ration held this close brings one over (the wild entity's tempt within_radius)
    bait: ["zoocraft:leafy_ration"],
    ambientChance: 0.01, // a soft snort (a fawn's bleat), each half second
    trunkComfortCap: 50,
  },
  enrichment: {
    perCategoryPerDay: 12, // enrichment restored per park day by each kind of enrichment
    fromEquipment: { basket: "forage", toy: "swim", ball: "manipulate", bone: "dig", skull: "manipulate", frame: "climb", puzzle: "manipulate", scent: "scent", soil: "dig", grove: "forage" }, // what each piece of equipment offers (a puzzle feeder only while it holds food the species eats; climbing trees count as climb too)
    // Nether toys (Austin, 0.1.46) count only for the species that list them in species.toys: a
    // Blaze Bone for Ember Foxes, a Wither Skull Ball for Basalt Tortoises.
    // Burrow Soil (0.1.169, "soil": enough of it in the floor or beside it) is dig enrichment for those that list it (foxes).
    // A bamboo grove (0.1.170, "grove": enough stalks growing in the floor or beside it) is forage for those that list it (pandas).
    speciesToys: ["bone", "skull", "soil", "grove"],
  },
  filter: {
    unfilteredWaterDirt: 1.0, // without a working filter, dirt grows by this times the water share
  },
  recovery: {
    perDay: 60, // needs restored per park day at a Recovery Station
    holdAfterCriticalSeconds: 1200, // a park day of critical care sends an animal to recovery holding
  },
  keeperGate: {
    closeAfterTicks: 60, // gates swing shut by themselves after 3 seconds
  },
  // Ticket Booth pricing (spec sections 12 and 13). The fair price rises with the park's stars.
  admission: {
    min: 0,
    max: 40,
    fairBase: 10,
    fairPerStar: 2, // a 5-star park can charge 20
    valueLossPerCoin: 8, // value satisfaction lost per coin over the fair price
    demandPerCoinOver: 0.03,
    demandPerCoinUnder: 0.02,
    demandBonusMax: 1.2,
    demandFloor: 0.4,
    complaintBelow: 60, // a satisfaction factor under this is a complaint
  },
  ticketBooth: {
    pairRange: 8, // blocks from the Park Entrance Gate
  },
  viewing: {
    range: 24, // blocks from a Viewing Point to the animals it can show
    besideRange: 3, // a point this close to an exhibit's box belongs to that exhibit
    memorySeconds: 300, // animals out of sight this long (park seconds) and the point stops counting
    seenBase: 40, // viewing score of a seen exhibit: seenBase + seenWelfare * welfare
    seenWelfare: 0.6,
    unseenWelfare: 0.4, // glimpses over the fence
    maxAnimalsChecked: 8,
    favourite: 1.25, // a guest favourite's exhibit (species.favourite: manatees, 0.1.129): its view counts this much more
  },
  // Mixed-species exhibits (0.1.61, exhibits/mixing.js): species of one community share an exhibit;
  // it is measured with the biggest resident's profile for everyone, and needs this much more room.
  mixing: {
    spaceFactor: 1.25, // "a quarter more room" (the clipboard and the Field Journal say so)
  },
  // Sharks (0.1.125; animals/shark.js, animals/sharkRules.js): a loose shark warned by a swimmer in its tank circles them
  // circleRadius blocks out and circleDepth under, circleStep radians a step (every 10 ticks), rushes at pace.rush blocks
  // a tick (6 a second, trench_facts.md: a great white sprints at 6.7 m/s), bites within reach (the predators' danger
  // block lands it) and backs off backOff blocks. A thrown Fish Ration: it swims to it at pace.bait; blocked baitTries
  // steps in a row (the ration on the bank), it gives up on that one.
  shark: { circleRadius: 4, circleDepth: 0.6, circleStep: 0.5, backOff: 8, reach: 0.9, baitTries: 3, pace: { circle: 0.16, rush: 0.3, back: 0.18, bait: 0.2 } },
  // Giant Stingrays (0.1.127, animals/ray.js): every settleEvery ticks one goes down to the sand (a glide of pace blocks a
  // tick, given up after settleTimeout ticks), lies buried buryFor ticks, and bursts out early when someone comes within
  // burstRange blocks; with no sand to go to it looks again after retry ticks. In a tank it picks among the `near` closest
  // measured sand spots; in the wild it looks under itself and searchTries columns up to `search` blocks round it, down to
  // `depth` blocks. Without sand enough under the water its comfort can't rise above sandComfortCap.
  ray: { settleEvery: [800, 1800], buryFor: [300, 600], retry: 400, settleTimeout: 400, burstRange: 2.5, pace: 0.05, reach: 0.5, near: 8, search: 6, searchTries: 12, depth: 24, sandComfortCap: 50 },
  // Jellyfish (0.1.127, animals/jelly.js): one flashes when someone is within bumpRange blocks of it.
  jelly: { bumpRange: 2.5 },
  // Catfish (0.1.129, animals/catfish.js): every forageEvery ticks one goes down to the floor under it (no more than depth
  // blocks down; given up after downTimeout ticks, looking again after retry), gliding pace.down blocks a tick, and creeps
  // along it pace.creep blocks a tick for forageFor ticks, its heading wandering up to `swing` radians a tick (a slow meander,
  // never a twitch), and at a wall, a drop or the water's edge turning round on the spot turnRate radians a tick; belly: how
  // far over the floor it lies; reach: how close a glide gets (all the way, so it never jumps the last bit).
  catfish: { forageEvery: [600, 1400], forageFor: [160, 320], retry: 300, downTimeout: 200, depth: 12, belly: 0.05, reach: 0.05, swing: 0.04, turnRate: 0.15, pace: { down: 0.06, creep: 0.03 } },
  // Manatees (0.1.129, animals/manatee.js): a breath every breathEvery ticks (3 to 5 minutes; the first after firstBreath),
  // held breathFor ticks with the feet breathDepth under the surface (a calf's that times its size), rising pace.rise
  // blocks a tick through no more than `up` blocks of water (given up after riseTimeout); a graze every grazeEvery ticks
  // (and soon after a breath, afterBreath) for grazeFor ticks at one of the `near` closest measured seagrass spots (in the
  // wild the seagrass under it or searchTries columns up to `search` blocks round it, down to `depth`), going down at
  // pace.down (given up after downTimeout). Held ones are put back when they drift more than `drift`. Without seagrass
  // enough in the water comfort can't rise above seagrassComfortCap. Its glides go all the way (reach), so it never jumps the
  // last bit.
  manatee: { breathEvery: [3600, 6000], firstBreath: [600, 2400], breathFor: [40, 80], breathDepth: 0.6, up: 12, riseTimeout: 400, grazeEvery: [600, 1400], afterBreath: [100, 300], grazeFor: [200, 400], near: 8, search: 6, searchTries: 12, depth: 16, downTimeout: 400, retry: 300, reach: 0.05, drift: 0.2, pace: { rise: 0.08, down: 0.06 }, seagrassComfortCap: 55 },
  // Since 0.1.133 the abyss is made with the world by the BP's features/trench_* (generated by gen133/features133.py,
  // its numbers there: abyss -40 give or take 8 over 90 and 2 over 12, the cliff from 46 in four ledges, canyons to
  // -56, spires in 12-block cells capped at y 28) and the digging job below no longer runs; these numbers are the
  // 0.1.132 design it follows. The Places text and the spawns still use `biome`.
  // The Deep Trench (0.1.130; dug into an abyss since 0.1.132: world/trench.js, trenchRules.js and abyssRules.js). Each
  // column in the biome is dug down to `abyss` (give or take abyssVary over abyssScale, and `rough` over roughScale):
  // some 100 blocks of water. Where the biome ends the floor drops at a cliff: a column `edge` blocks from the nearest
  // 4 by 4 cell outside the biome (that edge bent by up to rimJag over rimJagScale) is dug toward the abyss from rimTop
  // (above the sea floor), all the way by `rim` blocks in (at most 16: the chunks round are all that's looked at), part
  // of the drop in `ledges` steps wandering over ledgeScale, the cliff's face rough by up to `crag` blocks over cragScale.
  // Canyons cut deeper: lines joining points on a grid every `cell` blocks (each joined
  // east and south by chance), bent up to `warp` blocks by noise changing over warpScale and wiggling `wiggle` over
  // wiggleScale; a canyon is halfWidth (give or take widthVary) blocks either side of its line, flat over the middle
  // `flat` at `bottom` (give or take bottomVary), its walls rising to `top`, cut off where the abyss floor is lower.
  // Columns whose floor is above maxFloor are never dug; kelp and sea grass go up to plantsTop. The biome is read at
  // biomeY, the floor found from rayFrom down. Chunks within `radius` of a player are dug (looked for every 20 ticks,
  // main.js), no more than maxQueued waiting; the chunks looked at are forgotten past seenMax (the record keeps the dug
  // ones), the biome cells past biomeCacheMax.
  trench: {
    biome: "zoocraft:deep_trench",
    // (0.1.313's script-made dark caves are gone in 0.1.328: Austin, "get rid of the side cave thing"; the trench's light is cut instead)
    abyss: -40, abyssVary: 8, abyssScale: 90, rough: 2, roughScale: 12,
    rim: 16, rimTop: 44, rimJag: 4, rimJagScale: 10, ledges: 4, ledgeScale: 18, crag: 4, cragScale: 5,
    cell: 100, eastChance: 0.4, southChance: 0.3, warp: 16, warpScale: 80, wiggle: 5, wiggleScale: 24,
    halfWidth: 14, widthVary: 4, widthScale: 60, flat: 0.3, bottom: -56, bottomVary: 2, bottomScale: 30, top: -36,
    maxFloor: 50, plantsTop: 58, biomeY: 50, rayFrom: 60, radius: 3, maxQueued: 12, seenMax: 20000, biomeCacheMax: 40000,
    // Rock spires (abyssRules.spireAt): a cluster of min to max spires in a cell of `cell` blocks by chance, its middle
    // at least `margin` in from the cell's sides and its spires within `spread` of it; each `radius` wide and `height`
    // tall (tallChance of them `tall`, a quarter wider), never above `cap`, rising only from a floor at or under
    // maxFloor; `shape` how they taper, `jag` how ragged; paleChance of them calcite (else dark rock), an amethyst fleck
    // in `fleck` of their columns (pale ones paleFleck), a sea lantern in `lantern` of their outer columns.
    spire: { cell: 64, chance: 0.6, margin: 18, spread: 10, min: 3, max: 8, radius: [2, 5], height: [24, 56], tallChance: 0.15, tall: [70, 88], cap: 48, maxFloor: 0, shape: 0.55, jag: 3, paleChance: 0.2, fleck: 0.06, paleFleck: 0.22, lantern: 0.03 },
    // Coral reefs (abyssRules.reefIn): one in a cell of `cell` blocks by chance, at least `margin` in from its sides,
    // `radius` wide and `height` tall; one at least canopyMin wide is a canopy by canopyChance (a trunk `trunk` wide
    // under a cap drooping `droop` at its edge), else a mound; a coral fan on topChance of its columns.
    reef: { cell: 22, chance: 0.5, margin: 6, radius: [2.5, 5.5], height: [2, 6], canopyMin: 3.5, canopyChance: 0.5, trunk: 1.3, droop: 2, topChance: 0.5 },
    // The rest of the floor (abyssRules lifeOps): on a floor at or under `deep`, a sea lantern set in it (`lantern` of
    // the columns), sea pickles (`pickles`; picklesHigh higher up) or glow lichen (`lichen`); kelp where noise over
    // kelpScale is above kelpEdge (kelpChance of the columns there, kelpDeep in the deep, `kelp` blocks tall, never above
    // kelpTop); sea grass on `grass` of the rest (grassDeep in the deep; tallGrass of it tall); an amethyst vein in `vein`
    // of the walls the digging bares at least veinMin tall.
    life: { deep: 0, lantern: 0.006, pickles: 0.035, picklesHigh: 0.01, lichen: 0.05, kelpScale: 34, kelpEdge: 0.25, kelpChance: 0.4, kelpDeep: 0.015, kelp: [5, 22], kelpTop: 56, grass: 0.3, grassDeep: 0.15, tallGrass: 0.35, vein: 0.05, veinMin: 4 },
  },
  // Aquariums (0.1.119, module 6; animals/schoolRules.js, transport/carriers.js packSchool): a Water Transport Tank used
  // on a wild fish takes it and its kind within catchRange blocks (up to the species' school.max); an Aquarium Feeder
  // holds feederCapacity units of Fish Flakes (a school of 16 eats 2 a park day, so a full one lasts 48). A school's
  // shown fish are respawned when they go missing, checked every refillEvery ticks.
  aquarium: {
    catchRange: 6,
    feederCapacity: 96,
    refillEvery: 100,
    varietyBonus: 0.25, // a tank's viewing score, up by this a species beyond the first (0.1.121)...
    varietyMax: 1, // ...to at most double
  },
  // Nocturnal animals (0.1.62, 0.1.63; animals/nightRules.js): a nocturnal house is a fully enclosed
  // building, with no daylight reaching the floor and nothing brighter than maxLight inside (the
  // Nocturnal Lamps give 7; torches and glowstone give 14 to 15); there its animals are up by day and
  // sleep at night, instead of the other way round.
  nocturnal: {
    maxLight: 7, // the brightest light level allowed on the floor of a nocturnal house
    startleRange: 2.5, // blocks: someone this close who isn't sneaking makes an awake hedgehog curl up
    startleTicks: 80, // how long it stays curled (4 seconds)
  },
  // Insect Hatchery (0.1.62, equipment/hatchery.js): grows Insect Rations on its own, a batch every
  // minute or two (the block's own tick), up to this many batches; use it to take them out.
  hatchery: {
    batches: 3,
    rationsPerBatch: 2,
  },
  guests: {
    max: 6, // visible guests at once, the rest are numbers
    perAdmissions: 4, // one visible guest per this many expected admissions a day
    spawnRange: 48, // only near players
    minSpawnDistance: 8, // not right in front of someone
    lifetimeSeconds: [200, 400], // real seconds a visible guest stays before heading for the gate
    arrivalSeconds: 6, // real seconds between two arrivals at most
    atGateShare: 0.8, // share of new guests who arrive through the entrance gate
    watchRange: 3, // blocks from a working Viewing Point's standing spot where a guest stops to watch
    watchSeconds: [10, 20], // real seconds a guest watches the animals from a Viewing Point
    leaveSeconds: 60, // real seconds a leaving guest has to reach the gate before vanishing out of sight
    greetSeconds: 40, // real seconds after arriving that a guest may still greet you (0.1.97)
    // Nether and End visitors (0.1.98, visitors/visitorMix.js): their shares follow the species on show.
    themedCap: 0.6, // the Nether and End visitors together at most this share, so everyday guests always come
    themedPull: 2, // a themed visitor counts an exhibit with an animal from its dimension this many times when it picks where to walk
    // Journeys (0.1.60): guests walk the path network to far Viewing Points, stands and benches.
    walkSpeed: 0.11, // blocks per tick along a route (a little under a player's walk)
    tripAfterSeconds: [6, 20], // real seconds of strolling before a guest sets off somewhere else
    tripRange: 1200, // blocks: how far a journey may go (as the route runs; 0.1.64: across a 500-block park and back)
    routeReach: 2, // a spot counts as on the network when a reached path is this close sideways
    // Far travel (0.1.64): a guest out of every player's range walks on as a ghost and gets an entity
    // again when a player comes near; the route search is spread over ticks.
    maxGhosts: 12, // guests walking on out of sight at once
    searchPerTick: 200, // path blocks a route search looks at in one job slice (0.1.96: was 500, about 15 ms in the game's script engine; the searches queue in one job, core/jobs.js)
  },
  // Guest services (spec sections 12 and 13): paths, Snack Stands, Benches, Litter Bins, Donation Boxes.
  paths: {
    maxNodes: 50000, // path blocks one walk may cover (0.1.64: enough to pave a 500-block park)
    perYield: 60, // path blocks walked in one job slice (0.1.96: was 120, about 1500 block reads; the game runs more slices when a tick has time)
    startRange: 3, // path blocks this close to the Park Entrance Gate start the walk
    reach: 2, // a feature counts when a reached path is this close sideways
    recheckSeconds: 30, // real seconds between walks when nothing changed (0.1.64: the map fills in as players roam)
    frontierRange: 40, // blocks: a player this near the first unchecked edge sets off another walk at once
    tutorialBlocks: 5, // path blocks from the entrance that finish the tutorial step
  },
  snacks: {
    capacity: 64, // snacks a stand holds
    defaultPrice: 4,
    min: 1,
    max: 15,
    fair: 4, // guests' idea of a fair snack price
    shareAtFair: 0.35, // share of guests who buy one at the fair price
    sharePerCoinOver: 0.03,
    sharePerCoinUnder: 0.03,
    shareMax: 0.5,
    wholesaleBundle: 8, // snacks bought from the supply line at once
    wholesaleCost: 2, // coins per snack bought in
    guestsPerStand: 30, // expected daily guests one stand serves
    refundItem: "minecraft:bread", // a broken stand hands back bread for its stock
    refundPerItem: 2,
  },
  // Vanilla food a keeper can stock a Snack Stand with: snacks per item.
  snackFoods: {
    "minecraft:bread": 2,
    "minecraft:cookie": 1,
    "minecraft:apple": 1,
    "minecraft:melon_slice": 1,
    "minecraft:baked_potato": 2,
    "minecraft:pumpkin_pie": 3,
    "minecraft:cake": 6,
    "minecraft:sweet_berries": 1,
  },
  seating: {
    guestsPerBench: 8, // expected daily guests per bench
    minBenches: 2,
    // Coverage (0.1.99): a path block with a working Bench within coverRange blocks sideways and coverRise up or down
    // is covered (25: half of Inclusive Mobility's 50 m most between seats); the seating part counts spreadBase of
    // itself with every bench in one corner, all of it with the paths covered.
    coverRange: 25,
    coverRise: 4,
    spreadBase: 0.7,
  },
  litter: {
    perGuest: 0.5,
    perSnack: 1,
    binCapacity: 32,
    scorePerUnit: 2, // tidiness lost per unit of litter on the paths
    max: 60, // litter on the paths stops piling up here
    rakeSweeps: 25, // litter one Cleaning Rake sweep picks up off a path
    rakeCooldown: 10, // park seconds between sweeps per player
    // Coverage (0.1.99): a path block with a working Litter Bin within coverRange blocks sideways and coverRise up or
    // down is covered (12: Keep America Beautiful's litterers were on average 9 m from a bin); binnedBase of the
    // litter reaches the bins with bins only by the gate, all of it with the paths covered; the rest lands on the paths.
    coverRange: 12,
    coverRise: 4,
    binnedBase: 0.5,
    minBins: 1, // bins a park needs at least (more for a day's litter: serviceRules.js binsNeeded)
  },
  // Restrooms and Water Fountains (0.1.100, research/guests_facts.md): two more parts of the services score, by how many
  // there are against one for every `guestsPer` expected daily guests (`min` at least). None at all counts `none` (guests
  // make do, so parks built before 0.1.100 don't drop to nothing), all that's needed 100. Fountains serve a guest in
  // seconds, so codes ask for far fewer of them than toilets (the IPC's outdoor venues: a drinking fountain per 1,000
  // people, a toilet per 40 to 75).
  restrooms: { guestsPer: 30, min: 1, none: 50 },
  drinks: { guestsPer: 100, min: 1, none: 50 },
  // Path Lamps and Planters (0.1.100): a path block with a working one within coverRange blocks sideways and coverRise up
  // or down is covered. A lamp's lantern (light 15) leaves every path block it covers at light 1 or more, so no monsters
  // spawn there (Bedrock since 1.18: block light 0 only), and lamps 16 blocks apart light a whole path.
  lamps: { coverRange: 8, coverRise: 2 },
  planters: { coverRange: 8, coverRise: 2 },
  // A well-furnished park (0.1.99): an amenity covering `cover` of the paths, with enough of them for the guests,
  // brings `guests` more guests a day; all together at most `cap` (0.1.100: lamps lighting 80% of the paths, planters
  // near half of them).
  amenities: {
    cap: 0.1,
    bins: { cover: 0.9, guests: 0.025 },
    benches: { cover: 0.9, guests: 0.025 },
    lamps: { cover: 0.8, guests: 0.025 },
    planters: { cover: 0.5, guests: 0.025 },
  },
  donations: {
    perGuest: 1.5, // coins per guest at full coverage and perfect welfare
    range: 16, // a box counts within this many blocks of a working Viewing Point
    boxesForFull: 2,
  },
  services: {
    weights: { food: 0.3, seating: 0.2, litter: 0.2, restrooms: 0.15, drinks: 0.15 }, // 0.1.100 (was food 0.4, seating 0.3, litter 0.3)
  },
  // Gift Shop (spec section 12: shops): a building the players make, like the Staff Room, that a
  // guest path reaches. Guests buy souvenirs on the way out; more after a memorable visit.
  giftShop: {
    capacity: 64, // souvenirs a shop holds
    defaultPrice: 8,
    min: 1,
    max: 30,
    fair: 8, // guests' idea of a fair souvenir price
    shareAtFair: 0.25, // share of guests who buy one at the fair price after a perfect visit
    sharePerCoinOver: 0.02,
    sharePerCoinUnder: 0.015,
    shareMax: 0.4,
    welfareFloor: 0.4, // even unhappy animals sell a few souvenirs
    varietyBase: 0.5, // one kind of animal on view: 75% of the sales; two or more: all of them
    varietyPerSpecies: 0.25,
    wholesaleBundle: 8, // souvenirs bought from the supply line at once
    wholesaleCost: 4, // coins per souvenir bought in
    refundItem: "minecraft:paper", // a broken shop hands back paper for its stock
    refundPerItem: 1,
    roomMinSize: 3, // the shop building needs this n x n x n of open space inside
    roomMaxCells: 1500,
    roomRecheckSeconds: 120,
    roomCellsPerYield: 50, // the re-measure after an edit and the regular one run as a job, this many blocks of the walk a slice (0.1.96)
  },
  // The Mob House (0.1.163, module 11; visitors/mobHouse.js): a hall the players build, the Mob House block inside, mob
  // pens beside it. Guests pay its entry price to go in, a share of them at each visitor step once a mob pen is on view
  // from a Viewing Point in the hall; a second pen draws a few more.
  mobHouse: {
    defaultPrice: 8,
    min: 1,
    max: 30,
    fair: 8, // guests' idea of a fair entry price
    shareAtFair: 0.4, // share of guests who go in at the fair price
    sharePerCoinOver: 0.03,
    sharePerCoinUnder: 0.02,
    shareMax: 0.6,
    varietyBase: 0.6, // one pen on view: 80% of them; two or more: all
    varietyPerPen: 0.2,
    roomMinSize: 3, // the hall needs this n x n x n of open space inside
    roomMaxCells: 3000,
    roomRecheckSeconds: 120,
    roomCellsPerYield: 50,
  },
  // Guided tours (0.1.65, spec section 13: tours are park revenue): a Tour Desk on the guest side that
  // a path reaches, Tour Guides hired there, tickets sold as a share of the visitors (a fair price,
  // fewer buyers per coin over it, more buyers the more stops the walk makes), and a walk along the
  // path network to every exhibit with a working Viewing Point and back.
  tours: {
    defaultPrice: 6,
    min: 1,
    max: 25,
    fair: 6, // guests' idea of a fair ticket price
    shareAtFair: 0.2, // share of guests who buy a ticket at the fair price when the walk shows the whole park
    sharePerCoinOver: 0.02,
    sharePerCoinUnder: 0.015,
    shareMax: 0.35,
    stopsBase: 0.4, // a walk with one stop sells 55% of that, four stops or more all of it
    stopsPer: 0.15,
    groupSize: 8, // ticket holders one guide takes round at once
    toursPerGuide: 6, // tours one guide leads in a park day (so a guide sells 48 seats a day)
    guideWage: 30, // coins per guide per park day
    guidesPerDesk: 2, // guides each Tour Desk employs
    maxGuides: 6,
    maxStops: 6, // exhibits one walk visits at most (nearest first)
    maxLength: 1200, // route blocks a walk may be, there and back
    walkSpeed: 0.1, // blocks per tick the guide walks (a little under a guest)
    talkSeconds: 8, // real seconds the guide talks at each stop
    talkRange: 12, // blocks: players this close hear the guide
    restSeconds: 20, // real seconds a guide rests at the desk between groups
    followers: 3, // ticket holders shown walking behind the guide (the rest are numbers)
    followGap: 24, // ticks each follower trails the one before
    spawnRange: 48, // the guide and group are shown while a player is this close
    replanSeconds: 60, // real seconds between plans of a desk's walk when nothing changed
    deskRecheckSeconds: 30, // real seconds between re-checks of a desk's path and standing spot
  },
  // Void Rays (0.1.66, Austin's ideas 5 and 7): giant adults, taming and riding the wild ones, more
  // of them near End Cities. The client scale and collision boxes live in the entity files; these
  // are the script's numbers.
  rays: {
    mount: {
      speed: 0.3, // blocks per tick a ridden tamed ray flies at full forward input
      strafe: 0.18, // blocks per tick sideways
      rise: 0.16, // blocks per tick straight up while the jump button is held
      climb: 0.22, // how much of the rider's look pitch becomes climb or dive when flying forward
      turn: 12, // degrees per tick the ray turns toward where the rider looks
      range: 48, // blocks: tamed rays this close to a player are steered (a ridden one always is)
      callRange: 24, // blocks: a player holding Chorus Browse this close calls a tamed ray over
      dropHeight: 4, // blocks over the ground: a rider getting off higher than this floats down
      floatTicks: 200, // slow falling given to a rider who gets off high up
      tameChance: 0.3, // chance each Chorus Browse tames a wild ray (the entity's tameable probability)
    },
    cities: {
      everySeconds: 30, // real seconds between checks per player in the End
      shulkerRange: 48, // blocks: a shulker this close means an End City is about
      rayRange: 64, // blocks: wild rays this close count toward the cap
      maxNear: 6, // wild rays near a city at most
      perCity: 8, // rays one city gets in a session at most (a city is a 64-block square)
      over: [6, 12], // blocks over a shulker a new ray appears
      group: [1, 2], // rays per spawn
    },
  },
  // The Void Ray Expedition (0.1.66, Austin's idea 7): an Expedition Platform sells rides over the
  // park's exhibits on the zoo's own Void Rays, assigned to the ride at the platform.
  ride: {
    defaultPrice: 10,
    min: 1,
    max: 40,
    fair: 10, // guests' idea of a fair ride price
    shareAtFair: 0.15, // share of guests who buy a ride at the fair price
    sharePerCoinOver: 0.012,
    sharePerCoinUnder: 0.01,
    shareMax: 0.25,
    seats: 4, // guests one ray carries (the entity's seats)
    ridesPerDay: 6, // rides one ray makes in a park day at most
    maxRays: 3, // rays one platform may have assigned
    restSeconds: 30, // real seconds a ray rests on its platform between rides
    boardSeconds: 6, // real seconds the ray waits on the platform while its riders climb on
    hoverSeconds: 5, // real seconds it hovers over each exhibit
    clearance: 8, // blocks over the highest exhibit on the loop it cruises
    minCruise: 12, // blocks over the platform at least
    skyClear: 16, // blocks of open sky the platform needs above it
    loopSpeed: 0.2, // blocks per tick on the loop (a little faster than a free ray)
    climbSpeed: 0.12, // blocks per tick straight up or down over the platform
    reach: 1.5, // blocks: close enough to a waypoint to take the next
    maxStops: 6, // exhibits one loop flies over at most (nearest first)
    maxLeg: 160, // blocks: an exhibit farther than this from the platform is left out
    spawnRange: 64, // blocks: the ray and its riders are shown while a player is this close
    welfareMin: 60, // a ray below this welfare (the "healthy" band) stays in its exhibit
  },
  // Things players can stock a Gift Shop with: souvenirs per item (plush toys, postcards, prints).
  giftItems: {
    "minecraft:white_wool": 2,
    "minecraft:light_gray_wool": 2,
    "minecraft:gray_wool": 2,
    "minecraft:black_wool": 2,
    "minecraft:brown_wool": 2,
    "minecraft:red_wool": 2,
    "minecraft:orange_wool": 2,
    "minecraft:yellow_wool": 2,
    "minecraft:lime_wool": 2,
    "minecraft:green_wool": 2,
    "minecraft:cyan_wool": 2,
    "minecraft:light_blue_wool": 2,
    "minecraft:blue_wool": 2,
    "minecraft:purple_wool": 2,
    "minecraft:magenta_wool": 2,
    "minecraft:pink_wool": 2,
    "minecraft:paper": 1,
    "minecraft:painting": 3,
  },
  shop: {
    // Park menu vendor, in Zoo Coins. `sell` is what the shop pays back per item (rations only).
    "zoocraft:leafy_ration": { price: 2, bundle: 8, sell: 1 },
    "zoocraft:fish_ration": { price: 3, bundle: 8, sell: 1 },
    "zoocraft:small_carrier": { price: 30, bundle: 1 },
    "zoocraft:livestock_crate": { price: 60, bundle: 1 },
    "zoocraft:reinforced_crate": { price: 120, bundle: 1 },
    "minecraft:packed_ice": { price: 4, bundle: 8 }, // for Cooling Units
    "zoocraft:mineral_pellets": { price: 3, bundle: 8, sell: 1 },
    "zoocraft:ember_ration": { price: 4, bundle: 8, sell: 1 },
    "zoocraft:molten_plankton": { price: 4, bundle: 8, sell: 1 },
    "minecraft:warped_fungus": { price: 3, bundle: 8 }, // for Striders; it grows on warped nylium, so the shop doesn't buy it back
    "zoocraft:thermal_carrier": { price: 180, bundle: 1 },
    "minecraft:charcoal": { price: 2, bundle: 8 }, // for Thermal Regulators
    "zoocraft:chorus_browse": { price: 4, bundle: 8, sell: 1 },
    "zoocraft:insect_ration": { price: 4, bundle: 8, sell: 1 }, // for hedgehogs; an Insect Hatchery grows them for free
    "zoocraft:fruit_ration": { price: 3, bundle: 8, sell: 1 }, // for raccoons
    "zoocraft:flamingo_pellets": { price: 3, bundle: 8, sell: 1 }, // for flamingos
    "zoocraft:grain_ration": { price: 3, bundle: 8, sell: 1 }, // for zebras
    "zoocraft:meat_ration": { price: 4, bundle: 8, sell: 1 }, // for lions, tigers and crocodiles
    "zoocraft:fungal_ration": { price: 3, bundle: 8, sell: 1 }, // for Crimson Grazers
    "zoocraft:nectar_ration": { price: 3, bundle: 8, sell: 1 }, // for Soul Moths and Chorus Moths
    "zoocraft:stabilized_carrier": { price: 240, bundle: 1 },
  },
  // The Zoo Bank (0.1.102, research/bank_plan.md): Zoo Coins for blocks. The prices are in data/bankPrices.js.
  bank: {
    pageSize: 40, // blocks to a page of a group or a search
    recentKeep: 6, // blocks remembered in each player's "bought lately"
  },
  // Keepers (spec section 14). Wages follow the spec's example day (section 13).
  staff: {
    keeperWage: 40, // coins per keeper per park day
    maxKeepers: 6,
    keepersPerRoom: 2, // keepers each Staff Room can house
    exhibitsPerKeeper: 4,
    roomCapacity: 256, // ration units one Staff Room holds
    buyBundle: 16, // rations bought straight into a Staff Room at once (shop price)
    visibleRange: 48, // with a player this close to a job, the keeper walks there and does it in view
    reach: 3, // blocks from the job where a keeper can work
    travelSeconds: 30, // active seconds to get to a job before giving up on it for now
    workSeconds: 4, // refilling a feeder, basket or trough
    cleanSeconds: 10, // raking an exhibit
    awaySeconds: 20, // a job done out of sight takes this long
    lingerSeconds: 10, // a keeper seen working stays this long after the last job before leaving
    retrySeconds: 60, // a job a keeper gave up on waits this long
    feedBelowDays: 1, // keepers refill feeders holding less than this many days of food
    cleanBelow: 60, // and clean exhibits below this cleanliness
    binEmptyAt: 0.75, // and empty Litter Bins this full (0.1.99, park-wide: any keeper, after the exhibits' urgent jobs)
    binApproach: 6, // blocks along the path from a bin where a keeper seen emptying it comes in
    roomMinSize: 3, // a Staff Room is a building with at least this many blocks each way of open space inside
    roomMaxCells: 2400, // open space bigger than this is the outside, not a room (0.1.361: was 1500; a 24 x 12 workroom up to 8 high fits)
    roomRecheckSeconds: 120, // rooms are measured again this often (catches explosions and other edits)
    roomCellsPerYield: 50, // the re-measure after an edit and the regular one run as a job, this many blocks of the walk a slice (0.1.96)
  },
  // 0.1.361: the named zookeepers (Austin's spec; staff/zookeeperRules.js). His: the friendship steps and efficiency,
  // the workroom's size by how many are employed. Ours, his to change: when the Trash Collector sweeps and the Supply
  // Stocker restocks. Wages: zookeepers.wage a week (0.1.363).
  zookeepers: {
    at: [0, 60, 80, 100], // friendship steps
    efficiency: [0.75, 0.8, 0.9, 1], // and how well they work from each
    thanksAt: [60, 80, 100], // a thank-you speech the first time friendship reaches each
    rooms: [[3, 3], [6, 6], [12, 12], [24, 12]], // the workroom's least floor, inside, for 1, 2, 3 and 4 zookeepers (either way round)
    sweepAt: 10, // litter on the paths before the Trash Collector sweeps
    restockBelow: 0.5, // a Snack Stand or Gift Shop under this much of what it holds is restocked
    // 0.1.362: they walk the guest paths to each task. reach: how far from a path a bin, stand or feeder may be;
    // roomSeconds at the workroom to check in each morning, workSeconds at a task before it is done; a task not
    // reached in giveUpSeconds is left for later; pace: how much faster than a stroll they walk to a task; idleChance of a line of their own after a task, heard sayRange off.
    // 0.1.363 (Austin: "They get paid 200 zoo coins a minecraft week"): each zookeeper's wage, owed after every
    // wageDays park days of employment (a park day is a Minecraft day).
    wage: 200,
    wageDays: 7,
    walk: { pace: 1.6, reach: 6, roomSeconds: 4, workSeconds: 4, giveUpSeconds: 600, idleChance: 0.35, sayRange: 12 },
  },
  rating: {
    weights: { welfare: 0.4, satisfaction: 0.25, variety: 0.2, operations: 0.15 },
    criticalCapStars: 2,
  },
  park: {
    // The fenced park area (0.1.101, park/fence.js): Aluminum Fence closed round the Park Deed's spot is the park, and
    // a park has no ground until its fence closes (Austin, 2026-10-25: "Required"). 0.1.106 (Austin, 2026-10-26: "The
    // zoo should just be where aluminum fences enclose. That way we are not scanning 500 blocks if its just 100 x
    // 100"): the 500-block circle older parks kept and the 500-block reach on the fence are gone; the fence's own box
    // is all that's ever worked over.
    fenceSettleTicks: 60, // the area is worked out 3 seconds after the last fence change
    fenceCellsPerSlice: 4000, // fill cells a job slice
    // 0.1.114 (several parks a world): a new park's Park Deed spot has to be this far (blocks, each way) from every
    // other park's spot, so two fences can't both be "the fence round the spot".
    spotGap: 16,
  },
  tutorial: {
    reward: 100, // Zoo Coins, once, when the last step is done
    maxKitClaims: 3, // replacement starter kits per park, one per park day
    kit: [
      { item: "zoocraft:exhibit_controller", amount: 1 },
      { item: "zoocraft:habitat_marker", amount: 1 },
      { item: "zoocraft:basic_feeder", amount: 1 },
      { item: "zoocraft:small_carrier", amount: 1 },
      { item: "zoocraft:leafy_ration", amount: 4 },
    ],
  },
  // Research effects that aren't one of the numbers above (research/research.js reads them; the
  // project texts in data/research.js say the same in words).
  research: {
    parkGuidebook: { guests: 0.1 }, // more guests a day
    endGuidebook: { guests: 0.1 }, // more guests a day while an End animal is on show
    anchorTuning: { capacity: 48, unitsPerDay: 1 }, // Containment Anchors after Anchor Tuning
    reintroduction: { cooldownDays: 2 }, // the wild takes the next animal of a species sooner
  },
  // The End expedition (quests/expeditionSteps.js): the campaign chain after the tutorial.
  expedition: {
    reward: 300, // Zoo Coins, once, when the last step is done
  },
  // Conservation releases (spec sections 9 and 15; M6): who may go back to the wild and what it earns.
  conservation: {
    welfareMin: 70, // an animal copes in the wild at this welfare or more
    minDays: 3, // park days settled in the park before it may go
    cooldownDays: 4, // the wild takes one animal of a species this often (Reintroduction Science: 2)
    minDistance: 600, // blocks from the Park Deed's spot, for a park with no fence closed yet (it has no edge to measure from)
    beyondFence: 100, // a fenced park (0.1.101): at least this many blocks beyond its fence
    reward: 80, // Zoo Coins per release (bounded: one release per species per cooldown)
    guestsPerRelease: 0.02, // reputation: 2% more guests a day per release...
    guestsCap: 0.1, // ...up to 10%
    questReward: 250, // Zoo Coins, once, when the conservation chain is done
  },
  // Exhibit measurements (exhibits.js serviceValidations, every 2 seconds; 0.1.96).
  validation: {
    startsPerRun: 2, // measurements started each run (edits first): a park re-checked all at once lagged
    sweepRuns: 60, // each occupied exhibit is re-checked once every this many runs (2 minutes)
  },
  // The benchmark park (0.1.96, bench/): a full park to time the script loops with. Its park record carries these,
  // and only there do they lift the usual caps (guests.max and staff.maxKeepers).
  benchmark: {
    guests: 40, // visible guests at once
    keepers: 10, // the Staff Rooms house this many
    arrivalSeconds: 2, // real seconds between two arrivals at most (the guest loop runs every 2 seconds)
    arrivals: 3, // guests who arrive at once (40 in about half a minute once the Viewing Points have been checked)
    runSeconds: 60, // how long /zoocraft:benchmark run measures unless told
    startCleanliness: 50, // each exhibit starts under staff.cleanBelow, so the keepers have work to show
  },
  // NPC residents (0.1.182, module 6c: research/npc_plan.md): homes players build, the path from each to a zoo, and the
  // residents' day by the time of day (research/npc_facts.md: 0 to 23999, sunrise 23000, sunset 12000).
  residents: {
    roomMinSize: 3, // a home needs this n x n x n of open space inside (the Staff Room's rule)
    roomMaxCells: 3000,
    roomCellsPerYield: 50,
    partsPerYield: 200, // blocks round the room read in one job slice, for its bed and door
    doorReach: 2, // path blocks this close to the step out of the front door start its path
    homePathMax: 4000, // path blocks a home's path may run (outside every fence) to reach a gate
    pathPerYield: 200,
    routePerYield: 200,
    homeCheckSeconds: 60, // each home is checked again this often (and at once when a block changes in or by it)
    offers: 3, // residents a mailbox offers at a time
    bedTime: 13000, // in bed from nightfall
    wakeTime: 23000, // up at sunrise
    leaveFrom: 1000, // each resident sets off for the zoo at their own time in here
    leaveTo: 3000,
    returnTime: 11500, // and heads home before sunset
    walkSpeed: 0.11, // blocks per tick (the guests' pace)
    stopSeconds: [15, 35], // real seconds at each Viewing Point, bench or stand
    spawnRange: 48, // a body only this near a player (the guests' range)
    // 0.1.217: likes, dislikes and moods (research/npc_plan.md section 9; Austin's rules may change any of them).
    moodBase: 3, // hearts each visit starts at: a heart up for each like they come across, one down for each dislike
    moodMax: 5,
    amenityCover: 0.5, // Path Lamps or Planters near this share of the paths count as seen on the way in
    litterFrom: 20, // litter on the paths from here on counts (tidiness under 60: where the guests complain)
    cleanTo: 5, // and this or less is clean paths
    crowdFrom: 60, // guests a day the park draws, from here on crowds
    quietTo: 10, // and this or fewer, a quiet day
    likePull: 3, // a stop showing something they like is picked this many times as often
    dislikePull: 0.34, // and one showing something they dislike a third as often
    tips: { 4: 5, 5: 10 }, // coins into the Donation Boxes heading home, by hearts (once a day, with a working box)
    generousTip: 2, // a generous resident tips this many times as much
    ratingPerHeart: 1, // park score points for each heart over moodBase among the park's residents
    ratingMax: 5, // at most (10 points are half a star)
    dayChance: 0.3, // talked to after a visit: how often they talk about their day
    chattyDayChance: 0.6, // a chatty one
    earlyFrom: 200, // an early riser sets off in here, before the others
    earlyTo: 1000,
    // 0.1.222 (stage B, research/npc_spec_plan.md section 6; our defaults, Austin's to change).
    // The night workers' day (shift "night"): asleep from mid-morning, at the zoo from dusk until midnight.
    night: { bedTime: 1000, wakeTime: 10000, leaveFrom: 12000, leaveTo: 13500, returnTime: 18000 },
    visitWords: { "every day": 1, "most days": 0.8, "some days": 0.6 }, // the chance of a visit each day
    // 0.1.329: Damien's rounds (residents/protectorRules.js; Austin: "patrols all homes to keep everyone safe"). Each round
    // walks past every other home's front door, nearest next, then home; restSeconds at home between rounds. The round's
    // way is kept keepSeconds and walked again while the homes stay the same (fewer path searches).
    patrol: { restSeconds: 30, lookSeconds: 5, maxHomes: 40, spareTicks: 200, keepSeconds: 300 },
    // and his spells (residents/protector.js; "All eneemy mobs he uses spells to insatantly kill"): every half second,
    // the enemies within range blocks (height up or down), nearest first, perPulse at a time; a word to players within
    // sayRange now and then (sayGap seconds apart).
    spells: { range: 24, height: 12, perPulse: 4, sayRange: 16, sayGap: 90 },
    happyFrom: 4, // a last visit this many hearts or more: happyVisit more likely to come
    happyVisit: 0.1,
    glumTo: 1, // this many or fewer: glumVisit less likely
    glumVisit: 0.1,
    visitMin: 0.2, // never less likely than this
    sometimes: 0.5, // "sometimes" in the rain or a storm: they stay in on this share of days
    sunset: 12000, // the sun's up from sunrise until sunset (bright sunshine on a clear day)
    sunrise: 23500,
    longWalk: 64, // blocks of path from the front door to the zoo's gate: from here on a long walk
    favPull: 2, // a favourite exhibit is picked this many times as often again (on top of likePull)
    favStay: 1.5, // and watched this many times as long
    // Home comfort, out of 10 (homeRules.js homeComfort): room (floor tiles inside), light, windows, furnishings.
    comfortSpace: [20, 30, 45], // a point for each of these floor sizes reached
    comfortLightPer: 12, // two points of light with a light for every this many floor tiles (one point for any)
    comfortWindows: 2, // glass blocks in the walls or roof for the window point
    comfortFurnish: 4, // a point for each different kind of furnishing, up to this many
    comfortTiers: [0, 3, 6, 9], // basic, comfortable, nice, grand from these scores
    // What each tier does: hearts a visit starts with, more likely to visit, and tips times this.
    homeTiers: { lift: [0, 0, 1, 1], visit: [0, 0.05, 0.1, 0.15], tip: [1, 1.25, 1.5, 2] },
    // 0.1.223 (stage C, research/npc_spec_plan.md section 7; our defaults, Austin's to change): each player's friendship
    // with each resident, 0 to max (residents/bondRules.js). A resident's own `bond` (data/residents.js) changes talk,
    // liked, neutral and disliked for them.
    bonds: {
      tiers: [0, 10, 40, 70, 90], // Stranger, Acquaintance, Friend, Close Friend, Best Friend from these points
      max: 100,
      talk: 3, // the first chat of the day with a player
      liked: 8, // a gift a day from each player: one they like
      neutral: 2, // anything else
      disliked: -6, // one they don't like
      followFrom: 2, // Follow Me opens at this tier (Friend)
      friendLines: 0.3, // a chat with a Friend or closer: this often one of their friends' lines
      rainLines: 0.3, // in the rain, this often about the weather
      // At the zoo, by the best friendship any player has with them: more likely to visit each day, and tips times this.
      visit: [0, 0, 0.05, 0.1, 0.15],
      tip: [1, 1, 1.1, 1.25, 1.5],
      giftsShown: 30, // the gift list shows at most this many kinds of item
    },
    // 0.1.258 (residents/goalRules.js): Clian's and Carrie's streaks (their unlocks' counts are the days). Ours.
    goals: {
      days: 14, // park days in a row (Austin's "14 consecutive in-game days")
      cleanBelow: 35, // an exhibit with animals "fails" below this cleanliness (needs.bands.attention: it shows as urgent)
      cleanFor: "clian",
      staffFor: "carrie",
    },
    // 0.1.230 (Austin: a talking limit, and chats for the time of day, the friendship and what they're looking at; the
    // numbers ours, his to change): residents/chatRules.js, data/residentChats.js.
    // 0.1.364: lines for the moment (residents/sceneRules.js). chance: how often a chat is one when only everyday
    // scenes hold (the time of day at home, a stroll); striking scenes (weight strikingAt up: a creeper, the Nether,
    // you're hurt, days apart) nearly always (strikingChance). sharp: the power a scene's weight is raised to when one
    // is drawn. nearWeight: a neighbour they have words about. range: how far "near" is, in blocks; blockRange for
    // water, flowers, fire. busyGuests, litterBad, lowCoins: the zoo's state. awayDays: "it's been a while".
    // greetChance: how often their menu opens on a line for the moment instead of their usual hello.
    // 0.1.365 Austin the resident's show (residents/showRules.js, austinShow.js). His: a crowd of 3 or more. Ours: the rest.
    show: { fans: 3, maxFans: 5, starFrom: 4, step: 0.4, gap: 3, lineChance: 0.7, sayRange: 14, lookRange: 12 },
    scenes: { chance: 0.6, strikingAt: 5, strikingChance: 0.9, sharp: 2, nearWeight: 5, range: 8, blockRange: 3, remember: 14, greetChance: 0.5 },
    chats: {
      limit: 6, // chats a day with one player: the last gets "that's plenty for today"; after it they tell you off
      chattyMore: 3, // a chatty resident (Sheila) has this many more in them
      // What a chat is about, by weight, among the kinds they have a fresh line for: what they stand looking at, the
      // time of day, how good a friend you are, the rain, or their everyday line (what they're doing, their day).
      weights: { look: 40, time: 20, tier: 25, rain: 15, day: 30 },
      babiesFirst: 0.4, // a young animal in the exhibit: this often it's what they talk about
      remember: 10, // lines said to a player lately aren't said again while there's another
      tries: 4,
      // Times of day (0 is sunrise) the parts of the day start at.
      afternoonFrom: 5000,
      eveningFrom: 11000,
      nightFrom: 13500,
      morningFrom: 22500,
    },
    // 0.1.226 (stage E, research/npc_spec_plan.md section 10; our defaults, Austin's to change): work gifts
    // (residents/giftRules.js, data/workGifts.js), kept for a player and handed over when they talk.
    gifts: {
      minTier: 2, // Friend or closer
      chance: [0, 0, 0.4, 0.6, 0.8], // how likely one is kept for a player, by friendship tier
      generousBonus: 0.2, // a generous resident: this much more likely
      cooldownDays: 2, // after one is handed over, none kept for that player for this many days
      workMood: 3, // a site worker's good shift counts with their mood at least this ("fine")
      dayMood: 4, // someone with a job but no work site: a zoo visit that ends at least this happy ("happy")
      dayGifts: true, // Austin's card: everyone with a job (true), or only the workers at a Work Anchor site (false)
    },
    // 0.1.249 (Austin's NPC Expansion spec, "Dr. Pollo": "The precise numerical progression beyond the initial 20
    // friendship requirement is still to be determined"; these are ours, his to change): the zoo vet's work
    // (residents/vetRules.js).
    vet: {
      from: 20, // friendship (with any player) he starts work at: the spec's
      levelFrom: [0, 8, 24, 48], // veterinary levels 1 to 4, from these many animals treated...
      levelFriendship: [20, 40, 60, 80], // ...and this much friendship
      holdingBoost: [1.5, 2, 2.5, 3], // times as fast recovery holding goes while he is at the Recovery Station
      treatSeconds: [40, 32, 26, 20], // real seconds over one unwell animal at its exhibit
      treatGain: [15, 20, 25, 30], // each need under the "attention" band lifted by this, as far as that band
      nameVisits: [3, 2, 1, 1], // treatments of an animal before he knows it by name
      checkInSeconds: 20, // his stop at the station at the start of a visit, with nobody waiting
      againSeconds: 300, // an animal he has just treated (or can't reach) isn't gone back to for this long
      lookSeconds: 10, // with nobody to treat, he looks again this often
      sayRange: 16, // players this near hear him and see what he did
    },
    // 0.1.259 (Austin's NPC Expansion #16-20 spec, Clian: "Reduces or eliminates germs in designated areas"; the numbers
    // are ours, his to change): Clian's sanitation round (residents/sanitationRules.js). The zoo's disease is the
    // illness clock (needs.illAfterCriticalSeconds of critical care); a sanitised exhibit runs it slower.
    sanitation: {
      standSeconds: 20, // real seconds he stands at an exhibit's Viewing Point sanitising it
      protectSeconds: 1200, // park seconds it stays sanitised: one park day
      germFactor: 0.5, // the illness clock's speed there meanwhile: animals in critical care take twice as long to fall ill
      renewSeconds: 300, // an exhibit sanitised for longer than this yet isn't done again
      againSeconds: 120, // an exhibit he has just done (or can't reach) isn't gone back to for this long (real seconds)
      lookSeconds: 20, // with nothing to do, he looks again this often (real seconds)
      lineChance: 0.35, // the share of exhibits he says something at
      sayRange: 16, // players this near hear him and see what he did
    },
    // 0.1.260 (Austin's NPC Expansion #16-20 spec, Carrie: "guiding NPCs to other NPCs' homes"; the numbers are ours,
    // his to change): Carrie's trips (residents/guideRules.js). Ticks of the day: 1200 is a minute.
    // 0.1.377: Jared's freestyles (residents/jamRules.js): sessions at a neighbour's a day at most; the chance each look
    // (every lookSeconds while he is up at home) that he sets off; real seconds a session lasts, between bars, and
    // between the bars he practises at home; the day's room everyone needs before he looks.
    jam: { perDay: 1, chance: 0.08, restSeconds: 60, lookSeconds: 10, visitSeconds: [35, 50], barSeconds: 6, practiceSeconds: 40, minTicks: 1000, lineTicks: 50 },
    // 0.1.393: neighbours bringing Amanda rocks (residents/rockRules.js): callers a day at most, the chance each look,
    // the rest between two, how long one stays and the seconds between the lines heard.
    rockVisits: { perDay: 3, chance: 0.1, restSeconds: 120, lookSeconds: 10, visitSeconds: [30, 40], barSeconds: 5, minTicks: 1000 },
    guide: {
      perDay: 4, // trips she sets off on in a day at most
      restSeconds: 30, // real seconds at home after setting off on one before the next
      lookSeconds: 10, // with nobody to take, she looks again this often (real seconds)
      visitSeconds: [30, 60], // real seconds a neighbour visits for
      minTicks: 1200, // she only looks for a trip when everyone's day has this long to spare (no shift, no bedtime)
      spareTicks: 400, // and sets off only when it has this much more than the walks and the visit will take
      doorTicks: 60, // ticks allowed for the doors at each end of a walk
      maxTicks: 6000, // a trip not under way by then is given up
      gap: 1.8, // blocks the neighbour keeps behind her
      slack: 0.4, // and walks on again once she's this much further ahead
      waitFrom: 5, // she waits while they're this far behind
      waitTo: 3, // until they're this near
      short: 2.5, // she stops this far short of the other door (along the path)
      aside: 1.2, // and steps this far aside (or half as far again), where there's room, to let them by
      clear: 1, // a spot to step aside to is this far at least from every stretch of their walk
      seeSeconds: 20, // she waits at the door this long at most for them to go in
      sayRange: 16, // players this near hear her
    },
    // 0.1.261 (Austin's "All 15": ZooCraft versions of the TwoDogs bows that fire the game's arrows; the numbers are
    // ours, his to change): Guido's Bow Case (guido/bowCase.js) and what his bows add to an arrow (guido/bowShots.js).
    bowCase: {
      lookTier: 1, // Acquaintance: he shows you the collection
      tradeTier: 2, // Friend: one of your bows for one of his, once a day, while he's at home and up
      shots: {
        baseDamage: 14, // the TwoDogs Bow's damage, which matches the game's bow: power = sqrt(damage / this)
        minPower: 0.7, // power held to this range (it scales the arrow's speed, so its damage and reach)
        maxPower: 1.5,
        fireSeconds: 5, // a Blaze arrow burns this long (as Flame)
        trailTicks: 40, // a Panda arrow's hearts, while it flies
        keepTicks: 200, // an arrow is followed this long
        stillSpeed: 0.05, // an arrow slower than this has stuck: no more hearts
      },
      // 0.1.263 (Austin, 12 Nov: "I want all the abilities the same for each bow, just use vanilla arrows only
      // instead") and 0.1.264 (the TwoDogs files): how the TwoDogs powers are carried out with the game's arrows
      // (guido/bowShots.js). Each bow's own numbers are TwoDogs', in data/bows.js. Those here are TwoDogs' too where its
      // files have them (combat/sonic.js, jungle.js, explosions.js, allies/vexes.js: marked TD); the rest are ours, his to
      // change.
      powers: {
        fullSpeed: 3, // a fully drawn arrow from the game's bow flies this fast (blocks a tick), before each bow's power
        hurtTicks: 10, // a mob's hurt time: inside it the game only adds what's more than the biggest hurt so far
        extraTicks: 100, // an extra arrow made here goes this long after at most (it goes at once when it lands)
        forgetTicks: 5, // an arrow that's gone is forgotten this long after (its hit comes in after it goes)
        sweepTicks: 100, // how often extra arrows nobody follows are looked for (and taken away)
        headshot: { below: 0.15, above: 0.6 }, // a headshot: from this far below a mob's eye height to this far above (a zombie's head: its top half block)
        probe: 4, // a shot carried on through a mob: the far side of it is looked for this far on (blocks)
        past: 0.3, // and the new arrow starts this far past it
        knockTicks: 3, // and past where the arrow's knock back is taking the mob in this many ticks
        againMax: 3, // a carried-on shot that meets the mob it came through again (knocked on ahead of it) goes past it this many times at most
        radial: { out: 0.8, up: 1.2 }, // TD: the Ballista's arrows start this far out round the player, this high
        sonic: { floorSteps: 12, settleTicks: 3, never: ["minecraft:wither", "minecraft:ender_dragon", "minecraft:warden", "minecraft:elder_guardian"] }, // TD: a mob is set down on floor at most 12 blocks under the line (none: left where it is); the arrow's hit is given to one it then misses 3 ticks after it passes; the game's bosses are never pulled (ours)
        spores: { tickTicks: 10, lingerSeconds: 1.5, reach: 0.5, height: 2.2, spreadRadius: 2, spreadSeconds: 3, spreadGenerations: 3, maxPerPlayer: 12 }, // TD: a cloud poisons every half second (the poison lingers 1.5 s) mobs within its radius and half a block, 2.2 up or down; a spreading cloud's new ones: 2 blocks, 3 s, three generations; at most 12 a player (ours)
        vex: { strikeDamage: 8, strikes: 2, strikeSeconds: 0.6, readyTicks: 6, searchRadius: 10, searchEvery: 5, lifeSeconds: 6, maxPerPlayer: 6, flySpeed: 0.45, reach: 1.2, above: 0.8, spread: 0.9, overflowCap: 8, overflowSeconds: 10 }, // TD: a called vex strikes twice for 8, 0.6 s apart, at a hostile mob within 10 blocks of where it was called; 6 seconds; 6 a player
        wide: { radius: 0.2 }, // TD: the Scorpion Signature's wider bolt (its sweepRadius 0.2): mobs this far off its line are struck too
        swiftness: { range: 6, seconds: 3 }, // TD: after an explosive arrow's blast, players this near that it can see get Swiftness I this long
      },
      // 0.1.264: Signatures and upgrades, bought from Guido at his Bow Case (TwoDogs combat/upgrades.js and catalog.js
      // UPGRADES; its prices are in Points, these are a tenth of them in Zoo Coins, ours, his to change).
      upgrades: {
        tier: 2, // Friend: he upgrades your bows, while he's at home and up
        signatureCost: 600, // TD 6000 Points
        stageCost: 200, // each of Upgrade I, II and III (TD 2000 Points)
        u1Damage: 1.1, // TD: Upgrade I, damage x1.1
        u2Draw: 0.9, // TD: Upgrade II, the draw takes 90% as long
        u2Spread: 0.9, // TD: the Scrap Bow's spread 10% tighter instead
        u2Recovery: 0.9, // TD: the Ballista winds back 10% sooner instead
        u3Damage: 1.2, // TD: Upgrade III, damage x1.2 in all
        heal: 2, // TD: the Vexcaller's Restoring Shot heals this much (one heart) for each arrow that strikes
      },
    },
    // 0.1.247 (Austin's NPC Expansion spec, "Teaching NPCs"; the numbers are ours, his to change): class at the
    // teacher's house (residents/classRules.js).
    class: {
      chance: 0.4, // a resident with a job wants a lesson on this share of days
      likesChance: 0.8, // one who likes school
      maxPerDay: 3, // lessons he gives the residents in a day, one student at a time
      seconds: [45, 36, 30], // real seconds a lesson takes, by his teaching skill (Apprentice, Skilled, Expert)
      skillFrom: [0, 10, 30], // his teaching skill, from these many lessons given (to residents and players)
      likesBonus: 1, // a lesson counts one more toward the skill of a student who likes school
      expertBonus: 1, // and one more from an Expert teacher
      sayRange: 16, // players this near hear him start a lesson
      maxTicks: 3600, // a student who hasn't finished by then is given up on, so he is never kept in for good
    },
    // 0.1.224 (stage D, research/npc_spec_plan.md section 8; our defaults, Austin's to change): work at a Work Anchor
    // site (residents/workRules.js, residents/work.js). Times of day; a day worker's shift runs from their own leaving
    // time to dayTo, then they go to the zoo.
    work: {
      dayTo: 6000, // a day worker's shift ends at noon
      nightFrom: 18000, // a night worker's runs from midnight (after their zoo visit) to dawn
      nightTo: 23000,
      // The site, measured as exhibits are (exhibits/geometry.js floodTerrestrial): this far from the anchor at most.
      halfWidth: 16,
      halfHeight: 8,
      maxDrop: 3,
      cellsPerYield: 200,
      minCells: 9, // blocks of floor inside at least
      targetsPerYield: 40, // floor blocks read for ores in reach each slice
      maxTargets: 256,
      gateReach: 2, // the path to the site ends this near the step out of its gate
      checkSeconds: 60, // each site is measured again this often (and at once when a block changes in or by it)
      busyCheckSeconds: 15, // and this often while its worker is there or on the way
      freshSeconds: 40, // a site measured longer ago than this isn't worked until it's measured again
      passSeconds: 10, // a gate its worker opened isn't seen as open for this long
      // Skill: Apprentice, Skilled, Expert from these many good shifts; real seconds over an ore at each.
      skillFrom: [0, 10, 30],
      mineSeconds: [8, 6, 4],
      // A shift's work: half an ore for each block of floor, from capMin to capMax.
      perCell: 0.5,
      capMin: 8,
      capMax: 40,
      goodShift: 3, // ores in a shift for a good one (toward their skill; their next visit a heart happier)
      proudLift: 1, // the heart
      regrowDays: 3, // a mined ore grows back in the rock left in its place after this many days
      // 0.1.225 (research/npc_spec_plan.md section 8; our defaults, Austin's to change): the tree chopper's woodlot and
      // the farmer's field, over the values above (workRules.js kindBalance).
      woodlot: {
        workSeconds: [12, 9, 6], // real seconds over a tree, Apprentice to Expert
        plantSeconds: 3,
        gatherSeconds: 1,
        perCell: 0.1, // a shift holds a tree or a sapling for every 10 blocks of floor, from capMin to capMax
        capMin: 3,
        capMax: 16,
        goodShift: 2,
        lowLogs: 2, // a tree's lowest two blocks are its trunk alone: a log beside it there may be part of a build
        branchReach: 7, // no log of it further than this from its trunk
        maxLogs: 40, // a one-trunk tree's logs at most
        maxBigLogs: 160, // a four-trunk tree's
        minLeaves: 3, // leaves that grew with it touching its logs, at least
        spacing: 2, // a sapling planted on bare ground has no trunk or sapling this near
        cutReach: 3, // a trunk is cut from up to this many blocks off, when its low leaves fill the ground beside it
      },
      // 0.1.244 (Austin's NPC Expansion spec; our defaults, his to change): the environmental researcher's site.
      research: {
        mineSeconds: [10, 8, 6], // real seconds over a study, Apprentice to Expert
        perCell: 0.2, // a shift holds a study for every 5 blocks of floor, from capMin to capMax
        capMin: 4,
        capMax: 16,
        goodShift: 3,
        wasteCost: 7, // plant waste from the chest for a batch of bone meal (as a composter takes about 7 layers)
        meal: [1, 1, 2], // bone meal a batch makes, Apprentice to Expert
      },
      field: {
        workSeconds: [4, 3, 2], // real seconds over a ripe crop
        sowSeconds: 2,
        perCell: 1, // a crop for every block of floor, from capMin to capMax
        capMin: 8,
        capMax: 96,
        goodShift: 6,
        expertBonus: 1, // an Expert's harvest: this many more of each crop
      },
      // 0.1.296 (Austin's NPC #23, Subject 10; our numbers, theirs to change): the bioscience lab.
      biolab: {
        mineSeconds: [10, 8, 6], // real seconds over a study, Apprentice to Expert
        perCell: 0.2, // a shift holds a study for every 5 blocks of floor, from capMin to capMax
        capMin: 4,
        capMax: 16,
        goodShift: 3,
        notesChance: 0.25, // a study in four is written up: a sheet of paper into the chest
      },
      // 0.1.305 (Austin's NPC #26, Han Lock; our numbers, his to change): the smithy.
      smithy: {
        mineSeconds: [8, 6, 5], // real seconds over a job at the Hanvil or a furnace, Apprentice to Expert
        perCell: 0.5, // a shift holds a job for every 2 blocks of floor, from capMin to capMax
        capMin: 6,
        capMax: 24,
        goodShift: 4,
        mend: [0.05, 0.08, 0.12], // a repair at the Hanvil takes this much of a piece's durability off its wear
      },
      // 0.1.335 (Austin's NPC #28, Tim; our numbers, his to change): the reading room.
      reading: {
        mineSeconds: [10, 8, 6], // real seconds over a book, Apprentice to Expert
        perCell: 0.2, // a shift holds a book for every 5 blocks of floor, from capMin to capMax
        capMin: 4,
        capMax: 16,
        goodShift: 3,
        notesChance: 0.25, // a book in four gets a review: a signed book into the chest
      },
      // 0.1.336 (Austin's NPC #29, Dr. Foss; our numbers, his to change): the archaeology study.
      archaeology: {
        mineSeconds: [12, 10, 8], // real seconds over a find, Apprentice to Expert
        perCell: 0.2, // a shift holds a find for every 5 blocks of floor, from capMin to capMax
        capMin: 4,
        capMax: 16,
        goodShift: 3,
        notesChance: 0.25, // a find in four is written up: Field Notes, a signed book, into the chest
      },
      // 0.1.268 (Austin's NPC #21, Jack the fisherman; our numbers, his to change): the fishing spot.
      fishing: {
        mineSeconds: [20, 16, 12], // real seconds a cast takes, Apprentice to Expert (the game's wait is 5 to 30)
        perCell: 0.1, // a shift holds a fish for every 10 blocks of floor, from capMin to capMax
        capMin: 4,
        capMax: 12,
        goodShift: 3,
        minWater: 9, // blocks of water in the pond at least (a 3 x 3 pond)
        bite: [0.45, 0.55, 0.65], // a cast's chance of a bite on a shift they're biting
        rainBite: 0.1, // more in the rain
        skunk: [0.25, 0.15, 0.08], // a shift's chance that nothing bites all shift
        rainSkunk: 0.5, // times this in the rain
        skunkDrop: 1, // a skunked shift: his next zoo visit starts this many hearts lower
        // The game's own fish odds (its fishing loot table's fish: cod 60, salmon 25, pufferfish 13, tropical fish 2);
        // an Expert's catch is a treasure this often instead (the game's 5%), without the enchanted ones.
        fish: [["minecraft:cod", 60], ["minecraft:salmon", 25], ["minecraft:pufferfish", 13], ["minecraft:tropical_fish", 2]],
        treasure: [["minecraft:nautilus_shell", 5], ["minecraft:name_tag", 5], ["minecraft:saddle", 5]],
        treasureFrom: 2,
        treasureChance: 0.05,
      },
    },
    // 0.1.228 (Austin: "NPCs should stop when they talk to you"; "the NPCS walked inside each other"; our numbers, his
    // to change). talk: a resident stands still, facing the player, while that player has their menu open.
    talk: {
      reach: 8, // blocks: the player further off than this, they walk on
      graceTicks: 10, // between one page of the menu and the next
      maxSeconds: 300, // a menu left open this long: they walk on
    },
    // space (residents/spaceRules.js): lanes and a queue.
    space: {
      lane: 0.28, // blocks to the right of the line they walk
      ease: 0.2, // the share of the way to their lane a tick
      easeBlocks: 1.5, // the lane narrows to nothing over the last blocks of a walk
      gap: 0.95, // nobody steps this near another ahead of them
      mergeRoom: 0.8, // and the later of them keeps this much further back, so the first can reach it and turn
      sameSpot: 0.3, // two walking to points this near each other are headed for the same spot
      beside: 0.15, // two this level with each other (they came onto the path together): the later by id gives way
      patience: 4, // seconds behind a slower walker before walking past
      standPatience: 1.5, // behind someone standing
      stagger: 4, // ticks, times their place in the list, so two don't wait on each other for ever
      passSeconds: 2.5, // walking past: this long without waiting
      standRoom: 2.5, // someone standing this near the spot they were walking to watch from: they stop behind them
    },
    // Following a player (residents/followRules.js): they walk where the player walked, a step behind.
    follow: {
      gap: 2.5, // blocks behind the player (along the way they went) where they stop
      speed: 0.2, // blocks per tick (a walking player's 0.22), times their own pace
      jog: 1.4, // this much faster when more than jogFrom blocks behind
      jogFrom: 8,
      step: 1, // a footstep of the player's every this many blocks
      join: 2, // footsteps further apart than this (a jump across, a ride, a teleport) can't be walked between
      up: 1.25, // nor one this much higher than the last (a ladder, a pillar)
      down: 3.5, // nor this much lower (a long drop)
      loop: 0.8, // a footstep this near an earlier one cuts out the loop between
      startReach: 6, // asked from this near, on the level, they walk straight to where the player stood
      waitSeconds: 10, // stuck this long (a gap, a shut gate) with the player over leash blocks away: they wait there
      leash: 16,
      aheadMax: 400, // this many footsteps behind the player: they can't keep up, and wait
      backMax: 1500, // footsteps of the way back from where they set off: as far from home as they'll go
      findRange: 4, // left behind, they follow again when their player comes this close
      backSpeed: 3, // on the way back with nobody near to see, this many times as fast
    },
  },
  // Spessartine Garnet gear (0.1.235): what scripts add so it equals diamond (the rest is in the item files).
  garnet: {
    toughness: 2, // armor toughness a piece, as diamond (custom armor has none of its own)
    // 0.1.256, Netherite-Infused Garnet (Austin: "should be the most powerful in the game"): toughness a piece.
    // Netherite's is 3. The rest of its numbers are in the item files (ours; gen257/gear256.py wrote them).
    netheriteToughness: 4,
    // the kinds of harm armor softens (the rest go straight through, for diamond too)
    armorCauses: ["entityAttack", "projectile", "fire", "lava", "contact", "blockExplosion", "entityExplosion", "fireworks", "lightning", "anvil", "fallingBlock", "stalactite", "magma", "thorns", "ramAttack", "maceSmash", "piston", "campfire", "soulCampfire"],
    // blocks that break at a touch: mining them wears no tool
    instant: [/^minecraft:(short_grass|tall_grass|fern|large_fern|deadbush|seagrass|torch|soul_torch|redstone_torch|redstone_wire|tripwire|flower_pot|lily_pad|waterlily|slime|honey_block|fire|soul_fire|scaffolding|tnt|sugar_cane|reeds|sweet_berry_bush|nether_sprouts|warped_roots|crimson_roots|pink_petals|wildflowers|leaf_litter|spore_blossom|moss_carpet|pale_moss_carpet|frog_spawn|end_rod|bamboo_sapling|azalea|flowering_azalea|firefly_bush|bush|short_dry_grass|tall_dry_grass|carrots|potatoes|wheat|beetroot|nether_wart|melon_stem|pumpkin_stem|torchflower_crop|pitcher_crop)$/, /_sapling$/, /_tulip$/, /_mushroom$/, /_fungus$/, /^minecraft:(dandelion|poppy|blue_orchid|allium|azure_bluet|oxeye_daisy|cornflower|lily_of_the_valley|wither_rose|torchflower|sunflower|lilac|rose_bush|peony|pitcher_plant|open_eyeblossom|closed_eyeblossom|cactus_flower)$/, /^zoocraft:(goo_bloom|sunset_fern|midnight_cap|end_grass|rift_grass|moonbloom|starpetal|wisp_fern)$/],
  },
  // The Exotic Formation (0.1.234): caverns the world makes underground. The numbers that say where they are must
  // match features/formation_*.json (a test compares them; gen234/world234.py writes both).
  formation: {
    // 0.1.253 (Austin: "The cave needs to have natural generation rather than a set location"): a cave biome the
    // game lays over parts of its lush and dripstone caves from the seed (the same numbers as BP biomes/
    // exotic_formation.biome.json and features/formation_*.json; the tests hold them together)
    biome: "zoocraft:exotic_formation",
    amount: 0.45, // the share of lush and dripstone caves it takes
    scale: 4, // how small its patches are (the game's noise_frequency_scale)
    levels: [-30, -15, 0], // a column is in it when the biome is there at any of these heights (the halls reach from about -41 to 7)
    cityLevel: -45, // but never over the deep dark at this height: ancient cities stand there
    floor: -31, // the halls' floor at their rim (y)
    swing: 4, // and how far that wanders over the map
    dip: 5, // the floor is this much lower in the middle of a hall
    open: 0.22, // how much of the biome is hall (more is more)
    openEdge: 0.3, // how fast a hall's roof comes down at its edge
    cell: 160, // owls, Shark People and villages are counted by squares of the map this wide (ten chunks)
    radius: 114, // from a square's middle to its corner
    vinePieces: 12, // a Sunset Vine's colours, roof to tip
    // Passages (0.1.253, in place of 0.1.242's tunnels): winding lines through the biome that join its halls
    passages: {
      scale: 75, // how far apart they run
      half: 0.035, // half their width, in the noise's own measure (about 2 blocks)
      high: 4, // blocks of air
    },
    goo: {
      // 0.1.252 (Austin: no potion effects): wading is pushes worked out each tick, as the gauntlets' are
      sink: 0.06, // blocks a tick down through goo
      rise: 0.1, // and up while jump is held
      thick: 0.45, // the share of a wader's sideways speed the goo takes off each tick
      gravity: 0.08, // what the game takes off a player's speed each tick
      drag: 0.98, // and the share of the speed it leaves
      // 0.1.237: with the head under, a breath lasts as long as it does in water, then the goo drowns as water does
      air: 300, // ticks of breath
      airBack: 4, // breath back for each tick out of the goo
      drownEvery: 20, // ticks between each harm once the breath is gone
      drownHarm: 2, // a heart
      bubbles: {
        reach: 10, // columns this far from a player are read for a goo surface
        up: 6, // from this far over the player's feet
        depth: 14, // down this many blocks
        looks: 6, // columns read each look (twice a second) inside an Exotic Formation
        looksNear: 2, // elsewhere, with goo known nearby (poured from a bucket)
        looksIdle: 1, // elsewhere, with none known
        keep: 24, // surfaces remembered for each player
        each: 3, // bubbles each look
        wade: 2, // and this many more around a player wading
        popShare: 0.5, // of bubbles are heard to pop
        popTicks: 19, // when the bubble's picture bursts (RP particles/goo_bubble.json lasts 1.2 s)
      },
    },
  },
  // The Shark People's cave villages (0.1.241): a plaza and huts the world builds in the halls (9 by 9 structures).
  sharkVillage: {
    inset: 2, // the plaza's chunk is at least this many chunks in from its square's edge (0.1.253)
    plazaLocal: [8, 8], // the plaza's middle column in its chunk
    half: 4, // a building reaches this far each way from its middle column
    share: 0.5, // this share of a hall's new Shark People are put down on the plaza
    guard: [4, 7], // this far from the campfire (clear of it and its posts, which stand 2.8 from it)
  },
  // Shark People (0.1.240): the Exotic Formation's monsters, kept in each hall that has a player in it.
  sharkPeople: {
    perHall: { peaceful: 0, easy: 3, normal: 5, hard: 7 }, // Shark People a hall is topped up to
    chance: 0.35, // each look (every 5 seconds) a hall short of that gets one more this often: about one every 14 seconds
    near: [24, 44], // put down this far from a player: out of reach, inside the range the game keeps monsters at
    inner: 0.85, // and within this share of the hall's radius
    tries: 4, // places tried each look
    rim: 8, // a player this far outside the hall's edge still counts as at the hall
    over: 60, // or this far over its floor
    under: 16, // or under it (down a goo pit)
    top: 14, // a place is read from this far over the hall's floor
    depth: 30, // down this many blocks
    room: 3, // a Shark Person needs this much air over the block it stands on
    count: 40, // they are counted this far past the hall's radius
    sense: 28, // in goo, one swims towards a player this near (as far as it sees)
    swim: 0.22, // its speed up through goo and over a pit's rim, blocks a tick
    lunge: 0.2, // and its speed towards the player
    dive: 1, // it swims down instead when the player is more than this far under it
    tread: 0.06, // with nobody near and its head under: it drifts up until its head is out
  },
  // Midnight Owls (0.1.238): the Exotic Formation's big black owls, kept in each hall that has a player in it.
  midnightOwl: {
    perHall: 5, // owls a hall is topped up to, one each look (every 5 seconds)
    rim: 8, // a player this far outside the hall's edge still counts as at the hall
    over: 60, // or this far over its floor
    under: 16, // or under it (down a goo pit)
    inner: 0.8, // owls are put down within this share of the hall's radius
    away: 12, // and at least this far from every player
    tries: 4, // places tried each look
    top: 14, // a place is read from this far over the hall's floor (the lower half: not a cave over the roof)
    depth: 30, // down this many blocks
    room: 3, // an owl needs this much air over the block it stands on
    count: 40, // owls are counted this far past the hall's radius
    lift: 0.6, // the push that lifts an owl out of a goo pit
    hootChance: 0.3, // each look, one owl hoots
    hootPitch: [0.5, 0.42], // two low notes
    hootGap: 12, // ticks apart
    hootVolume: 0.9,
  },
  // Sticky Gauntlets (0.1.237): climbing walls with them in the off hand. Speeds are blocks a tick.
  gauntlets: {
    // 0.1.251 (Austin: click to climb, hop between walls, no effects). All ours to tune.
    reach: 0.45, // a wall holds a player whose middle is within this of it (a player is 0.3 wide each way)
    heights: [0.2, 1.0, 1.7], // read beside the feet, the chest and the head
    tall: 1.8, // a player's height
    headRoom: 0.05, // hanging under a ceiling: this far under it
    armUp: 1.3, // a block overhead can be taken hold of from this far under it
    grab: 0.7, // a wall block can be taken hold of when the player's middle is within this of its side
    reachUp: 3.2, // and its foot is no more than this over the player's feet
    maxPull: 2.2, // one click pulls up at most this far
    up: 0.22, // blocks a tick while pulling up (a block in about 5 ticks)
    gravity: 0.08, // what the game takes off a player's speed each tick
    drag: 0.98, // and the share of the speed it leaves
    holdGain: 0.5, // hanging: this share of any drift off the height is taken back each tick
    holdMax: 0.05,
    pullTicks: 30, // a pull that hasn't got there by now holds on where it is
    liftOff: 4, // ticks a pull started from the ground has to leave it
    overSpeed: 0.16, // onto the top of a wall: blocks a tick toward the middle of the block
    overDone: 0.3, // this near its middle is on it
    overTicks: 14,
    // 0.1.303: a hold is an unseen foothold under the feet; a pull and a leap are one push each
    stepHalf: 0.3, // footholds under every block the player's middle is within this of (half a player's width)
    stepLeave: 0.6, // feet this far over or under the foothold have left it
    pullRise: 0.1, // a pull up is thrown this far past where the feet go, and caught as it tops out
    overRise: 0.45, // onto the top of a wall: this far over it
    riseMax: 0.9, // no push up is faster than this
    catchSpeed: 0.03, // rising slower than this, a wall beside the player holds them
    catchSafe: 10, // ticks after a wall catches a falling player in which the landing does no harm
    overPush: 0.22, // onto the top of a wall: one push this fast toward the middle of its top block
    leapUp: 0.5, // the leap off a hold: up, as high as a plain jump (about 1.2 blocks)
    leapLook: 0.34, // and this much more looking straight up (measured: about three blocks)
    leapOut: 0.5, // sideways, the way the player looks
    hopFree: 4, // ticks before the hop can take hold of a wall again (not the one just left)
    hopCatch: 60, // and how long a hop stays sticky
    freeFall: 3, // blocks a fall may be before it hurts (the game's own)
    landKeep: 10, // ticks on the ground before a climb's fall is forgotten
  },
  // Chasm's void work (0.1.291, residents/voidRules.js and totems.js). The spec gives the totems' recipes and where they
  // go; the rest is ours, Austin's to change.
  // The Skeleton Scientist's laboratories (0.1.297; world/lab.js, world/labRules.js; Austin's NPC #23 spec leaves the
  // numbers open: ours, theirs to change). Ticks unless said.
  lab: {
    // a fortress is known by the nether brick round a player: read every `step` blocks, `reach` out, `down` to `up`
    // of their feet, once every `every` seconds; `min` such blocks or more is a fortress
    sense: { every: 5, reach: 4, step: 2, down: 3, up: 4, min: 12 },
    radius: 176, // a fortress's laboratory is the one recorded within this many blocks (level), else a new one
    above: 5, // a laboratory's lowest layer is this far over the Nether's lowest block (over its bedrock floor)
    fillsPerTick: 6, // fills of a laboratory's build a tick
    loadWait: 100, // looks (2 ticks apart) to wait for its blocks to load
    holdTicks: 200, // its ticking area is kept this long after
    scientist: {
      chance: 1 / 90, // of one appearing on a look at a fortress with a player in it: about one in 7 or 8 minutes there
      apart: 6000, // and none within this of the last one (5 minutes)
      maxWait: 18000, // but certain once players have spent this long in fortresses since the last (Austin: 15 minutes at most)
      near: 8, // he appears this far from the player at least,
      far: 16, // and this far at most,
      tries: 16, // on a fortress floor looked for this many times
      life: 4800, // he is gone after this long (4 minutes)
      grabReach: 2.2, // this near a player
      grabLooks: 2, // on this many looks running (a second apart): they are taken
    },
    presses: 12, // crouches that break the ropes
    guards: 3, // wither skeletons with the Scientist in the hall (one more for each player past the first)
    portal: { settle: 20, reach: 4, apart: 3, keep: 4 }, // the way back: looked at this long after a crossing; a link within reach; links kept
  },
  // Han Lock's Hanvil and Hammer (0.1.305; equipment/hanvilRules.js, hanvil.js). Austin's spec leaves the friendship
  // numbers open: these are ours, his to change. The reinforcing numbers (a tenth a level, ten levels) are his.
  hanvil: {
    at: { teach: 20, reinforce: 40, arrows: 60, ash: 80 }, // (0.1.307: ash = joining Ash's pieces to armor) friendship: Han tells of reinforcing; the player may use the Hanvil to do it; Explosive Arrows (0.1.306)
    // Explosive Arrows (0.1.306; Austin's spec leaves all of these open: ours, his to change). 1 TNT and 4 arrows make
    // 4; the blast is a creeper's size (TNT is 4), lights no fire; a bow that looses several arrows at once arms one.
    // 0.1.309: Explosive Arrow Casings (Austin 2026-11-16): 1 TNT and 1 paper on the Hanvil make 4 (the paper is ours).
    arrows: { tnt: 1, paper: 1, makes: 4, radius: 3, fire: false, gap: 4 },
    batch: 16, // a reinforced piece in use is topped up from its reserve once this much wear is on it
    maxRows: 8, // the most pairs the page lists at once
  },
  // Dr. Foss's archaeology (0.1.337; world/relicRules.js, relics.js). Austin's spec: finds "uncommon enough to feel
  // special", "avoid excessive artifact generation"; the odds, the cap and the tools are ours, his to change.
  relics: {
    pickaxeChance: 0.004, // a find in 1 natural stone in 250 broken with any pickaxe, in survival
    hammerChance: 0.02, // 1 in 50 with the Rock Hammer (its point: it is the archaeologist's tool)
    perDay: 8, // the most finds a player gets from stone in a Minecraft day (sifting not counted)
    placedKept: 4096, // natural stones set down by players remembered (so a placed block never gives a find)
  },
  // Transcending Vision and the Lightning TNT Frequency Stick (0.1.338; world/visionRules.js, vision.js). Austin's
  // spec: exactly one heart of damage; "the exact duration of Transcending Vision has not yet been finalized": ours.
  vision: {
    seconds: 600, // how long the vision lasts (10 minutes); another stick tops it up to this again
    warnAt: 60, // chat says it is fading with this many seconds left
    reach: 4, // players within this many blocks of where the stick goes off are caught by it
    damage: 2, // one heart, armor or not
  },
  // The Frequency Friends' hidden jungle villages (0.1.340; world/jungleVillageRules.js, jungleVillage.js). Austin's
  // spec: "near the largest and tallest tree within their jungle area"; "village design and generation density" are
  // open, so these are ours, his to change. 0.1.347: a tree house village (world/treeVillagePlan.js; Austin, 2026-11-21:
  // "a tree house civilization ... bridges that lead to other trees, and detailed designed homes").
  // Acurite (0.1.355, Austin: "a resource found on the moon only when you are in the right frequency"): ours, his
  // words give no numbers.
  acurite: {
    chance: 0.3, // this share of the moon's chunks hold a seam (about 230 seams on the whole moon)
    seam: [3, 6], // columns in a seam, side by side
    deep: 0.4, // this share of them two blocks deep
    look: 3, // the moon's top block is looked for this far over and under the ground the rules give
    show: 28, // a seam shows this near a player with the Transcending Vision...
    hide: 44, // ...and goes back to rock when none is this near (looked at every 5 to 8 s by each block)
    incubator: {
      // the egg warms a stage on each of the block's ticks (about a minute apart): four stages, then it is ready
      words: {
        put: "The Mysterious Egg settles into the incubator, and the Acurite round it begins to glow.",
        empty: "An Acufend Incubator. It is empty: it wants an egg that came from Acufend.",
        warming: "The egg is warming ({n} of {of}). Something moves inside it now and then.",
        ready: "The egg rocks and taps from inside. It is ready to hatch: use the incubator once more.",
      },
    },
  },
  // Baby Kong (0.1.356, Austin: "raised with the normal gorillas ... when he gets big enough, he wants to move out
  // to his own exhibit where he can jump around"): ours, his words give no numbers.
  babyKong: {
    growDays: 10, // park days from the egg to grown (a gorilla infant: 8)
    leap: [4, 11], // blocks across
    height: [2.5, 4.5], // the arc's top over the straight line, for the shortest and the longest leap
    step: 3, // a landing this much higher or lower at most
    ticks: [12, 24], // a leap's time, shortest to longest
    tries: 24,
    samples: 8, // points of the arc looked at for room
    restTicks: [80, 200], // between leaps (4 to 10 s)
    beatChance: 0.35, // a chest beat on landing
    words: {
      hatch: "The shell splits. A tiny dark ape with bright green eyes blinks up at you and climbs into a crate: Baby Kong. Use the crate on the ground inside your gorillas' exhibit.",
      noPark: "The egg rocks harder. It will not hatch until there is a zoo for what is inside it.",
      grown: "{name} has grown up, bigger than any silverback. He wants an exhibit of his own now, with room to jump around: shut him in a Holding Den, crate him from it, and move him.",
      wantsOwn: "{name} has outgrown the troop: he wants an exhibit of his own where he can jump around (his comfort stays low here)",
      wantsTroop: "{name} wants to grow up with gorillas: put him in with a troop",
      lineYoung: "growing up with the troop",
      lineCrowded: "§cgrown, and wants an exhibit of his own",
      lineOwn: "in his own exhibit, with room to jump",
    },
  },
  // The Frequency Hammer (0.1.354, Austin: "it works like a wind charge and a mace"): ours, his words give no numbers.
  // Speeds are blocks a tick; a push of 1.3 straight up rises about 8 blocks (a wind charge under your feet: about 7).
  frequencyHammer: {
    launch: {
      power: 1.3, // the push of a swing at the block under you
      full: 2, // struck this near (to your middle), all of it
      fade: 6, // then less over this many blocks...
      least: 0.5, // ...never under this share
      minUp: 0.42, // always at least this much of it upward
      reach: 7, // nothing from a block struck further off
      body: 0.9, // your middle over your feet
      cooldown: 10, // ticks between launches (a wind charge's half second)
    },
    slam: {
      down: 2.4, // the speed straight down a slam begins at
      brake: 0.8, // this share of your sideways speed taken off
      minAir: 1.5, // only this far over the ground or more
      minFall: 1.5, // a fall under this does nothing where it lands
      cooldown: 20,
      base: 7, // its hurt at the middle (half hearts, before armour) with no fall to speak of...
      free: 1.5, // ...blocks of the fall that add nothing
      steps: [[3, 4], [5, 2], [1000, 1]], // then 4 a block for 3 blocks, 2 a block for 5, 1 a block after (the mace's count)
      cap: 60,
      radius: 3.5, // how far it reaches...
      radiusPer: 0.15, // ...and more with each block fallen
      radiusMax: 7,
      core: 1.5, // all of the hurt this near
      edge: 0.35, // this share of it at the rim
      heavy: 5, // from this fall the heavy smash is heard
      knock: { h: 1.1, v: 0.5 }, // thrown back from the middle
    },
    safeDrop: 4, // a launch's fall does no harm landing no more than this far under where it began (a slam's never does)
    safeTicks: 10, // the landing is remembered this long (the game's fall hurt comes in it)
    forget: 600, // ticks: someone in the air this long is no longer followed
  },
  jungleVillage: {
    scanRadius: 48, // a player with the vision in a jungle has the jungle this far round looked over for its tallest tree
    scanStep: 2, // one column in 2 each way is looked at: every 2 by 2 trunk (a giant jungle tree's) has one of them
    minTrunk: 12, // a trunk at least this tall (a giant jungle tree's) gets a village; nothing shorter does
    spacing: 160, // no two villages closer than this
    rescan: 1200, // 0.1.350: a stretch of jungle looked over with no village found is looked over again after this many ticks (a minute)
    max: 64, // villages kept in a world at most
    showReach: 64, // a village goes up when a player with the vision comes this close
    hideReach: 80, // and comes down when none is within this (more than showReach, so it doesn't flicker)
    opsPerTick: 60, // blocks set a tick while one goes up or comes down
    slowFall: 200, // ticks of slow falling for anyone up there when it comes down
    satReach: 36, // 0.1.347: trees this far from the great trunk can have a home and a bridge to it
    satTrunk: 6, // a tree round about needs a trunk this tall for a home (the great tree needs minTrunk)
    bridgeMax: 22, // a bridge spans at most this many blocks between two decks
    maxHomes: 4, // trees round about with a home, at most
    spread: 50, // degrees at least between two of them, seen from the great tree (so they ring it)
    podClear: 40, // degrees a home on the great deck keeps from a bridge
    linkMax: 24, // two homes round about this close (trunk to trunk) get a bridge between them too (at most 2)
    writeEvery: 400, // blocks written down (what was there) before they are put in, at a time
    palette: "timber", // "timber" (jungle wood, dark roofs) or "bamboo"
  },
  // Acufend and its portal (0.1.341; world/acufendRules.js, acufend.js). Austin's spec: a Crying Obsidian frame lit by
  // the Lightning TNT Frequency Stick; "exact frame dimensions have not yet been established", so the Nether's.
  acufend: {
    ticks: 80, // standing in the portal this long takes a player through (the Nether portal's 4 seconds)
    creativeTicks: 1, // at once in creative
    frame: { max: 21, minWidth: 2, minHeight: 3 }, // its inside: 2 by 3 up to 21 by 21, as the Nether's
    scale: 8, // a block in Acufend is 8 in the Overworld, as the Nether's
    linkRange: 16, // a portal whose spot in Acufend is this close to a pad already made opens onto that pad
    base: 64, // the land's middle height
    mountain: 85, // how high the great ridges rise over it at most
    bandsFrom: 92, // the mountains' orange and purple bands from this height up
    spikeCell: 11, // one dripstone spike or none in each 11 by 11 cell
    spikeChance: 0.45, // a cell has a spike this often
    giantChance: 0.12, // and the spike is a giant (5 to 7 across the foot, 50 to 80 high) this often
    voidY: -56, // a player who falls below this goes back to the Overworld, falling slowly (0.1.348: under the moon)
    slowFall: 200, // ticks of slow falling for them
    // 0.1.342: the great cave (world/acufendCaveRules.js), placed once in each world from the first pad. Austin's spec:
    // "an enormous cave ... a procedurally generated Minecraft Dripstone Cave, but on a much larger scale"; the sizes
    // are ours. Changing them once a world has its cave changes the parts of it not built yet: best left alone then.
    cave: {
      siteDistances: [340, 380, 420], // (before 0.1.348; on the moon it is moon.caveOffset from its middle) the great chamber's middle this far from the first pad (of 24 places, the one with most rock over it)
      r: 46, // the great chamber's radius (its wall wanders 12% in and out)
      floor: 6, // the height of its floor (the statue's dais stands on it)
      height: 70, // its dome at most this high over the floor (and always 10 under the ground above)
      arena: 18, // the flat floor round the statue, this far each way (no stalagmites in it)
      sideR: [20, 26], // the four side chambers' radius, between these
      sideHeight: [32, 42], // and their height
      gap: 30, // the rock between the great chamber and each side chamber (the passages go through it)
      passage: { w: 1.8, h: 3 }, // half the passages' width (so 3 or 4 across) and their height over the floor (4 high)
      entrance: { w: 2.6, h: 5, minLength: 70, run: 2, turn: 100 }, // the way in: some 5 across, 6 high, at least 70 long, 2 along for each 1 down, curving round 100 degrees as it climbs (0.1.348)
      // 0.1.352: the way in's mouth (world/acufendMouthRules.js): the land cut back into a hollow over its first
      // `length` blocks, `flare` blocks out each side, its sides rising `slope` for each block out (steps a player
      // walks down); everything over it cleared `clear` blocks up; four standing stones, lit on top
      mouth: { length: 20, flare: 9, slope: 0.8, clear: 120, stones: { gate: 7, back: 3, height: [20, 26] }, retry: 600 },
      cones: { main: { up: 36, down: 50 }, side: { up: 10, down: 16 }, pillars: 0.15 }, // stalagmites (up) and stalactites (down) in each; this share of the stalagmites reach the roof
    },
    // 0.1.348: Acufend is a small moon (world/acufendMoonRules.js). Austin: "a tiny moon of an ancient world. It is only
    // 500 blocks by 500 blocks ... load the whole dimension before the player even enters. At the end of the world, it
    // would just be void." Its size is his; its shape and the rest are ours. Changing them once a world's moon is built
    // changes nothing there (it is built once).
    moon: {
      r: 250, // half its width: 500 blocks across (round; its edge wanders a little way in, never out)
      wobble: 8, // how far in the edge wanders
      rim: 24, // over the last this many blocks to the edge the land sinks
      rimDrop: 14, // by this much at the very edge
      deep: -36, // the underside of its rock at the deepest, under its middle (falling past voidY takes a player home)
      rimBottom: 58, // and at the edge
      shape: 2.5, // how the underside rounds off (2 a bowl; higher, flatter under the middle and steeper at the edge)
      hangCell: 13, // stones of dripstone hanging from the underside: one or none in each 13 by 13 cell
      hangChance: 0.3,
      hang: [5, 20], // blocks long
      lowest: -50, // and never lower than this
      area: 6, // the moon is built 6 by 6 chunks at a time (that many loaded at once), the middle first
      startAfter: 1200, // ticks after the world opens before it starts (a minute)
      retry: 600, // ticks before an area that couldn't be built is tried again
      padRadius: 170, // the arrival pads this near its middle (a portal far out in the Overworld opens at this edge of them)
      caveOffset: 30, // the great chamber's middle this near the moon's (of 25 places, the one with most rock over it)
      mouthAt: 150, // the way into the cave comes up nearest this far from the moon's middle (of the 8 ways it can go)
      away: 6000, // a world with Acufend land from before 0.1.348 has its moon this far from all of it
    },
  },
  // Augustus Kong, Protector of Gods (0.1.343; world/kongRules.js, augustusKong.js): the guardian of the Frequency
  // Friends' statue in Acufend's great cave. Austin's spec leaves his numbers open ("exact health, attack damage,
  // cooldowns, and movement statistics remain undecided"): these are ours, for a hard late-game fight. Ticks are
  // 1/20 s; damage is in half hearts, before armour.
  kong: {
    health: 900, // also in BP/entities/augustus_kong.json (a test keeps the two the same)
    phase2: 0.5, // from half his health: shorter warnings, a wider slam, three spikes at a time
    near: 112, // he is in the cave while a player in Acufend is this near the statue (level)
    areaReach: 40, // the great chamber's floor kept loaded while he is there, this far each way from the statue (0.1.351: he leaps all over it)
    chamber: 0.85, // he fights players in the great chamber (within this share of its radius)
    wake: 34, // a player this near the statue wakes him (so does a hit)
    forget: 600, // nobody in the chamber this long: the fight is over; he heals and goes back to his place
    guard: 9, // his place: this far in front of the statue, toward the way in
    ring: 14.5, // he runs on the flat floor: never further than this from the statue's middle
    roam: 34, // 0.1.351: his leaps land anywhere in the great chamber this near the statue (its wall is about 40 off)
    body: 2.4, // and never this near a stalagmite's foot (he is 4.4 across)
    keepOff: 6.5, // and never nearer it than this (the statue is never touched)
    walk: 0.16, // blocks a tick (3.2 a second): going back to his place
    run: 0.4, // 0.1.351: in the fight he runs: 8 blocks a second (a player sprints 5.6)
    run2: 0.5, // at phase 2: 10 a second
    turn: 18, // degrees a tick
    turn2: 26,
    close: 4.5, // he runs at a target further off than this
    rest: [10, 22], // ticks between his moves (0.1.351: half a second to a second; they were 2 to 3.5 seconds)
    rest2: [5, 12],
    roar: 40, // ticks of his roar (waking, and at half health)
    slam: {
      warn: 16, // ticks crouched before he leaps (a ring of dust marks where he will land)
      warn2: 11,
      lock: 5, // 0.1.351: the ring follows his target until this many ticks before he leaps; then it stays
      again: 8, // phase 2: the crouch before a second leap straight after the first
      chain2: 1, // phase 2: at most this many leaps straight after a slam
      chainChance: 0.6,
      ringEvery: 3,
      air: [10, 30], // ticks in the air, half a tick more for each block he leaps (40 blocks: a second and a half)
      airPerBlock: 0.5,
      height: [3, 14], // blocks up at the top of the leap, 0.3 more for each block
      heightPerBlock: 0.3,
      over: 10, // at least this high when he leaps over the statue
      far: 18, // a target this far from him or further: nearly always a leap
      reach: 80, // the furthest he leaps (0.1.351: right across the chamber)
      radius: 6.5, // the slam's ring
      radius2: 7.5,
      up: 4, // it reaches players up to this far over the floor where he lands
      under: 3, // or under it (the floor off the flat part is a bowl)
      damage: [34, 14], // at its middle, at its edge
      knock: { h: 1.7, v: 0.55 }, // and how hard it throws them back (less toward the edge)
      recover: 10, // ticks before he moves again
      shake: 22, // the ground shakes for players this near
    },
    spike: {
      chance: 0.35, // the share of his moves that are spikes when either would reach
      chance2: 0.45,
      chanceFar: 0.2, // and against a far target (slam.far)
      min: 6, // nearer than this: never a spike (a slam)
      rip: 12, // ticks with his fist in the floor, tearing out a spike
      rip2: 8,
      aim: 7, // ticks with it raised over his shoulder
      release: 1, // it leaves his hand this many ticks into the throw
      recover: 8,
      damage: 14,
      knock: { h: 0.9, v: 0.3 },
      speed: 1.6, // blocks a tick (32 a second), at where they stood when he threw it
      gravity: 0.025,
      spread: 9, // phase 2: three, this many degrees apart
      fan2: 3,
      width: 0.35, // added to a player's body for a hit
      life: 60, // ticks before it falls apart unthrown at anything
      hand: { ahead: 0.5, up: 8, side: 1.6 }, // where it leaves his hand
      dig: { ahead: 3.3, side: 2.0 }, // where his fist goes into the floor
    },
    // 0.1.351: the Fist Smash, at whoever stands close to him: both fists raised, then down on the floor in front of him
    swipe: {
      reach: 6.5, // from his middle (he is 4.4 across)
      arc: 80, // degrees each side of the way he faces
      inside: 3, // nearer than this it hits whichever side they are
      up: 4, // players this far over his feet
      under: 3,
      chance: 0.7, // the share of his moves against a close target (else a leap)
      warn: 9, // ticks with his fists raised
      warn2: 6,
      recover: 8,
      damage: 18,
      knock: { h: 1.4, v: 0.45 },
      ahead: 3.6, // where his fists come down
      shake: 12,
    },
  },
  // Dr. Foss's Acufend expedition (0.1.344; residents/fossRules.js, fossExpedition.js; Austin's NPC #29 spec, sections
  // 9, 14 and 15). The spec leaves the companion's behaviour and the ambush's numbers to us. Ticks are 1/20 s.
  fossExpedition: {
    companion: {
      arriveTicks: 50, // he comes through the portal this long after the player
      step: 1, // a footstep for each block the player walks on the ground
      keep: 160, // the footsteps kept at most
      near: 3, // he stops this near the player
      walk: 0.22, // blocks a tick (4.4 a second, a player's walk)
      hurry: 0.34, // further behind than hurryFrom: this fast (6.8 a second, more than a sprint)
      hurryFrom: 8,
      jumpFar: 24, // further than this behind (a fall, a long sprint): he catches up at once, to their newest footstep
      holdOff: 44, // while Augustus Kong is unbeaten he keeps this far from the statue: he never joins the fight
      saveTicks: 100, // his record saved this often while he walks
    },
    // 0.1.352: he leads the way to the cave (residents/fossLeadRules.js)
    lead: {
      cell: 4, // his way over the moon is looked for on places this far apart
      maxStep: 1, // never up more than this in one block (a player can walk it)
      maxDrop: 3, // nor down more than this (a drop a player takes unhurt)
      lastDrop: 7, // when there is no such way: drops up to this (two hearts), sooner than no way at all
      climb: 1.5, // each block up or down counts as this many more blocks of way (he goes round sooner than over)
      slice: 15, // places looked at before the search rests till the next tick
      maxNodes: 30000,
      body: 1.2, // he passes a stalagmite's foot this far off
      window: 40, // how far along his way the player is looked for
      wait: 14, // the player further behind than this: he stands and looks back
      resume: 8, // until they are this near
      close: 5, // the player this near behind him: he hurries
      walk: 0.24, // blocks a tick (4.8 a second: a little quicker than a player walks)
      hurry: 0.42, // 8.4 a second: quicker than a sprint, to stay in front
      lost: 36, // the player this far from him (they went another way): he comes to them and starts again from there
      waitSay: 400, // ticks between his calls while he waits
      retry: 200, // ticks before a way that couldn't be found is looked for again
    },
    caveDown: 12, // and this far down from the cave's mouth (0.1.352: on the moon the arrival pads are over the cave)
    caveLine: 112, // "we're close": the first time on a trip the player comes this near the statue (Kong's own `near`)
    back: { ticks: 300, leave: 24 }, // home with the statue: he stands by them this long, or till they walk this far off; then home
    ambush: {
      delay: 30, // the first comes this long after the statue is taken
      perPassage: 6, // from each of the three passages that aren't the way out
      ring: 6, // and from the far side of the floor, across from the way out
      ringR: 16,
      ringSpread: 80, // degrees, round the far side
      spreadTicks: 60, // all of them out within this
      mouth: 10, // they never leave the cave: one this near its mouth goes
      edge: 4, // or this far out of the cave's bounds (level)
      near: 16, // a player in the cave's bounds or this near them keeps them there;
      forget: 400, // none for this long: they all go
      speed: 0.26, // in BP/entities/frequency_friend.json's ambush group (a test keeps them the same): measured on the test server, about 4 blocks a second chasing (a walking player 4.3, sprinting 5.6; 0.32 was 6.3, too fast to get away)
      damage: 3, // a hit, in half hearts before armour (the game's difficulty scales it)
    },
  },
  // Dr. Foss's visits to the Frequency Friends' statue (0.1.345; residents/fossRules.js, residents.js; Austin's NPC #29
  // spec, section 15: how often is "configurable/pending approval", so these are ours, his to change).
  fossVisits: {
    chance: 0.5, // a share of days he goes to see it (picked by the day itself, the same all day)
    admireSeconds: 30, // how long he stands looking at it
    reach: 16, // a path this close to it (sideways) gets him there: zoo paths on his visit, his home's path from home
    lastLeg: 10, // from the path's end to a spot by it, when the way is open and short; else he looks from the path
    viewDist: 3.5, // where he stands: this far from its middle, on the side he comes from
    sayRange: 12, // his words reach a player this near him, once a visit
    lookSeconds: 30, // at home and free, how often he thinks about going
    puffSeen: 48, // no path there: he comes in a puff only when somebody is this near it to see him
    spareTicks: 200, // the walk from home only when he'll be back this long before work, or bed
  },
  // Mega TNT (0.1.335; world/megaTntRules.js, megaTnt.js): Tim's gift at 100 friendship. Austin: "10x the blast
  // radius of normal TNT" (TNT's is 4) and, 2026-11-19, a 20 s fuse. The rest is ours, his to change.
  megaTnt: {
    radius: 40, // 10 x TNT's 4: the crater's ball, and the game's blast (which hurts out to twice this)
    fuse: 400, // ticks: 20 s, lit by hand, redstone or fire
    chainFuse: [10, 30], // ticks, set off by another blast (as TNT's 0.5 to 1.5 s)
    lateTicks: 60, // the last 3 s it flashes fast
    columnsPerStep: 25, // the crater's columns cut in one step of its job (it takes about a second)
    findSlice: 8, // layers of the ball looked through in a step for chests and TNT
    smoke: 14, // big explosion puffs spread through the ball
    shake: 0.9, // camera shake for players within shakeReach
    shakeReach: 96,
    glintChance: 0.35, // the unlit block: a green glint rises off it, about once in 3 of its half-second ticks
  },
  // Ash's shop and pieces (0.1.304; residents/ashRules.js, ashShop.js, equipment/ashWear.js). Austin's spec leaves the
  // prices, the Speed and Haste levels and the Wither Star's limits open: these are ours, his to change.
  // 0.1.357 (Austin's NPC #30, Mirium's Daily Shop; residents/miriumRules.js). His: 10 listings, 6 Common, a 50% roll
  // for 2 Rare, a 10% roll for 2 Legendary; friendship 40, 60, 80 and 100 each raise the odds; 20% off at 100. Ours,
  // his to change: how much each step raises them, how many of a listing one player may buy a day, the pool and
  // its prices (data/miriumPool.js, every item in the game).
  // 0.1.366 Austin the resident's Prank Cam and VR Headset (equipment/camRules.js). All ours: his notes give no numbers.
  // range: how far from a cam the headset shows it (the game only draws the world near the player); slack: how far past
  // that a view lasts; lensHeight: the lens above the block's floor.
  prankCam: { range: 64, slack: 4, lensHeight: 0.7 },
  // 0.1.368: the StreamerPro (equipment/streamerRules.js). A beat is beatTicks; range: how far the stream sees; score:
  // what each thing round the streamer is worth; the live audience a score draws is basePerScore a point plus a share
  // of the following (pullPerScore a point, pullMax at most); viewers join and leave by those rates a beat; followRate
  // of the viewers follow each beat; a beat earns coinsPerRoot x the square root of the viewers; donate: the chance a
  // beat, and the size; goal: the live audience to reach; sayBeats: beats between chat reports; keep: rows
  // the Stream Reviewer holds; lowHealth: "nearly dead".
  streamer: {
    beatTicks: 100, range: 12, lowHealth: 6, sayBeats: 4, keep: 10, goal: 1000000,
    basePerScore: 10, pullPerScore: 0.01, pullMax: 0.5, joinRate: 0.3, leaveRate: 0.15, followRate: 0.01, coinsPerRoot: 0.05,
    donate: { minViewers: 10, chance: 0.03, chancePerViewer: 0.00001, chanceMax: 0.12, min: 5, perRoot: 0.2, scoreHalf: 30, wildScore: 20 },
    score: { animal: 1, animalsMax: 5, dangerous: 4, dangerousMax: 3, inExhibit: 15, hostile: 3, hostilesMax: 5, boss: 25, hurt: 10, low: 8, far: 6, riding: 4, host: 5 },
  },
  // 0.1.374: Zach's show with the player (residents/concertRules.js). rings: where the audience stands (n spots, r
  // blocks out); guests: the row of guests behind the residents; minNotes: Guitar notes that make it a show; coins: what
  // the park is paid when the player calls it done; cheerEvery: notes between cheers; leash: walking this far ends it.
  concert: {
    rings: [{ r: 4, n: 12 }, { r: 5.5, n: 16, turn: 0.2 }, { r: 7, n: 20 }, { r: 8.5, n: 24, turn: 0.13 }],
    guests: 10, minNotes: 16, coins: 500, cheerEvery: 8, leash: 32,
  },
  // 0.1.373: Zach's Guitar (equipment/guitarRules.js): how loud a note is, and the ticks between two note changes.
  guitar: { volume: 2, changeTicks: 4 },
  // 0.1.372: hugging (residents/hugRules.js). cooldown: ticks between a player's hugs; songTicks: how long a hugged
  // warden's song runs before another hug starts it again (the song is about 3 and a half minutes).
  // 0.1.381: the rabbits' contest realm (contest/realmRules.js): the stadium's middle (standing height), the portal as the
  // sea portal's (4 seconds, a frame 2 by 3 inside or bigger), a player this far under the field is put back on it
  // 0.1.395: Silex, Amanda's planet (world/silexRules.js). origin: its middle and top in its own dimension; r: how far
  // the rock reaches; deep: how thick it is in the middle; rim, rimDrop: the ground sinking toward the edge; crust: the
  // grey rock over the quartzite; holeFloor: how deep the holes are dug; tunnel, tunnelHigh: a tunnel's half width and
  // height; ticks, creativeTicks, frame: the portal, as the contest's; voidY: fallen this far under the top, a traveller
  // is set back at the way in; columnsPerTick: the pace of the one build.
  silex: { origin: { x: 0, y: 80, z: 0 }, r: 56, deep: 36, rim: 12, rimDrop: 7, crust: 3, holeFloor: 11, tunnel: 1.8, tunnelHigh: 4, ticks: 80, creativeTicks: 1, frame: { max: 21, minWidth: 2, minHeight: 3 }, voidY: -70, columnsPerTick: 48,
    // 0.1.396: the Drill Beak Rhynos (world/rhynoRules.js). count: the herd, one to a hole; perDay: how many come out of
    // the tunnels a day once some are gone; apart: no new one this close to another; alongRange: how near a rhyno on a
    // lead or a tamed one must be to go through the portal with a traveller; stoneRange: one following held stone;
    // setDown: how far from the traveller they are set down; drillRange, drillChance, drillTicks: a wild one this near
    // a player, standing still on rock, drills at it this often a second, for this long.
    rhynos: { count: 6, perDay: 2, apart: 10, alongRange: 12, stoneRange: 8, setDown: 3.5, drillRange: 32, drillChance: 0.12, drillTicks: 60,
      // 0.1.397: a ridden one drilling (rhynoRules.js drillCells). wide, high: the opening it cuts; from, reach: how far
      // ahead of its feet the cut starts and how deep it goes; slope, steep: how far down (or up) the rider must look to
      // cut a step lower (or higher), and to cut straight down; drillEvery: ticks between cuts; drillShow: how long the
      // beak spins after one.
      wide: 3, high: 3, from: 2, reach: 3, slope: 0.3, steep: 0.85, drillEvery: 4, drillShow: 12 } },
  // 0.1.407: Don L.'s Sports dimension (sports/hubRules.js). origin: the middle of the clubhouse's floor; ticks: how long
  // a traveller stands in the portal; frame: the sizes a frame of Stripped Oak Wood may be (its inside); voidY: this far
  // under the floor a faller is set back on the dais; batchesPerTick: how fast the hall is built; tellEvery: ticks
  // between reminders of how the frame stands.
  sports: { origin: { x: 0, y: 64, z: 0 }, ticks: 80, creativeTicks: 1, frame: { max: 21, minWidth: 2, minHeight: 3 }, voidY: -12, batchesPerTick: 2, tellEvery: 100 },
  contest: {
    origin: { x: 0, y: 64, z: 0 }, ticks: 80, creativeTicks: 1, frame: { max: 21, minWidth: 2, minHeight: 3 }, voidY: -12, boxesPerTick: 6,
    blocks: 20, crowd: 32, kingName: "The Rabbit Queen", // 0.1.390 (Austin, 29 Nov: "The rabbit king should be the rabbit queen, and she should be a girl")
    // 0.1.384, stage 3 (contest/huntRules.js): a new hunter `every` seconds, who may tag from `grace` seconds after
    // being picked; the others run at `runner` blocks a second and hunt at `hunter` (a sprinting player does 5.6), and
    // flee a hunter within `flee` blocks; `reach` is the player's tag, `reachOther` an other's.
    hunt: {
      every: 15, grace: 2, countdown: 5, runner: 3.6, hunter: 4.6, flee: 12, reach: 1.6, reachOther: 1.3,
      // 0.1.385: a hunter leaps onto what its prey stands on, from `leapRange` blocks across and up to `leapHigh` up,
      // in `leapTicks`, rising `leapPeak` over the straight line, and not again for `leapCooldown` seconds
      leapRange: 8, leapHigh: 13, leapTicks: 10, leapPeak: 1.5, leapCooldown: 2,
      // 0.1.390: a runner hops up onto what is in its way, up to `hopHigh` blocks, and not again for `hopCooldown` seconds
      hopHigh: 6, hopCooldown: 1.5,
      lines: {
        kingStage3: "The final is the Rabbit Hunt!\n\nYou and 19 of my rabbits. When the horn blows, one of you is picked as the hunter. The hunter tags, everyone else keeps away. Tagged, and you are out. A new hunter is picked every {every} seconds, and it can be you.\n\nBe the last one standing and you are the champion.",
        rules: "The final, the Rabbit Hunt! You and {others} rabbits. A new hunter every {every} seconds. Last one standing wins. To the start line!",
        won: "THE LAST ONE STANDING! We have a champion! Come to the podium, champion, and claim your prize!",
        lost: "Tagged! You are out of the contest, challenger. So close! Carrot can get you another ticket.",
        podium: "Champion! Step up on the gold podium to claim your prize.",
        podiumFull: "Your prize is ready, champion, but something is standing on the podium. Take it away first.",
        prize: "For our champion: a diamond-coated shulker box, with 27 stacks of Diamond Carrots inside. Congratulations!",
        welcome: "The whole society congratulates you. You are welcome back anytime!",
      },
    },
    // 0.1.383, stage 2 (contest/tagRules.js): `seconds` of tag, `need` rabbits to qualify, `rabbits` loose at a time,
    // `reach` blocks from a rabbit catches it.
    tag: {
      seconds: 90, need: 30, rabbits: 14, countdown: 5, reach: 1.6, warnAt: [60, 30, 10], // 0.1.390: 90 seconds, was 120 (Austin, 29 Nov: "take off 30 seconds in the bunny collection stage")
      // 0.1.390: the rabbits hop about the course: a look every 4 ticks, `chance` of a hop then (`near` with the player
      // within `scare` blocks), to a perch within `range` blocks across, at most `high` up, taking `ticks`
      // 0.1.391: a hop is a real jump (one push), `clear` blocks over the higher end, and the rabbit is left alone for
      // `rest` ticks after it lands; one that stays off the field `lostTicks` is taken away and another let out
      hop: { chance: 0.07, near: 0.3, scare: 6, range: 7, high: 3, top: 9, clear: 0.8, rest: 10, lostTicks: 100 },
      // // 0.1.385: 15 to qualify, was 8 (Austin: "Players should also have to collect more rabbits")
      lines: {
        kingStage2: "Stage 2 is Tag!\n\nRabbits will be let loose on the course. You have {seconds} seconds to catch as many as you can. Run into a rabbit to catch it. Catch {need} or more and you qualify for the final.\n\nToo few and you are out of the contest.",
        rules: "Stage 2, Tag! {seconds} seconds. Catch {need} rabbits or more. To the start line!",
        won: "What a chase! You qualify for the final, the Rabbit Hunt! Catch your breath, then come and tell me when you are ready. Do not leave the stadium, or you are out.",
        lost: "Not enough rabbits, challenger. You are out of the contest. Carrot can get you another ticket.",
      },
    },
    // 0.1.382, stage 1 (contest/raceRules.js): `seconds` to touch every flag, `countdown` seconds before the horn,
    // `reach` blocks from a flag counts as touching it, `warnAt` seconds left that are called out in chat.
    race: {
      seconds: 75, countdown: 5, reach: 1.8, warnAt: [60, 30, 10], // 0.1.388: 75, was 90; stage 2 needs 30 rabbits, was 15 (Austin, 26 Nov: "still way too easy. Let's lower the time by 15 seconds on the first stage, and raise bunnies needed to 30 on the second stage")
      lines: {
        kingEnter: "A ticket! Then hear the rules, challenger.\n\nStage 1 is the Parkour Race. {flags} flags come up on the course, one at a time. Touch them all in {seconds} seconds and you qualify for stage 2.\n\nLose a stage and you are out of the contest. Only Carrot can get you another ticket.",
        rules: "Stage 1, the Parkour Race! {flags} flags, one at a time, {seconds} seconds. To the start line!",
        kingRun: "Why are you talking to me? Run, challenger, run!",
        kingBusy: "A contest is under way. Wait for it to end.",
        won: "All the flags! You qualify for stage 2! Catch your breath, then come and tell me when you are ready. Do not leave the stadium, or you are out.",
        lost: "Time! You are out of the contest, challenger. No ticket, no entry. Carrot can get you another.",
        left: "You left the field. You are out of the contest. Carrot can get you another ticket.",
      },
    },
    lines: {
      kingNoTicket: "Welcome to our society, stranger. The contest is for ticket holders. You must have a ticket to enter.",
      crowd: ["Hop hop hop!", "Best seats in the stadium!", "I never miss a contest.", "Who let you in? Oh, a friend of Carrot's!", "Shh. This is a secret society.", "Have you seen the queen's crown? Solid carrot. I mean gold."],
    },
  },
  // 0.1.379: Carrot among the rabbits (residents/hopRules.js): by day (ticks of the day), in an exhibit with at least
  // `minLand` cells of ground; a hop takes `hopTicks` and rises `height` blocks, a rest between hops `rest` ticks
  hop: { from: 1000, to: 11000, minLand: 6, seeRange: 14, hopTicks: 8, height: 0.9, rest: [10, 40], reach: { min: 1.5, max: 4 } },
  // 0.1.398: Teddy's speeches in the town (residents/speechRules.js): by day (ticks of the day); `out` steps off his
  // doorstep and `gateClear` short of the zoo's gate along his path, else `step` blocks out from his door; a noise every
  // `gap` ticks at `pitch`, heard `hear` blocks off; a chat line every `lineEvery` ticks to players within `sayRange`
  speech: { from: 1000, to: 11000, out: 3, gateClear: 8, step: 2, gap: [25, 70], pitch: [0.75, 0.95], volume: 1, hear: 24, sayRange: 12, lineFirst: 100, lineEvery: 500, turn: 12 },
  // 0.1.399: Teddy's white house (residents/whiteHouseRules.js). A house the player builds is counted `reach` blocks
  // round its lectern (`below` under it, `above` over it); `path`: bricks in a row that make a path; lecterns are
  // looked for `look` blocks round a player, the nearest `lecterns` of them, every `every` ticks; Teddy sets
  // `perTick` blocks a tick
  whiteHouse: { reach: 16, below: 4, above: 16, path: 6, look: 12, lecterns: 2, every: 100, perTick: 40 },
  // 0.1.400: the election (residents/electionRules.js): the campaign begins at `members` unlocked neighbours (or
  // Teddy's talk at 50); the polls stay open `days` dawns; a neighbour's chance of voting Teddy moves from a half by
  // (Teddy's friendship - Sheila's) / (2 x swing), never under `floor` or over 1 - floor; the president is at the
  // white house from `from` to `to` (ticks of the day)
  election: { members: 20, days: 1, swing: 100, floor: 0.15, from: 1000, to: 11000 },
  // 0.1.401: Carrie (residents/carrieRules.js). lantern: night vision for `ticks` while held; compass: ore looked for
  // `range` blocks round, the nearest `kinds` kinds told; walk: `count` followers within `near` of the player, the
  // player within `gateReach` of a zoo entrance, between `from` and `to` (ticks of the day); whistle: the nearest `max`
  // within `range` (near enough to walk straight to the player: residents.follow.startReach and a little)
  carrie: { lantern: { ticks: 320 }, compass: { range: 16, kinds: 3 }, walk: { count: 3, near: 12, gateReach: 12, from: 12000, to: 13000 }, whistle: { range: 8, max: 6 } },
  // 0.1.402: the residents' trinkets (data/trinkets.js): a held one's effect is renewed every second for heldTicks
  trinkets: { heldTicks: 320 },
  hug: { cooldown: 20, hearts: 5, volume: 1, songTicks: 4400 },
  // 0.1.371: Zach's Redstone Noise Maker (equipment/noiseRules.js): how loud a call is, and its pitch range.
  noiseMaker: { volume: 1.5, pitch: [0.9, 1.1] },
  // 0.1.370: Zach's nights singing on the zoo paths (residents/buskRules.js). from, to: the night on the day's clock;
  // stay: ticks at a spot; hop: how far the next spot is, and the tries to find one; songTicks: from one start of his
  // song to the next (the recording is 10.5 s); hear: players this near get the song, the case and his lines; crowd:
  // guests this near may tip each beat; pull: how much harder his spot draws the park's guests than another spot;
  // Friday nights: fridayPull x the draw, fridayTips x the tips; chicken: his only ware (5 hunger bars = 10 points).
  busk: {
    from: 13000, to: 23000, stay: 3600, beat: 100, songTicks: 280, volume: 1, hear: 32, sayRange: 16, lineEvery: 900, tipSayEvery: 400,
    crowd: 7, walkSpeed: 0.11, searchPerTick: 200, pull: 6, fridayPull: 2, fridayTips: 2, showPull: 20,
    hop: { min: 12, max: 48 },
    stand: { ahead: 1.3, side: 0.9 }, caseAhead: 1.6, stallSide: 2.2,
    tip: { chance: 0.12, min: 1, max: 4, maxGuests: 12 },
    chicken: { price: 20, bars: 5 },
  },
  // 0.1.367: Austin the resident's stream in the crocodile exhibit (residents/streamRules.js). beats: ticks from the
  // start (made, end: from when he runs); stepIn: how far in he stands; crocs: how many come; close: how near one gets
  // before he runs, between chaseMin and chaseMax ticks after the steak; snapAt: where a lured crocodile stops and
  // snaps; lureTicks: a lure never lasts longer; loadWait: ticks waited for the exhibit; linger: he stays by it after;
  // cam: the shots; gateFrom..gateTo: banned, the hours he is at the gate; heckleTicks between his lines there.
  // 0.1.369: read: how long a line stays up (ticks: base + perChar a letter, min..max); arrive: how near the way in
  // the player comes for the scene to start; noWait: after a No he starts without them after this long; grace: how
  // long the dropped steak holds the crocodiles while the player escapes; escapeMax: the escape ends anyway; hintTicks
  // between reminders of the way; trail: how he walks behind the player (residents/showRules.js); cam.angles: where a
  // shot is tried from, best first.
  stream: {
    read: { base: 50, perChar: 1.5, min: 80, max: 220 },
    arrive: 7, noWait: 1800, grace: 300, escapeMax: 1800, hintTicks: 400, trail: { step: 0.4, gap: 6, maxFans: 1 },
    stepIn: 4, crocs: 3, close: 3.2, chaseMin: 100, chaseMax: 260, snapAt: 2.4, lureTicks: 900, loadWait: 300, linger: 600,
    cam: { side: 7, followTicks: 20, angles: [0, 35, -35, 70, -70, 110, -110, 150, -150, 180] },
    gateFrom: 500, gateTo: 12000, heckleTicks: 500, sayRange: 16,
  },
  mirium: {
    at: [0, 40, 60, 80, 100], // friendship steps
    rare: [0.5, 0.55, 0.6, 0.65, 0.7], // the chance of the day's two Rare listings at each step
    legendary: [0.1, 0.13, 0.16, 0.2, 0.25], // and of the two Legendary ones
    discountAt: 100,
    discount: 0.2,
    stock: { common: 3, rare: 1, legendary: 1 }, // of one listing, for each player, each day
    lowBalance: 100, // under this many coins she frets on her Banking page
    ledgerLines: 8, // the latest transactions her Banking page shows
  },
  ashShop: {
    price: { warped_wood_sombrero: 200, shroomlight_necklace: 350, ghast_js: 500, blaze_gauntlets: 650, nether_wart_baseball_hat: 300, crying_obsidian_necklace: 900, soul_shoes: 1100, warped_gauntlets: 1300, wither_star_necklace: 2000 },
    ticks: 60, // an effect is given for this long and topped up while the piece is worn: gone within 3 s of taking it off
    level: { slow_falling: 0, fire_resistance: 0, speed: 0, haste: 0, resistance: 0 }, // 0 = level I (0.1.328: resistance, a Crying Obsidian Necklace on a chestplate)
    glow: 9, // the Shroomlight Necklace's light level (a torch is 14)
    starCap: 20, // the most damage the Wither Star Necklace keeps (10 hearts)
  },
  void: {
    totems: {
      consume: true, // a totem is used up by its journey (never in creative)
      reach: 4, // a safe spot is looked for this far across from the place it goes to,
      up: 4, // this far above it
      down: 4, // and this far below
      bedNear: 2, // a bed (or a respawn anchor) within this of the spawn point: it is still there
      portalNear: 2, // a portal block within this of a remembered portal: it is still standing
      portalApart: 6, // portal blocks nearer than this are one portal
      portalsKept: 64, // the most portals remembered (the oldest forgotten first)
      portalTries: 4, // how many remembered portals one use looks at
      load: 24, // blocks round the place loaded BEFORE anyone moves (Austin, 15 Nov: "load the area you are teleporting to before the teleport"), while a safe spot is found
      hold: 100, // ticks the place is kept loaded after the journey, till the traveller's own chunks hold it
      loadWait: 30, // looks (2 ticks apart) for the place to load before giving up
    },
    // Chasm's trips to the End (0.1.293, residents.js endTrip). The spec: he "occasionally disappears to the End
    // dimension to conduct research, later returning to his ordinary routine"; how often and how long are ours.
    trips: {
      chance: 0.25, // of a trip on a day he visits the zoo
      afterMin: 60, // seconds into the visit before he goes: at least
      afterMax: 240, // and at most
      awayMin: 240, // seconds he is gone: at least
      awayMax: 480, // and at most; then he is at home again
    },
    // The Volatile Pump (0.1.292, residents/pump.js). The spec: one essence every 120 seconds of loaded running, one
    // pump a player, only in the End. What it left open is ours, Austin's to change: it keeps up to a stack inside
    // and stops when full; no fuel; only its owner empties or breaks it.
    pump: {
      seconds: 120, // of loaded running for one Volatile Void Essence (the spec)
      cap: 64, // the most it holds; full, it stands still
      every: 20, // ticks between looks at the pumps
    },
  },
  // ZooCraft's fishing rods (0.1.269, fishing/rodRules.js and rods.js): the game's own rod's numbers. The wiki's where
  // it has them for Bedrock (research/rods.md); the cast measured from the game's rod on Mojang's server (12 Nov).
  rods: {
    // the bobber's flight as one projectile: leaves `below` under the player's head location (which the game puts 1.52
    // over the feet) and `ahead` in front, at `speed` along the look (less `drop` down); then each tick it moves, keeps
    // `inertia` of its speed and loses `gravity` up
    cast: { speed: 2.392, inertia: 0.911, gravity: 0.1656, drop: 0.074, below: 0.28, ahead: 0.15, pitchMin: 0.33, pitchMax: 0.5 },
    // in water: rises to `surface` above the top water block's floor, a `rise` share of the way each tick, and slides
    // a `slide` share of the way each tick to its rest (fishing/rodRules.js restPoint: `rest` times its last tick's
    // move on from where it came down), for `ticks`; then it waits
    // (0.1.288: never more than riseMax a tick, and settled only within `near` of the top, or after ticksMax)
    float: { surface: 0.95, rise: 0.2, riseMax: 0.12, near: 0.05, rest: 2.4, slide: 0.35, ticks: 20, ticksMax: 300 },
    // ticks to a fish: min to max, less perLure a level of Lure; in rain one tick in four counts 2 (rainSpeed), under a
    // roof one in two counts nothing (roofSlow)
    wait: { min: 100, max: 600, perLure: 100, rainSpeed: 0.25, roofSlow: 0.5 },
    approach: { min: 20, max: 80 }, // ticks the fish's ripples take coming in
    // 0.1.289: fish swimming within `radius` of the bobber bring the bite sooner: each one counts `per` more of every
    // tick of the wait, up to `max` of them (two fish: twice as fast); looked for every `every` ticks
    fishNear: { radius: 6, per: 0.5, max: 2, every: 20 },
    window: 10, // ticks to reel in once it bites (the game's half second on Bedrock)
    splashChance: 0.01, // a tick, while it waits: a little splash near the bobber
    // the catch's kinds: weight + quality x Luck of the Sea (the game's fishing table)
    weights: { junk: 10, treasure: 5, fish: 85 },
    quality: { junk: -2, treasure: 2, fish: -1 },
    wear: { catch: 1, block: 2, entity: 5, none: 0 }, // durability a reel costs
    xp: { min: 1, max: 6 },
    mendPerXp: 2, // Mending: durability back for a point of XP
    lineBreak: 32, // blocks from the player the line snaps (times the rod's reach)
    flyMax: 200, // ticks a bobber may fly before it's given up (into the void)
    // a catch thrown to the player: a tick a block (min to max) to land aimUp over their feet; the game's items fall
    // `gravity` and keep `drag` of their speed each tick (measured)
    toss: { perBlock: 1, min: 8, max: 20, aimUp: 0.6, gravity: 0.04, drag: 0.98 },
    pull: 0.1, // a hooked mob pulled this share of the way to the player
    // the rod's tip for the line's end, from the eyes: ahead, to the right and UP, in the view's own frame (0.1.287:
    // the top of the held rod as the player sees it, measured on a screenshot; before, a spot low by the hand)
    tip: { ahead: 1, right: 0.332, up: 0.342, step: 0.02 },
    tipLong: { ahead: 1, right: 0.312, up: 0.396, step: 0.02 }, // the longer rods (Deep Sea, Mythical)
    // 0.1.273: in first person the line's rod end is placed on the player's own screen (RP fishing_bobber.entity.json),
    // from the camera, which sits `eye` over the head location the server reads; it is trusted while it is within
    // `near` blocks of the server's tip, and not past `far` (third person, other players)
    screenTip: { eye: 0.1, near: 1.0, far: 2.5 },
    useGap: 5, // ticks: a held button's repeats don't cast and reel at once
    maxLine: 64, // 0.1.271: the line goes past lineBreak x reach, and never past this (a Deep Sea cast stays near)
    // 0.1.286 the Mythical Fishing Rod (fishing/rodRules.js): the books' share of the game's fishing treasure (its
    // table: 6 of 31), the share of that rod's fish that are Saturaters, and its magnet's pull on the bobber
    // (blocks a tick: `start`, `gain` more each tick, at most `max`; home within `arrive` of the rod's tip)
    bookShare: 6 / 31,
    saturater: 0.05,
    magnet: { start: 0.3, gain: 0.25, max: 3, arrive: 0.7, maxTicks: 60, sparks: 3 },
    // 0.1.271 tackle (fishing/tackleBox.js; our numbers, Austin's to change): what a lure on a rod adds, in levels of
    // Lure (bites sooner) and of Luck of the Sea (rarer catches)
    lures: { spoon: { lure: 1, luck: 0 }, spinnerbait: { lure: 0, luck: 1 }, worm: { lure: 0.5, luck: 0.5 } },
    // what the Tackle Box makes each lure from (one lure each time)
    make: {
      "zoocraft:spoon": [["minecraft:iron_nugget", 2], ["minecraft:gold_nugget", 1]],
      "zoocraft:spinnerbait": [["minecraft:iron_nugget", 1], ["minecraft:gold_nugget", 1], ["minecraft:string", 2]],
      "zoocraft:artificial_worm": [["minecraft:slime_ball", 1], ["minecraft:pink_dye", 1]],
    },
    // Jack sells them on his menu from this friendship tier (2: Friend), for the park's Zoo Coins
    // 0.1.281: and a spare Steel Rod, once he has given you his (at 100 friendship; nothing crafts one)
    shop: { tier: 2, price: { "zoocraft:spoon": 150, "zoocraft:spinnerbait": 150, "zoocraft:artificial_worm": 100, "zoocraft:steel_rod": 400 } },
  },
  // The sea portal and the fishing dimension (0.1.272, fishing/portalRules.js, portal.js, islandRules.js, islands.js).
  // The islands' layout (where, what kind, how big) is islandRules.js LAYOUT2 (0.1.279, the closer sky; LAYOUT, the
  // first sky, for the islands it already built), never to change once worlds have it.
  // The Void Dragon (0.1.318; world/voidDragonRules.js). Austin's: eyes three times, 3 seconds of blindness, the phases at
  // 50%, 25% and 10%. Approved by Austin on 17 Nov 2026 (his to change): 1,500 health, bite 30, crimson fire 6 per half
  // second, island firestorm 8 per second, purple beam 24, black fireball 30. The rest (reaches, timings, flight) is ours.
  voidDragon: {
    health: 1500,
    eyeMultiplier: 3,
    phases: { voidFire: 0.5, white: 0.25, transform: 0.1 },
    bite: { damage: 30, reach: 4.5, cooldown: 60, blindness: 60, knock: { h: 2.2, v: -1.2 } }, // ticks; the knock is one blow, down and away
    fire: { damage: 6, every: 10, range: 22, cos: 0.9, ticks: 70 },
    firestorm: { damage: 8, tick: 20, every: 900, warn: 50, ticks: 160, height: 5 }, // every: ticks between storms; height: how far over the ground it burns
    beam: { damage: 24, chance: 0.5, charge: 40, ticks: 30, range: 56, width: 1.8 },
    fireball: { damage: 30, chance: 0.5, charge: 30, speed: 1.1, life: 100, radius: 4.5 },
    fly: { speed: 0.75, accel: 0.03, turn: 6, radius: 38, height: 26, swing: 9, points: 12, circle: [120, 220] },
    // 0.1.333: its health bar (Austin: "always up" in the void, wherever it is). `range` is the carrier's hud_range
    // (BP entities/void_dragon_bar.json), `below` how far under each player it rides (out of reach of a hand or a look),
    // `save` the least ticks between writing its health down.
    bar: { range: 16, below: 6, save: 20 },
  },
  // Darian's quest (0.1.317; residents/beefRules.js). 64 Raw Beef and two days are Austin's; the reach is ours.
  darian: {
    wand: { range: 24, cooldown: 200, freeze: 100 }, // 0.1.320, ticks: 5 seconds held is Austin's spec; 24 blocks and 10 seconds he approved (17 Nov 2026)
    melder: { time: 400, solute: 1, foundRange: 24 }, // 0.1.322: ticks a melding takes (a brewing stand's 20 seconds; Austin: "It should take time like a brewing stand"), bottles of Melding Solute each uses
    beef: { count: 64, reach: 16, waitDays: 2 }, // reach: how near the lit Void Portal the Giant Beef must hang, in blocks
  },
  // 0.1.330: the advanced potions (residents/potionRules.js, potions.js). Austin's: the three effects, "500%" growth;
  // the rest ours (suggestions from 588).
  potions: {
    says: {
      explosion: "every sting of the poison sets off a blast near you. The blasts break blocks and hurt others, never you.",
      demeters_aura: "crops and plants near you grow five times as fast.",
      archers_tempo: "your bows draw twice as fast.",
      one_with_rabbits: "you jump and run like a rabbit: Jump Boost III and Speed III.",
      dragon_shape: "you are a small dragon. Look where you want to fly and move; jump to climb. Swing your arm to breathe blue fire. Sneak to turn back early.",
    },
    // power 4 is TNT's; set off 3 to 5 blocks away on the level, half a block up (so the blast takes the ground round you)
    explosion: { power: 4, minDistance: 3, maxDistance: 5, up: 0.5 },
    // reach round the drinker, `times` as fast as the game (Austin's 500%), plants re-found every few seconds or when
    // the drinker moves. `base`: the game's own growth steps a second for one plant, measured on the game's server
    // (bt330m, randomtickspeed 1): by crop, and by kind for the rest
    aura: { radius: 12, height: 4, times: 5, refindSeconds: 5, refindMoved: 4, maxPlants: 2000, base: BASE_RATES },
    // the game's bow is full at 20 ticks; under the potion half that. An arrow is never made more than `cap` times as fast
    tempo: { drawTimes: 0.5, gameFullTicks: 20, cap: 3 },
    // 0.1.331: the dragon shape (residents/shapeshift.js). Its speed is the entity's (zoocraft:shifted_dragon
    // flying_speed 0.065: about 14 blocks a second; the bench measured 12.2 at 0.055). Ours: a new dragon under a
    // player the game put off theirs (up to mountTries times, a try every half second); a press of sneak counts as
    // getting off for sneakTicks; Slow Falling for a player turned back in the air, till they land or fallSeconds pass.
    // The fire: each swing keeps it coming for `ticks` (0.1.333: hold the button), from the mouth (mouthAhead along the
    // look, mouthUp over the dragon's feet), puffs of the dragons' fire particle every `puffEvery` blocks along it in
    // `colour`, a roar every soundEvery ticks; it burns at most `most` creatures within `range` blocks and `cone` degrees
    // of the look (or `width` of its line), each for `damage` (as magic) and `burnSeconds` alight, once every
    // `burnEvery` ticks (residents/shapeshiftRules.js burns says which). 0.1.333 (Austin: "reach much farther", "does
    // not do damage"): 20 blocks (was 6), the Crimson Dragon's own 6 a half second (was 3 a swing).
    shape: {
      mountTries: 10, sneakTicks: 6, fallSeconds: 60,
      breath: { ticks: 20, burnEvery: 10, range: 20, cone: 12, width: 1.2, most: 8, damage: 6, burnSeconds: 4, mouthAhead: 1.5, mouthUp: 0.4, puffEvery: 3, soundEvery: 10, colour: { r: 0.3, g: 0.62, b: 1.0 } },
      words: { ended: "Your dragon shape has worn off.", sneak: "You let go of the dragon shape and are yourself again.", giveup: "The dragon shape slipped away.", first: "Damien and Darian will want to hear how it went.",
        // 0.1.334 (Austin: "you cannot shapeshift with armor on"; "all armor cannot be worn or equipped while in dragon form")
        armor: "You cannot shapeshift with armor on.", armorWhere: "Take off what is on your %s first.",
        noArmor: "A dragon cannot wear armor, so it is back in your inventory.", armorEnd: "A dragon cannot wear armor, so you are yourself again.", noEquip: "A dragon cannot wear armor." },
    },
    // 0.1.332: Damien's Wand (residents/timeWand.js). A zap a `cooldown` apart at most; while time is stopped, each
    // player's effects are looked at every `every` ticks and put back to their time, never held at less than `least`
    // ticks (so a look never comes too late); the game's endless effects (and any over `most`) need nothing.
    timeWand: {
      cooldown: 20, every: 10, least: 40, most: 100000000,
      words: { stop: "Time stops for your potion effects. They last until you zap yourself again.", start: "Time runs again for your potion effects." },
    },
  },
  // The Void Portal (0.1.316; world/voidPortalRules.js). Austin's spec: 25 by 25, End Stone, lit by an Ender Flame.
  voidPortal: {
    ticks: 80, // standing in the portal this long takes a player through (the Nether portal's 4 seconds)
    creativeTicks: 1, // at once in creative
    frame: { max: 25, sizes: [23, 25] }, // its inside: 23 (25 by 25 measured outside, as the Nether's frames are) or 25
  },
  fishingSky: {
    scale: 8, // Overworld blocks to one in the fishing dimension, as the Nether
    ticks: 80, // standing in a portal this long takes a player through (the Nether portal's 4 seconds)
    creativeTicks: 1, // at once in creative
    frame: { max: 21, minWidth: 2, minHeight: 3 }, // the inside of a frame: the Nether's sizes
    buildReach: 160, // islands within this many blocks of a player in the dimension get built (0.1.280: the huge ones too)
    voidY: -40, // a player below this in the dimension is caught and taken back (the void starts under -64)
  },
};
