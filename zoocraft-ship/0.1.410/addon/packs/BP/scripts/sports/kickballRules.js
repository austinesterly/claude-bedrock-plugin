// Kickball in the Sports dimension (0.1.410; pure): the Sandlot at the end of the cyan tunnel, a schoolyard diamond
// under the open sky, its board, the rules of a turn at the plate against a side of seven fielders, and how that side
// thinks. Austin, 6 Dec: "plenty of tunnels that lead to games like basketball, dodgeball, kickball ..." and "I want
// these sports to be clean, smooth, and the spaces you play to be unique and cool". Measured as the clubhouse is
// (sports/hubRules.js): from the middle of the hall's floor, y 0 where feet stand; a block's column x covers x to x + 1.
import { GAMES, TUNNEL, along } from "./hubRules.js";
import { BOARD, boardRows } from "./basketballRules.js";
import { ballStep } from "./ballRules.js";

/** The Sandlot's plan: raise it when the plan changes, and it is built again. */
export const LOT_V = 1;

const BRICK = "minecraft:brick_block"; // Bedrock's name for bricks
const TRIM = "minecraft:smooth_stone";
const PLANK = "minecraft:spruce_planks";
const GRASS = "minecraft:grass_block";
const MOSS = "minecraft:moss_block";
const SAND = "minecraft:sand";
const DIRT = "minecraft:coarse_dirt";
const CHALK = "minecraft:calcite";
const BLACKTOP = "minecraft:gray_concrete";
const BOARD_OFF = "minecraft:black_concrete";
const BARS = "minecraft:iron_bars";

/** The Sandlot's measures, in block columns unless said. */
export const LOT = {
  box: { x0: -78, x1: -27, z0: -78, z1: -27, y0: -2, y1: 13 }, // everything it is (its corner by the tunnel is cut off)
  home: { x: -38.5, z: -38.5 }, // the middle of home plate (a point)
  plate: { x: -39, z: -39 }, // home plate's column
  bases: 14, // from one base to the next
  fence: 35, // from home plate to the outfield fence
  fenceHigh: 3,
  wallTop: 8,
  cut: 62, // the wall across the cut corner is the columns this far along the tunnel's way and one less
  table: { x: -35, y: 0, z: -30 }, // the scorer's table: a lectern by the way in
  sign: { x: -35, y: 0, z: -29, turn: 12 },
};

const tunnel = GAMES.find((g) => g.id === "kickball");
const wrap = (n, m) => ((n % m) + m) % m;

/** A point of the field: `i` blocks from home plate towards first base (north), `j` towards third (west). */
export const F = (i, j) => ({ x: LOT.home.x - j, z: LOT.home.z - i });
/** A point's place on the field: how far towards first, how far towards third. */
export const ij = (p) => ({ i: LOT.home.z - p.z, j: LOT.home.x - p.x });
/** The bases, in the order they are run: home plate, first, second, third. */
export const BASES = [F(0, 0), F(LOT.bases, 0), F(LOT.bases, LOT.bases), F(0, LOT.bases)];
export const BASE_NAMES = ["home", "first", "second", "third"];
/** The middle of the diamond, where the pitcher stands. */
export const MOUND = F(LOT.bases / 2, LOT.bases / 2);

/** The area of columns to load to build the Sandlot or play in it. */
export function lotArea() {
  return { from: { x: LOT.box.x0 - 1, z: LOT.box.z0 - 1 }, to: { x: LOT.box.x1 + 1, z: LOT.box.z1 + 1 } };
}

/** Whether a point is in the Sandlot (inside its walls). */
export function inLot(p) {
  const b = LOT.box;
  return p.x > b.x0 && p.x < b.x1 + 1 && p.z > b.z0 && p.z < b.z1 + 1 && -p.x - p.z > LOT.cut - 1 && (p.y === undefined || (p.y >= b.y0 - 2 && p.y <= b.y1 + 30));
}

/** Whether a point is in fair ground: between the two chalk lines (the lines are fair), inside the fence. */
export function fair(p, slack = 0.5) {
  const { i, j } = ij(p);
  return i >= -slack && j >= -slack && Math.hypot(Math.max(0, i), Math.max(0, j)) < LOT.fence;
}

/** Whether a ball's middle has cleared the fence: over fair ground's far edge, higher than the fence. `floor` is the ground's height. */
export function overFence(p, floor = 0) {
  const { i, j } = ij(p);
  return i >= 0 && j >= 0 && Math.hypot(i, j) >= LOT.fence - 0.9 && p.y - floor > LOT.fenceHigh + 0.1;
}

/** The board on the west wall: its wall's column x, the column z of its leftmost lamp as its readers see it, the step to the next. */
export const LOT_BOARD = { x: -78, z0: -41, step: -1, top: 8 };
const BOARD_LIT = { h: "minecraft:shroomlight", a: "minecraft:sea_lantern", c: "minecraft:ochre_froglight", ".": BOARD_OFF };

// What a column's ground is made of: `i` and `j` are the column's own steps from home plate's column.
function groundOf(i, j) {
  const n = LOT.bases;
  if (i === 0 && j === 0) return "minecraft:quartz_block"; // home plate
  if ((i === n && j === 0) || (i === n && j === n) || (i === 0 && j === n)) return "minecraft:white_wool"; // a base
  const h = Math.hypot(i, j);
  const isFair = i >= 0 && j >= 0;
  if (isFair && (i === 0 || j === 0) && h < LOT.fence) return CHALK; // the foul lines
  const m = Math.hypot(i - n / 2, j - n / 2);
  if (m <= 1.5) return i === n / 2 && j === n / 2 ? CHALK : DIRT; // the mound, and the pitcher's mark
  if (m <= 12.5) return SAND; // the lot itself: every base and the ground behind home plate
  if (isFair || i > LOT.fence || j > LOT.fence) {
    if (h >= LOT.fence + 0.75 || !isFair) return GRASS; // behind the fence
    if (h >= LOT.fence - 3) return DIRT; // the warning track
    return wrap(Math.floor((i + j) / 4), 2) ? MOSS : GRASS; // mown in stripes
  }
  // the schoolyard's blacktop either side: hopscotch by the school wall, four square by the stands
  if (j >= -7 && j <= -5 && i >= 16 && i <= 23) {
    const pair = i === 18 || i === 20 || i === 22;
    if (pair ? j !== -6 : j === -6) return "minecraft:white_concrete";
  }
  if (i >= -9 && i <= -3 && j >= 18 && j <= 24 && (wrap(i, 3) === 0 || wrap(j, 3) === 0)) return "minecraft:yellow_concrete";
  return BLACKTOP;
}

// Whether a column is part of the outfield fence: the arc, and the two short runs that join it to the side walls.
function fenceAt(i, j) {
  if (i >= 0 && j >= 0) {
    const h = Math.hypot(i, j);
    return h >= LOT.fence - 0.75 && h < LOT.fence + 0.75;
  }
  return (i === LOT.fence && j < 0) || (j === LOT.fence && i < 0);
}

/**
 * Every block of the Sandlot: a Map of "x,y,z" to the block's id. Air is left out: built over an older plan it is
 * cleared first. The tunnel's own last columns (sports/hubRules.js) are left to the clubhouse.
 */
export function lotCells() {
  const m = new Map();
  const put = (x, y, z, id) => m.set(`${x},${y},${z}`, id);
  const { box } = LOT;
  const top = LOT.wallTop;
  for (let x = box.x0; x <= box.x1; x++) {
    for (let z = box.z0; z <= box.z1; z++) {
      const a = -x - z; // how far along the tunnel's way
      if (a < LOT.cut - 1) continue; // the cut corner: outside
      const i = LOT.plate.z - z;
      const j = LOT.plate.x - x;
      const t = along(tunnel, x, z);
      if (a <= LOT.cut) {
        // the wall across the cut corner; the tunnel's end and its doorway (up to its roof) are the clubhouse's
        const own = t.inside || t.wall;
        for (let y = own ? TUNNEL.high + 1 : -1; y <= top; y++) put(x, y, z, y === top ? TRIM : own && y === TUNNEL.high + 1 ? "minecraft:cyan_concrete" : BRICK);
        continue;
      }
      const east = x === box.x1;
      const south = z === box.z1;
      if (east || south) {
        // the school's walls: brick, a stone course on top, lit windows in the east one
        for (let y = -1; y <= top; y++) {
          let id = y === top ? TRIM : BRICK;
          if (east && !south && z > box.z0 && (y === 2 || y === 3 || y === 5 || y === 6) && wrap(i, 5) >= 1 && wrap(i, 5) <= 2) id = "minecraft:sea_lantern";
          put(x, y, z, id);
        }
        continue;
      }
      if (x === box.x0 || z === box.z0) {
        // the neighbours' board fence behind the outfield
        for (let y = -1; y <= top; y++) put(x, y, z, y === top ? "minecraft:stripped_spruce_wood" : PLANK);
        continue;
      }
      const ground = groundOf(i, j);
      put(x, -1, z, ground);
      if (ground === SAND) put(x, -2, z, "minecraft:dirt"); // sand needs something under it
      if (fenceAt(i, j)) {
        for (let y = 0; y < LOT.fenceHigh; y++) put(x, y, z, y === LOT.fenceHigh - 1 ? "minecraft:yellow_concrete" : PLANK);
        continue;
      }
      // the backstop behind home plate: bars, five high
      const hb = Math.hypot(i, j);
      if (hb >= 4.3 && hb < 5.75 && i + j <= -4) {
        for (let y = 0; y < 5; y++) put(x, y, z, BARS);
        continue;
      }
      // the stands along the south wall, and the bench by the school wall
      if (j >= 4 && j <= 16 && i <= -9 && i >= -11) {
        const r = -8 - i;
        for (let y = 0; y < r; y++) put(x, y, z, y === r - 1 ? "minecraft:stripped_oak_wood" : PLANK);
        continue;
      }
      if (j === -11 && i >= 3 && i <= 10) put(x, 0, z, "minecraft:spruce_slab");
      // lamps nobody sees, so the lot is never dark
      if (wrap(i, 5) === 2 && wrap(j, 5) === 2) put(x, 4, z, "minecraft:light_block_15");
    }
  }
  // the board, in the west fence
  for (let c = 0; c < BOARD.width; c++) for (let row = 0; row < BOARD.height; row++) put(LOT_BOARD.x, LOT_BOARD.top - row, LOT_BOARD.z0 + c * LOT_BOARD.step, BOARD_OFF);
  // an oak behind the fence in centre field
  const tree = { x: LOT.plate.x - 30, z: LOT.plate.z - 30 };
  for (let dx = -2; dx <= 2; dx++) {
    for (let dz = -2; dz <= 2; dz++) {
      for (let y = 3; y <= 6; y++) {
        const wide = y <= 4 ? 2 : 1;
        if (Math.abs(dx) > wide || Math.abs(dz) > wide || (Math.abs(dx) === wide && Math.abs(dz) === wide && y !== 3)) continue;
        put(tree.x + dx, y, tree.z + dz, "minecraft:oak_leaves");
      }
    }
  }
  for (let y = 0; y <= 4; y++) put(tree.x, y, tree.z, "minecraft:oak_log");
  put(LOT.table.x, LOT.table.y, LOT.table.z, "minecraft:lectern");
  return m;
}

const LATE = { [SAND]: 1, [BARS]: 2, "minecraft:spruce_slab": 2, "minecraft:oak_leaves": 2, "minecraft:lectern": 3 };

/**
 * The plan in lists of at most `batch` blocks of one kind: the sand after what it lies on, then what joins its
 * neighbours or hangs on them, the lectern last.
 */
export function lotBatches(batch = 2048) {
  const by = new Map();
  for (const [k, id] of lotCells()) {
    const [x, y, z] = k.split(",").map(Number);
    if (!by.has(id)) by.set(id, []);
    by.get(id).push({ x, y, z });
  }
  const out = [];
  for (const id of [...by.keys()].sort((a, b) => (LATE[a] ?? 0) - (LATE[b] ?? 0) || (a < b ? -1 : 1))) {
    const cells = by.get(id);
    for (let i = 0; i < cells.length; i += batch) out.push({ id, cells: cells.slice(i, i + batch) });
  }
  return out;
}

/**
 * The boxes that empty the Sandlot before it is built over an older plan (each under 32768 blocks; top first, so no
 * sand is left hanging): all of it but the corner the tunnel ends in.
 */
export function lotClears() {
  const b = LOT.box;
  const edge = -33; // the tunnel's columns are all east and south of this
  const parts = [
    { x0: b.x0, x1: edge - 1, z0: b.z0, z1: b.z1 },
    { x0: edge, x1: b.x1, z0: b.z0, z1: edge - 1 },
  ];
  // and the few columns of the lot's own inside that corner
  for (let x = edge; x <= b.x1; x++) {
    const z1 = Math.min(b.z1, -(LOT.cut + 1) - x);
    if (z1 >= edge) parts.push({ x0: x, x1: x, z0: edge, z1 });
  }
  const out = [];
  for (let y = b.y1; y >= b.y0; y -= 4) for (const p of parts) out.push({ from: { x: p.x0, y: Math.max(b.y0, y - 3), z: p.z0 }, to: { x: p.x1, y, z: p.z1 } });
  return out;
}

/** The board's picture: runs on the left, a lamp for each strike in the middle, outs on the right. */
export function lotRows(runs, outs, strikes = 0) {
  const rows = boardRows(runs, outs).map((r) => r.split(""));
  for (let s = 0; s < Math.min(3, strikes); s++) for (let r = 1; r <= 3; r++) for (let c = 0; c < 3; c++) rows[r][10 + s * 4 + c] = "c";
  return rows.map((r) => r.join(""));
}

/** The lamps to change to turn one picture into another: lists of blocks by id. */
export function lotBoardChanges(before, after) {
  const by = new Map();
  for (let r = 0; r < BOARD.height; r++) {
    for (let c = 0; c < BOARD.width; c++) {
      const ch = after[r][c];
      if (before && before[r][c] === ch) continue;
      const id = BOARD_LIT[ch] ?? BOARD_OFF;
      if (!by.has(id)) by.set(id, []);
      by.get(id).push({ x: LOT_BOARD.x, y: LOT_BOARD.top - r, z: LOT_BOARD.z0 + c * LOT_BOARD.step });
    }
  }
  return [...by].map(([id, cells]) => ({ id, cells }));
}

// ---------------------------------------------------------------------------------------------------------------
// The game: the player is up to kick against a side of seven in the field. Runs before three outs.

/** The numbers of the game. Times are ticks, speeds blocks a tick, angles degrees. */
export const KICK = {
  outs: 3,
  strikes: 3,
  zone: 4, // a pitched ball this near home plate can be kicked
  touch: 1.0, // ... by a player this near it
  low: 1.3, // ... if it is no higher than this over their feet
  under: 1.4, // ... nor lower than this under them (a jump at it still kicks it)
  power: 0.5, // a kick's speed, standing
  run: 1.4, // ... added for each block a tick the kicker is running at
  fullRun: 0.34, // ... up to this (a sprint is 0.28; a sprint and a jump is more)
  pitch: 0.3, // ... and for each block a tick the ball was coming at
  pitchFull: 0.4, // ... up to this: the hardest pitcher's ball goes no farther than a rookie's (found on the test server: a sprint alone cleared the fence off the All-Stars)
  max: 1.1,
  loft: 5, // a kick rises this much above where the kicker looks: looking level, it skims the ground and is down well before the infield (at 12 it was a line drive into their hands, at 7 a charging pitcher still took it at the knee)
  loftMin: 3,
  chop: 0.15, // a ball kicked in the air is knocked down by this much for each block it is up: a bounced pitch met with a level look still goes along the ground (on the test server it was a line drive, caught nine times in ten)
  loftMax: 50,
  on: 1.0, // a runner this near a base's middle is on it
  lead: 2.0, // a runner further than this from the base behind them must go on to the next
  tag: 1.3, // a fielder with the ball this near a runner off their base has tagged them
  catchNear: 1.1, // a fielder this near a ball (sideways) can take it
  catchHigh: 2.4, // ... if it is no higher than this over their feet
  pickHigh: 1.5,
  pitchRoll: 0.985, // of its speed a pitch keeps each tick it rolls (a kicked ball dies sooner: sports/ballRules.js)
  past: 2.5, // a pitch this far behind home plate has gone by: a strike
  judge: 6, // a kick is fair or foul where it first comes down, if that is this far from home plate; a shorter one where it passes this, or stops
  runner: 0.27, // how fast a teammate on base runs
  settle: 40, // the least time between one play and the next pitch
  long: 700, // a play that has run this long is called
};

/**
 * The sides, easiest first. need: runs to beat them. speed, accel: how they run. react: ticks before they move to a
 * kick. windup: ticks a fielder stands still before a throw. throw: its speed. catches: the chance a fly ball they get
 * under is held. error: the chance a throw goes wide. pitch: its speed; wobble: how far off the plate's middle it may
 * be; bouncy: the chance it comes in bouncing.
 */
export const NINES = [
  { id: "rookie", name: "Rookie", squad: "the Rookies", need: 3, speed: 0.14, accel: 0.03, react: 12, windup: 14, throw: 0.38, catches: 0.35, error: 0.2, pitch: 0.5, wobble: 0.5, bouncy: 0, trophy: "minecraft:waxed_copper", medal: "bronze" },
  { id: "pro", name: "Pro", squad: "the Pros", need: 4, speed: 0.19, accel: 0.04, react: 8, windup: 8, throw: 0.55, catches: 0.65, error: 0.1, pitch: 0.6, wobble: 0.35, bouncy: 0.2, trophy: "minecraft:iron_block", medal: "silver" },
  { id: "allstar", name: "All-Star", squad: "the All-Stars", need: 5, speed: 0.23, accel: 0.055, react: 4, windup: 4, throw: 0.75, catches: 0.9, error: 0.03, pitch: 0.7, wobble: 0.2, bouncy: 0.4, trophy: "minecraft:gold_block", medal: "gold" },
];
export const nineById = (id) => NINES.find((t) => t.id === id);

/** The sides a player may take on: each one beaten opens the next. */
export function openNines(won = []) {
  const out = [];
  for (const t of NINES) {
    out.push(t);
    if (!won.includes(t.id)) break;
  }
  return out;
}

/** The best side of a list of beaten ones (its trophy stands on the clubhouse's plinth), or undefined. */
export function bestNine(won = []) {
  let best;
  for (const t of NINES) if (won.includes(t.id)) best = t;
  return best;
}

/** The fielders, by number: where each stands for a pitch, and the base each covers (4 is home plate). */
export const FIELD = [
  { id: "pitcher", name: "Pitcher", post: MOUND, covers: 4 },
  { id: "first", name: "First", post: F(12.5, 3), covers: 1 },
  { id: "second", name: "Second", post: F(15.5, 10.5), covers: 2 },
  { id: "third", name: "Third", post: F(3, 12.5), covers: 3 },
  { id: "left", name: "Left", post: F(9, 25) },
  { id: "centre", name: "Centre", post: F(21, 21) },
  { id: "right", name: "Right", post: F(25, 9) },
];

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/**
 * A kick: the ball's first move. `look` is the kicker's look (a unit vector), `speed` how fast they are running and
 * `pitch` how fast the ball was coming, both blocks a tick. The ball goes the way they look, rising a little more
 * than they look up; a run-up and a fast pitch both add to it. `high` is how far the ball is off the ground: a ball met
 * in the air is knocked downward.
 */
export function kickOf(look, speed, pitch, k = KICK, high = 0) {
  const flat = Math.hypot(look.x, look.z);
  const up = (Math.asin(Math.max(-1, Math.min(1, look.y))) * 180) / Math.PI;
  const loft = (Math.max(k.loftMin, Math.min(k.loftMax, up + k.loft)) * Math.PI) / 180;
  const power = Math.min(k.max, k.power + k.run * Math.min(k.fullRun, Math.max(0, speed)) + k.pitch * Math.min(k.pitchFull, Math.max(0, pitch)));
  const ux = flat > 1e-6 ? look.x / flat : 0;
  const uz = flat > 1e-6 ? look.z / flat : -1;
  return { x: ux * power * Math.cos(loft), y: power * Math.sin(loft) - k.chop * Math.max(0, high), z: uz * power * Math.cos(loft), power };
}

/**
 * Where a ball loose on open ground will be, tick by tick, nothing in its way: a list of { x, y, z, air } (air: still
 * up off the ground). `c` is its middle, `v` the move it is making now, `floor` the ground's height.
 */
export function pathOf(c, v, grounded, floor, k, n = 110) {
  const out = [];
  let p = { x: c.x, y: c.y, z: c.z };
  let a = { x: v.x, y: v.y, z: v.z };
  let g = grounded;
  const low = floor + k.radius;
  for (let t = 0; t < n; t++) {
    const m = { x: a.x, y: p.y + a.y < low ? low - p.y : a.y, z: a.z };
    p = { x: p.x + m.x, y: p.y + m.y, z: p.z + m.z };
    const r = ballStep(a, m, g, k);
    a = r.v;
    g = r.grounded;
    out.push({ x: p.x, y: p.y, z: p.z, air: !g && p.y > low + 0.05 });
    if (r.stopped) break;
  }
  return out;
}

/** The base a runner who has touched `last` bases runs to next (4 is home plate again), and its place. */
export const nextBase = (last) => Math.min(4, last + 1);
export const baseAt = (n) => BASES[n % 4];

/**
 * A runner's standing: `last` the bases touched since the kick (0 none), `at` where they are. on: standing on the
 * base they last touched; committed: too far past it to go back (the kicker must always go to first).
 */
export function runnerOf(last, at, k = KICK) {
  const behind = dist(at, baseAt(last));
  const on = last >= 1 && behind <= k.on;
  return { last, x: at.x, z: at.z, on, committed: last === 0 || behind > k.lead, next: nextBase(last) };
}

/** The poses a fielder's body holds (sports/athleteRules.js POSE and sports/dodgeballRules.js DPOSE). */
export const KPOSE = { stand: 0, run: 1, reach: 5, cheer: 7, carry: 8, windup: 9, ready: 10 };

/**
 * What the side in the field wants this tick. Every place is a point of the plan.
 *   s.now      the tick, s.live whether a kicked ball is in play, s.wake the tick they may first move to it
 *   s.ball     { state: "none" | "pitch" | "loose" | "held" | "thrown", holder, to, x, y, z, path }
 *              holder: who has it; to: who it was thrown to; path: where a loose ball will be (pathOf)
 *   s.runner   runnerOf(...), and `safe` once nothing more can happen to them
 *   s.men      [{ x, z }] the seven, in FIELD's order
 *   s.mem      what the side remembers between ticks (returned, changed)
 * Returns { orders: [{ go, speed, face, pose, act }], mem }: act is { throw: n, easy } (easy: a toss with nothing on it) or undefined.
 */
export function fieldPlan(s, tier, k = KICK) {
  const mem = { ...s.mem };
  const { ball, runner, men } = s;
  const home = BASES[0];
  const orders = men.map((m, n) => {
    const far = dist(m, FIELD[n].post) > 0.4;
    return { go: far ? FIELD[n].post : undefined, speed: tier.speed * 0.8, face: home, pose: far ? KPOSE.run : KPOSE.stand, act: undefined };
  });
  const set = (n, o) => Object.assign(orders[n], o);
  const windTo = (by, to, easy) => {
    mem.wind = { by, to, at: s.now + tier.windup, easy };
    set(by, { go: undefined, face: men[to], pose: KPOSE.windup });
  };
  // the ball back to the pitcher, on the mound: nothing more is on
  const giveBack = () => {
    const h = ball.holder;
    if (ball.state !== "held" || h === undefined) return;
    const off = dist(men[0], MOUND) > 0.4;
    set(0, { go: off ? MOUND : undefined, speed: tier.speed, face: h === 0 ? home : men[h], pose: h === 0 ? (off ? KPOSE.carry : KPOSE.ready) : off ? KPOSE.run : KPOSE.reach });
    if (h === 0) return;
    if (dist(men[0], MOUND) <= 6) windTo(h, 0, true); // an easy toss, as soon as the pitcher is nearly back: it never goes wide
    else set(h, { go: undefined, face: men[0], pose: KPOSE.ready });
  };
  if (s.live && s.now < s.wake) {
    for (let n = 0; n < men.length; n++) set(n, { go: undefined, face: ball, pose: KPOSE.stand });
    return { orders, mem };
  }
  // --- a throw being wound up is made, whatever has happened since
  if (mem.wind && ball.state === "held" && ball.holder === mem.wind.by) {
    const w = mem.wind;
    if (s.live) cover(orders, men, w.by, tier, runner.next);
    set(w.to, { face: men[w.by] });
    set(w.by, { go: undefined, face: men[w.to], pose: KPOSE.windup });
    if (s.now >= w.at) {
      orders[w.by].act = { throw: w.to, easy: Boolean(w.easy) };
      mem.wind = undefined;
    }
    return { orders, mem };
  }
  mem.wind = undefined;
  if (ball.state === "thrown") {
    // --- in the air between two of them: the one it is for waits where they are; the bases stay covered
    mem.chaser = undefined;
    if (s.live) cover(orders, men, ball.to, tier, runner.next);
    if (ball.to !== undefined) set(ball.to, { go: undefined, face: ball, pose: KPOSE.reach });
    return { orders, mem };
  }
  if (!s.live) {
    mem.chaser = undefined;
    giveBack();
    return { orders, mem };
  }
  if (ball.state === "loose") {
    // --- loose: whoever can get to it soonest goes for it; the bases are covered; the outfield backs the play up
    const path = ball.path ?? [];
    const end = path[path.length - 1] ?? ball;
    let best;
    for (let n = 0; n < men.length; n++) {
      let eta = Infinity;
      let spot = end;
      for (let t = 0; t < path.length; t++) {
        const p = path[t];
        if (p.y > k.catchHigh) continue;
        if (dist(men[n], p) <= tier.speed * 0.9 * t + k.catchNear * 0.7) {
          eta = t;
          spot = p;
          break;
        }
      }
      if (eta === Infinity) eta = 1000 + dist(men[n], end) / tier.speed;
      if (n === mem.chaser) eta -= 6; // whoever is on it stays on it unless someone is clearly nearer
      if (!best || eta < best.eta) best = { n, eta, spot };
    }
    mem.chaser = best.n;
    cover(orders, men, best.n, tier, runner.next);
    for (let n = 4; n < men.length; n++) {
      if (n === best.n) continue;
      const post = FIELD[n].post;
      set(n, { go: { x: (post.x + end.x) / 2, z: (post.z + end.z) / 2 }, speed: tier.speed * 0.8, face: ball, pose: KPOSE.run });
    }
    const there = dist(men[best.n], best.spot) < 0.8;
    set(best.n, { go: { x: best.spot.x, z: best.spot.z }, speed: tier.speed, face: ball, pose: there ? KPOSE.reach : KPOSE.run });
    return { orders, mem };
  }
  mem.chaser = undefined;
  if (ball.state === "held" && ball.holder !== undefined) {
    const h = ball.holder;
    const me = men[h];
    if (runner.safe || runner.on) {
      giveBack();
      return { orders, mem };
    }
    // --- a runner off their base: tag them if that is quickest, else the ball to the base ahead of them, on foot or thrown
    cover(orders, men, h, tier, runner.next);
    const base = baseAt(runner.next);
    const who = coverer(runner.next, h);
    const tag = dist(me, runner);
    const onFoot = dist(me, base) / tier.speed;
    const thrown = who !== undefined && dist(men[who], base) <= 2.5 ? tier.windup + dist(me, men[who]) / tier.throw + 2 : Infinity;
    if (tag <= 3.5 && tag / tier.speed < Math.min(onFoot, thrown)) set(h, { go: { x: runner.x, z: runner.z }, speed: tier.speed, face: runner, pose: KPOSE.carry });
    else if (onFoot <= thrown) set(h, { go: dist(me, base) > 0.3 ? base : undefined, speed: tier.speed, face: runner, pose: KPOSE.carry });
    else windTo(h, who);
  }
  return { orders, mem };
}

// Who covers a base when `busy` (the one after the ball, or holding it) cannot: its own fielder, else the pitcher.
function coverer(base, busy) {
  const own = FIELD.findIndex((f) => f.covers === (base === 0 ? 4 : base));
  if (own !== busy) return own;
  return busy === 0 ? undefined : 0;
}

// The bases covered, the one the runner is making for first: each by its own fielder, or by the pitcher when that one is busy.
function cover(orders, men, busy, tier, first) {
  const taken = new Set();
  for (const base of [first, 1, 2, 3, 4]) {
    if (base === undefined) continue;
    const who = coverer(base, busy);
    if (who === undefined || who === busy || taken.has(who)) continue;
    taken.add(who);
    const spot = baseAt(base);
    const far = dist(men[who], spot) > 0.3;
    Object.assign(orders[who], { go: far ? spot : undefined, speed: tier.speed, pose: far ? KPOSE.run : KPOSE.reach });
  }
}

/**
 * A fielder's throw: where it is aimed (the receiver's chest, or wide of it when the throw goes wrong) and the number
 * of ticks the ball is to be in the air. `rand` gives numbers in [0, 1).
 */
export function throwTo(from, to, tier, rand = Math.random, easy = false) {
  const d = dist(from, to);
  const n = Math.max(4, Math.min(40, Math.round(d / tier.throw))); // however far, no throw hangs longer than two seconds
  const wide = !easy && rand() < tier.error;
  const a = rand() * Math.PI * 2;
  const off = wide ? 2.2 : 0;
  return { to: { x: to.x + Math.cos(a) * off, y: to.y + (wide ? 1.2 : 1.1), z: to.z + Math.sin(a) * off }, ticks: n, wide };
}

/** A pitch: the ball's first move from the mound, rolled (or bounced) at home plate, a little off its middle. */
export function pitchOf(tier, rand = Math.random) {
  const from = { x: MOUND.x + 0.6, z: MOUND.z + 0.6 }; // a step towards home plate
  const side = (rand() * 2 - 1) * tier.wobble;
  const aim = { x: LOT.home.x + side * Math.SQRT1_2, z: LOT.home.z - side * Math.SQRT1_2 };
  const d = dist(from, aim);
  const bouncy = rand() < tier.bouncy;
  return { from, v: { x: ((aim.x - from.x) / d) * tier.pitch, y: bouncy ? 0.22 : 0, z: ((aim.z - from.z) / d) * tier.pitch }, bouncy };
}
