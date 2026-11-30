// Teddy's white house (0.1.399; Austin, 30 Nov: "At level 100, Teddy declares that election must take place, and a
// white house must be built for the president. He gives you what he think would be fit for a white house and he tells
// you that if you bring him all the blocks, he will build it for the love of the game, but also says, if you want to
// build it, you can as well! The player will receive a choice on what they want to do. The white house minimums are as
// follows (64+ quartz blocks, any type of quartz blocks) (64 book shelves) (640 wooden planks) (20 paintings) (10 gold
// blocks) (1 lectern) players can add any other items they want as well, and a brick path has to be created as an
// entrance into the white house. The game should detect when blocks are placed to make a building. Once built, the
// player can learn all sorts of things about the add on in the library."). No engine calls here.

export const MAYOR = "teddy";
export const PLANS = "zoocraft:white_house_plans";
export const LECTERN = "minecraft:lectern";
export const PAINTING = "minecraft:painting";
export const BRICK = "minecraft:brick_block";

const mc = (names) => names.map((n) => `minecraft:${n}`);
const WOODS = ["oak", "spruce", "birch", "jungle", "acacia", "dark_oak", "mangrove", "cherry", "pale_oak", "bamboo", "crimson", "warped"];
/** What it takes, in his order. `types`: the blocks (or the item, for paintings) that count. */
export const NEEDS = [
  { key: "quartz", need: 64, words: "quartz blocks (any kind)", types: mc(["quartz_block", "chiseled_quartz_block", "quartz_pillar", "smooth_quartz", "quartz_bricks", "quartz_stairs", "smooth_quartz_stairs", "quartz_slab", "smooth_quartz_slab", "quartz_double_slab", "smooth_quartz_double_slab"]) },
  { key: "shelves", need: 64, words: "bookshelves", types: mc(["bookshelf", "chiseled_bookshelf"]) },
  { key: "planks", need: 640, words: "wooden planks (any wood)", types: mc(WOODS.map((w) => `${w}_planks`)) },
  { key: "paintings", need: 20, words: "paintings", types: [PAINTING], entity: true },
  { key: "gold", need: 10, words: "blocks of gold", types: mc(["gold_block"]) },
  { key: "lectern", need: 1, words: "lectern", types: [LECTERN] },
];
/** The bricks a path may be laid in. */
export const BRICKS = mc(["brick_block", "brick_slab", "brick_double_slab", "brick_stairs"]);

const KIND = new Map(NEEDS.flatMap((n) => n.types.map((t) => [t, n.key])));
/** Which need a block or item counts toward ("planks"), or undefined. */
export const needOf = (typeId) => KIND.get(typeId);
export const needByKey = (key) => NEEDS.find((n) => n.key === key);

/** How many of a need have been handed over: `given` is { key: { typeId: count } }. */
export function givenOf(given, key) {
  return Object.values(given?.[key] ?? {}).reduce((n, c) => n + c, 0);
}

/** Whether everything has been handed over. */
export const allGiven = (given) => NEEDS.every((n) => givenOf(given, n.key) >= n.need);

/**
 * What he takes from what the player carries (`carried`: [{ typeId, amount }], slot by slot): no more of anything than
 * he still needs. Returns { take: [{ typeId, amount }], given: the new tally }.
 */
export function handOver(carried, given) {
  const next = Object.fromEntries(NEEDS.map((n) => [n.key, { ...(given?.[n.key] ?? {}) }]));
  const take = new Map();
  for (const s of carried) {
    const key = needOf(s.typeId);
    if (!key) continue;
    const left = needByKey(key).need - givenOf(next, key);
    const n = Math.min(left, s.amount);
    if (n <= 0) continue;
    next[key][s.typeId] = (next[key][s.typeId] ?? 0) + n;
    take.set(s.typeId, (take.get(s.typeId) ?? 0) + n);
  }
  return { take: [...take].map(([typeId, amount]) => ({ typeId, amount })), given: next };
}

/** Everything handed over, to give back when the player chooses to build it after all. */
export function giveBack(given) {
  const out = [];
  for (const n of NEEDS) for (const [typeId, amount] of Object.entries(given?.[n.key] ?? {})) if (amount > 0) out.push({ typeId, amount });
  return out;
}

/** The planks he builds with: the wood the player handed over most of. */
export function plankOf(given) {
  let best = "minecraft:oak_planks";
  let most = 0;
  for (const [typeId, n] of Object.entries(given?.planks ?? {})) {
    if (n > most) {
      most = n;
      best = typeId;
    }
  }
  return best;
}

/** One line for each need: "Quartz blocks (any kind): 12 of 64". `counts` is { key: number }. */
export function needLines(counts) {
  return NEEDS.map((n) => {
    const have = Math.min(counts?.[n.key] ?? 0, n.need);
    const words = n.need === 1 ? `A ${n.words}` : n.words.charAt(0).toUpperCase() + n.words.slice(1);
    return `${have >= n.need ? "§2" : "§c"}${words}: ${have} of ${n.need}§r`;
  });
}

/** Whether a building's counts meet every minimum. */
export const countsMet = (counts) => NEEDS.every((n) => (counts?.[n.key] ?? 0) >= n.need);

/**
 * The longest run of bricks that touch one another (side by side or a step up or down), from their positions. A path
 * is `g.path` of them or more.
 */
export function brickRun(cells) {
  const key = (c) => `${c.x},${c.y},${c.z}`;
  const all = new Map(cells.map((c) => [key(c), c]));
  const seen = new Set();
  let best = 0;
  for (const [k, start] of all) {
    if (seen.has(k)) continue;
    seen.add(k);
    const stack = [start];
    let n = 0;
    while (stack.length) {
      const c = stack.pop();
      n++;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        for (const dy of [-1, 0, 1]) {
          const q = `${c.x + dx},${c.y + dy},${c.z + dz}`;
          if (all.has(q) && !seen.has(q)) {
            seen.add(q);
            stack.push(all.get(q));
          }
        }
      }
    }
    best = Math.max(best, n);
  }
  return best;
}

/** What a building still lacks, in words, or [] when it is a white house. */
export function lacking(counts, bricks, g) {
  const out = [];
  for (const n of NEEDS) {
    const have = counts?.[n.key] ?? 0;
    if (have < n.need) out.push(`${n.need - have} more ${n.words}`);
  }
  if (bricks < g.path) out.push(`a brick path to the entrance (${g.path} bricks or more in a row)`);
  return out;
}

// --- The house Teddy builds ---
// Local cells: x 0 to 14 across the front, z away from where the player stands (z 1 to 8 the brick path, 9 and 10
// the porch, 11 to 21 the house), y 0 the floor. It is the same left and right, so it reads the same from either hand.
export const HOUSE = { wide: 15, pathFrom: 1, porchFrom: 9, front: 11, back: 21, wall: 5, roof: 6, top: 9, mid: 7 };
const GLASS = "minecraft:glass_pane";
const LANTERN = "minecraft:lantern";
export const CHEST = "minecraft:chest";

/**
 * Every block of it: [{ x, y, z, type }] in local cells, floor first and upward so nothing hangs in the air while it
 * goes up. It uses exactly the minimums: 64 quartz, 64 bookshelves, 640 planks, 10 gold, 1 lectern; the 20 paintings
 * wait in the chest (`CHEST`) for the player to hang. The glass, the lanterns and the bricks are his own.
 */
export function houseBlocks(plank = "minecraft:oak_planks") {
  const H = HOUSE;
  const QUARTZ = "minecraft:quartz_block";
  const SHELF = "minecraft:bookshelf";
  const GOLD = "minecraft:gold_block";
  const out = new Map();
  const put = (x, y, z, type) => out.set(`${x},${y},${z}`, { x, y, z, type });
  const mid = H.mid;
  const lz = 16; // the lectern's row
  // the brick path and the porch
  for (let z = H.pathFrom; z < H.porchFrom; z++) for (let x = mid - 1; x <= mid + 1; x++) put(x, 0, z, BRICK);
  for (let z = H.porchFrom; z < H.front; z++) for (let x = 0; x < H.wide; x++) put(x, 0, z, plank);
  // the floor, and the gold set into it round the lectern
  for (let z = H.front; z <= H.back; z++) for (let x = 0; x < H.wide; x++) put(x, 0, z, plank);
  for (const [x, z] of [[mid - 1, lz], [mid + 1, lz], [mid, lz - 1], [mid, lz + 1]]) put(x, 0, z, GOLD);
  // the walls: a front of quartz with the doorway and four windows, the rest of planks with windows high up
  const frontGap = (x, y) => (x === mid && y <= 3) || ([2, 4, 10, 12].includes(x) && (y === 3 || y === 4));
  const backGap = (x, y) => [4, 10].includes(x) && (y === 3 || y === 4);
  const sideGap = (z, y) => [14, 18].includes(z) && (y === 3 || y === 4);
  for (let y = 1; y <= H.wall; y++) {
    for (let x = 0; x < H.wide; x++) {
      if (!frontGap(x, y)) put(x, y, H.front, QUARTZ);
      else if (x !== mid) put(x, y, H.front, GLASS);
      put(x, y, H.back, backGap(x, y) ? GLASS : plank);
    }
    for (let z = H.front + 1; z < H.back; z++) for (const x of [0, H.wide - 1]) put(x, y, z, sideGap(z, y) ? GLASS : plank);
  }
  // the library: shelves along the back and the sides, two stacks by the lectern, benches inside the front wall
  for (let y = 1; y <= 2; y++) {
    for (let x = 1; x <= H.wide - 2; x++) put(x, y, H.back - 1, SHELF);
    for (let z = 14; z <= 19; z++) for (const x of [1, H.wide - 2]) put(x, y, z, SHELF);
    for (let z = lz - 1; z <= lz + 1; z++) for (const x of [4, 10]) put(x, y, z, SHELF);
  }
  for (const x of [4, 10]) {
    put(x, 3, lz, SHELF);
    put(x, 3, lz - 1, LANTERN);
    put(x, 3, lz + 1, LANTERN);
  }
  for (let x = 1; x <= H.wide - 2; x++) if (x !== mid) put(x, 1, H.front + 1, plank);
  put(mid, 1, lz, LECTERN);
  put(mid, 1, lz + 2, CHEST);
  // the porch's gold, with a lantern on each
  for (const x of [mid - 2, mid + 2]) {
    put(x, 1, H.front - 1, GOLD);
    put(x, 2, H.front - 1, LANTERN);
  }
  // the roof, a second tier, a short mast, and gold at the four corners
  for (let z = H.front; z <= H.back; z++) for (let x = 0; x < H.wide; x++) put(x, H.roof, z, plank);
  for (let z = H.front + 1; z < H.back; z++) for (let x = 1; x < H.wide - 1; x++) put(x, H.roof + 1, z, plank);
  for (const [x, z] of [[0, H.front], [H.wide - 1, H.front], [0, H.back], [H.wide - 1, H.back]]) put(x, H.roof + 1, z, GOLD);
  put(mid, H.roof + 2, lz, plank);
  put(mid, H.roof + 3, lz, plank);
  return [...out.values()].sort((a, b) => a.y - b.y || a.z - b.z || a.x - b.x);
}

/** Where the lectern and the chest of paintings stand, in local cells. */
export const HOUSE_LECTERN = { x: HOUSE.mid, y: 1, z: 16 };
export const HOUSE_CHEST = { x: HOUSE.mid, y: 1, z: 18 };

/** The four ways it can face, from the player's yaw (the game's: 0 is +z, -90 is +x): the way they look. */
export function facingOf(yaw) {
  const q = ((Math.round(yaw / 90) % 4) + 4) % 4;
  return [{ x: 0, z: 1 }, { x: -1, z: 0 }, { x: 0, z: -1 }, { x: 1, z: 0 }][q];
}

/** A local cell in the world: `at` the block the player stands on, `f` the way they face. */
export function toWorld(at, f, c) {
  const r = { x: -f.z, z: f.x };
  return { x: at.x + r.x * (c.x - HOUSE.mid) + f.x * c.z, y: at.y + c.y, z: at.z + r.z * (c.x - HOUSE.mid) + f.z * c.z };
}

/** The ground it needs, in local cells: [{ x, z }], and how high it must be clear above the floor. */
export function houseGround() {
  const out = [];
  for (let z = HOUSE.pathFrom; z <= HOUSE.back; z++) for (let x = 0; x < HOUSE.wide; x++) out.push({ x, z });
  return out;
}

/** What may be in its way and is simply built over: air and small plants. */
export const clearable = (typeId) => typeId === "minecraft:air" || /(^minecraft:(short_grass|tall_grass|fern|large_fern|snow_layer|dandelion|poppy|deadbush|vine|leaf_litter|bush|firefly_bush))$|_flower$|_tulip$|sapling$|_orchid$|_bluet$|allium$|daisy$|cornflower$|lily_of_the_valley$/.test(typeId);

/** Who built it, in the words the plans and the library use. */
export const builtWords = (by) => (by === "teddy" ? "Teddy built it, for the love of the game." : "You built it yourself.");
