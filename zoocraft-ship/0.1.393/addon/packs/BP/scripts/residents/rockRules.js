// Amanda the work-from-home geologist (0.1.392, her character pass; Austin, 29 Nov: "she will look at rocks/stones you
// give her to see if she can find anything cool in them, for the cost of the block ... It has to be the natural form
// of stones, so cobblestone doesnt work. Stone should have 1% chance of legendary loot, 4% chance of rare loot, 10%
// chance of uncommon loot, 85% chance ... Fire quartz shards is a legendary loot ... The new rare loot can be crude
// oil ... The new uncommon item can be fossil pieces ... The common item you can get is crumbled rock ... No more than
// 4 in each category", and "Diamond ore should be the best chance for legendary with a 50% chance"). Stone's odds and
// diamond ore's are his; the scale between them is ours. No engine calls here.

export const GEOLOGIST = "amanda";
export const CATEGORIES = ["legendary", "rare", "uncommon", "common"];

/** The scale: for each grade of rock, the chance in a hundred of a legendary, a rare and an uncommon find (the rest is common). */
export const GRADES = {
  stone: { name: "plain stone", legendary: 1, rare: 4, uncommon: 10 }, // Austin's
  deep: { name: "deep or rarer rock", legendary: 2, rare: 6, uncommon: 14 },
  ore1: { name: "coal or copper ore", legendary: 4, rare: 10, uncommon: 20 },
  ore2: { name: "iron, redstone, lapis or quartz ore", legendary: 8, rare: 15, uncommon: 25 },
  ore3: { name: "gold ore", legendary: 15, rare: 20, uncommon: 25 },
  ore4: { name: "emerald ore", legendary: 30, rare: 25, uncommon: 20 },
  ore5: { name: "diamond ore", legendary: 50, rare: 25, uncommon: 15 }, // Austin's: the best there is
};

const m = (ids, grade) => ids.map((id) => [`minecraft:${id}`, grade]);
/** Every rock she looks at, and its grade: natural stone and ore only, never cobblestone or anything cut or polished. */
export const ROCKS = new Map([
  ...m(["stone", "granite", "diorite", "andesite", "sandstone", "red_sandstone", "netherrack"], "stone"),
  ...m(["deepslate", "tuff", "calcite", "basalt", "blackstone", "dripstone_block", "end_stone"], "deep"),
  ...m(["coal_ore", "deepslate_coal_ore", "copper_ore", "deepslate_copper_ore"], "ore1"),
  ...m(["iron_ore", "deepslate_iron_ore", "redstone_ore", "deepslate_redstone_ore", "lapis_ore", "deepslate_lapis_ore", "quartz_ore"], "ore2"),
  ...m(["gold_ore", "deepslate_gold_ore", "nether_gold_ore"], "ore3"),
  ...m(["emerald_ore", "deepslate_emerald_ore"], "ore4"),
  ...m(["diamond_ore", "deepslate_diamond_ore"], "ore5"),
]);
export const isRock = (typeId) => ROCKS.has(typeId);
export const gradeOf = (typeId) => GRADES[ROCKS.get(typeId)];

const DINOS = { trex: ["skull", "ribcage", "leg", "tail"], brachio: ["skull", "neck", "ribcage", "tail"], ptero: ["skull", "wing", "ribcage", "claw"] };
/** The twelve fossil pieces: four of each of the three dinosaurs. */
export const FOSSIL_PIECES = Object.entries(DINOS).flatMap(([d, parts]) => parts.map((p) => `zoocraft:fossil_${d}_${p}`));
export const CRUMBLED_ROCK = "zoocraft:crumbled_rock";
export const CRUDE_OIL = "zoocraft:crude_oil";
export const FIRE_QUARTZ = "zoocraft:fire_quartz_shard";
export const FIRE_QUARTZ_BLOCK = "zoocraft:fire_quartz_block";
export const FOSSIL = "fossil"; // one of the twelve pieces, each as likely as another

/** What she finds, by category: at most four things in each, `weight` out of the category's total. */
export const LOOT = {
  common: [{ id: CRUMBLED_ROCK, weight: 60 }, { id: "minecraft:gravel", weight: 20 }, { id: "minecraft:flint", weight: 12 }, { id: "minecraft:clay_ball", weight: 8 }],
  uncommon: [{ id: FOSSIL, weight: 50 }, { id: "minecraft:raw_copper", weight: 20 }, { id: "minecraft:raw_iron", weight: 20 }, { id: "minecraft:amethyst_shard", weight: 10 }],
  rare: [{ id: CRUDE_OIL, weight: 50 }, { id: "minecraft:raw_gold", weight: 20 }, { id: "minecraft:lapis_lazuli", weight: 15 }, { id: "minecraft:redstone", weight: 15 }],
  legendary: [{ id: FIRE_QUARTZ, weight: 60 }, { id: "minecraft:diamond", weight: 25 }, { id: "minecraft:emerald", weight: 15 }],
};
/** Everything of ours she can find (never for sale: a resident's finds). */
export const ROCK_ITEMS = [CRUMBLED_ROCK, CRUDE_OIL, FIRE_QUARTZ, FIRE_QUARTZ_BLOCK, ...FOSSIL_PIECES];

/** The category a roll (0 to 1) lands in for a grade: legendary first, then rare, uncommon, and common for the rest. */
export function categoryOf(grade, roll) {
  const x = roll * 100;
  if (x < grade.legendary) return "legendary";
  if (x < grade.legendary + grade.rare) return "rare";
  if (x < grade.legendary + grade.rare + grade.uncommon) return "uncommon";
  return "common";
}

/** The thing a roll (0 to 1) picks out of a category; `piece` (0 to 1) picks which fossil piece. */
export function pickLoot(category, roll, piece = 0) {
  const pool = LOOT[category];
  let x = roll * pool.reduce((a, b) => a + b.weight, 0);
  let got = pool[pool.length - 1];
  for (const entry of pool) {
    x -= entry.weight;
    if (x < 0) {
      got = entry;
      break;
    }
  }
  return got.id === FOSSIL ? FOSSIL_PIECES[Math.min(FOSSIL_PIECES.length - 1, Math.floor(piece * FOSSIL_PIECES.length))] : got.id;
}

/** One rock looked at: { category, id }. Undefined for anything that is not a natural stone or ore. */
export function examine(typeId, random = Math.random) {
  const grade = gradeOf(typeId);
  if (!grade) return undefined;
  const category = categoryOf(grade, random());
  return { category, id: pickLoot(category, random(), random()) };
}

/** `n` rocks of one kind looked at: [{ category, id, count }], the best category first. */
export function examineMany(typeId, n, random = Math.random) {
  const out = new Map();
  for (let i = 0; i < n; i++) {
    const f = examine(typeId, random);
    if (!f) return [];
    const o = out.get(f.id) ?? { category: f.category, id: f.id, count: 0 };
    o.count++;
    out.set(f.id, o);
  }
  return [...out.values()].sort((a, b) => CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category) || b.count - a.count);
}

/** The rocks among what someone carries ([{ id, count }] in inventory order, a kind once): [{ id, count, grade }]. */
export function rocksIn(carried) {
  const out = [];
  for (const c of carried) {
    if (!isRock(c.id)) continue;
    const o = out.find((x) => x.id === c.id);
    if (o) o.count += c.count;
    else out.push({ id: c.id, count: c.count, grade: gradeOf(c.id) });
  }
  return out;
}

export const COLOUR = { legendary: "§6", rare: "§b", uncommon: "§a", common: "§7" };
export const prettyName = (typeId) => {
  const s = String(typeId).split(":").pop().split("_");
  if (s[0] === "fossil") return `${{ trex: "Tyrannosaurus", brachio: "Brachiosaurus", ptero: "Pterodactyl" }[s[1]]} ${s[2]} fossil`;
  return s.join(" ");
};
/** The odds of a grade, as her menu shows them. */
export const oddsLine = (g) => `§6${g.legendary}% legendary§r, §b${g.rare}% rare§r, §a${g.uncommon}% uncommon§r, §7${100 - g.legendary - g.rare - g.uncommon}% common`;

/** What she says of the best thing in a batch. */
export const LINES = {
  none: "Bring me natural stone or ore and I'll crack it open for you. Not cobblestone, not polished: that has been handled already. I need it the way the ground made it.",
  legendary: ["Oh. OH. Do you know what this is? Hold it carefully!", "I have read about these. I never thought I would hold one.", "This goes in my notes. In capital letters."],
  rare: ["Now that is not something you see every day.", "Fascinating! The pressure it took to make this, you would not believe.", "Good rock. Very good rock."],
  uncommon: ["Ooh, look at that. See the layers?", "Something was hiding in there after all.", "Did you know this is older than every tree in the zoo?"],
  common: ["Mostly rubble, I'm afraid. That is geology: a lot of rock, a little treasure.", "Nothing special this time. Statistically, that is normal.", "Rock. Just rock. Still wonderful, in its way."],
};

// ---- 0.1.393: the complete fossils, and neighbours bringing her rocks of their own

/** The three complete fossils, by item: its standing skeleton, its name, the four pieces that make it. */
export const FOSSILS = Object.fromEntries(
  Object.entries(DINOS).map(([d, parts]) => [`zoocraft:fossil_${d}`, { item: `zoocraft:fossil_${d}`, display: `zoocraft:fossil_${d}_display`, name: `${{ trex: "Tyrannosaurus", brachio: "Brachiosaurus", ptero: "Pterodactyl" }[d]} Fossil`, pieces: parts.map((p) => `zoocraft:fossil_${d}_${p}`) }]),
);
export const FOSSIL_ITEMS = Object.keys(FOSSILS);
export const fossilOfDisplay = (typeId) => Object.values(FOSSILS).find((f) => f.display === typeId);
/** The way a fossil faces when set down: toward whoever set it down, squared to the nearest quarter turn. */
export const standYaw = (playerYaw) => {
  const y = Math.round((playerYaw + 180) / 90) * 90;
  return ((((y + 180) % 360) + 360) % 360) - 180;
};

// What neighbours pick up on their walks ("NPCs, and the player themselves"): mostly plain stone, an ore now and then.
export const VISIT_ROCKS = [
  { id: "minecraft:stone", weight: 40 },
  { id: "minecraft:granite", weight: 10 },
  { id: "minecraft:diorite", weight: 10 },
  { id: "minecraft:andesite", weight: 10 },
  { id: "minecraft:deepslate", weight: 15 },
  { id: "minecraft:coal_ore", weight: 6 },
  { id: "minecraft:copper_ore", weight: 4 },
  { id: "minecraft:iron_ore", weight: 3 },
  { id: "minecraft:gold_ore", weight: 1.5 },
  { id: "minecraft:diamond_ore", weight: 0.5 },
];

/** Whether a neighbour may set off to her now: not too many today, rested since the last, and the dice agree. */
export function visitReady(o, g, random = Math.random) {
  if (o.tripsToday >= g.perDay) return false;
  if (o.lastTick !== undefined && o.tick - o.lastTick < g.restSeconds * 20) return false;
  return random() < g.chance;
}

/** Which neighbour comes: one at home and free who has not been today. Undefined with nobody. */
export function pickGuest(guests, today, random = Math.random) {
  const fresh = guests.filter((id) => id !== GEOLOGIST && !(today?.guests ?? []).includes(id));
  return fresh.length ? fresh[Math.floor(random() * fresh.length)] : undefined;
}

/**
 * The next thing heard while a neighbour is at hers, said about them: a rock handed over, cracked open, pocketed, and
 * again. `n` counts from 0; `held` is what the last beat gave back ({ rock, find }). Returns { line, held }.
 */
export function visitBeat(n, guest, held = {}, random = Math.random) {
  const step = n % 3;
  if (step === 0) {
    let roll = random() * VISIT_ROCKS.reduce((a, r) => a + r.weight, 0);
    const rock = (VISIT_ROCKS.find((r) => (roll -= r.weight) < 0) ?? VISIT_ROCKS[0]).id;
    return { line: `§7${guest} hands Amanda a piece of ${prettyName(rock)}.`, held: { rock } };
  }
  if (step === 1) {
    const find = examine(held.rock ?? "minecraft:stone", random);
    const said = LINES[find.category];
    return { line: `§7Amanda cracks it open: ${COLOUR[find.category]}${prettyName(find.id)}§7. §fAmanda: §7"${said[Math.floor(random() * said.length)]}"`, held: { ...held, find } };
  }
  return { line: `§7${guest} pockets the ${prettyName(held.find?.id ?? "minecraft:gravel")}.`, held: {} };
}
