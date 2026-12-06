// Hockey in the Sports dimension (0.1.414; pure): Frostfall at the end of the light blue tunnel, a frozen lake in a
// cave of ice with a rink cleared on it inside banks of snow, and the rules of a game of four against four. Austin,
// 6 Dec: "plenty of tunnels that lead to games like ... hockey ..." and "I want these sports to be clean, smooth, and
// the spaces you play to be unique and cool". Everything is measured as the clubhouse is (sports/hubRules.js): from
// the middle of the hall's floor, y 0 where feet stand.
//
// It is ice: everybody glides. The puck is never held. Whoever reaches a free puck has it on their stick, and it
// slides ahead of them the way they face; a jump shoots it where they look. The boards are round at the corners and
// the goals stand out from the ends, so a puck sent along the boards runs round behind the net. The puck's whole way
// is reckoned here (the rink's edge and the nets are lines, not blocks), so what the athletes expect of it is what it
// does. The others take the puck off a player only by a check that shows itself first, and a check does not win the
// puck: it knocks it loose.
import { BOARD, boardRows } from "./basketballRules.js";
import { GAMES, TUNNEL } from "./hubRules.js";
import { lungeOf } from "./flagRules.js";

/** The cave's plan: raise it when the plan changes, and the cave is built again. */
export const FROST_V = 1;

const ROCK = "minecraft:stone";
const ICE = "minecraft:packed_ice";
const BLUE = "minecraft:blue_ice";
const SNOW = "minecraft:snow";
const WOOD = "minecraft:spruce_planks";
const SEAT = "minecraft:spruce_slab";
const FENCE = "minecraft:spruce_fence";
const LANTERN = "minecraft:lantern";
const PAINT = "minecraft:light_blue_concrete";
const BARS = "minecraft:iron_bars";
const BAR_RED = "minecraft:red_stained_glass_pane";
const LAMP = "minecraft:light_block_15";
const BOARD_OFF = "minecraft:black_concrete";

/** The cave's measures, in block columns unless said. */
export const FROST = {
  box: { x0: 35, x1: 83, z0: -23, z1: 23, y0: -3, y1: 17 }, // everything it is
  rink: { x0: 41, x1: 77, z0: -8, z1: 8 }, // the cleared ice inside the banks
  round: 4.5, // the corners' radius (blocks)
  net: { line: 14, deep: 1, half: 2, high: 2 }, // a goal: its line this far from the middle, and its mouth
  crease: 2.5, // the blue half circle in front of each goal
  lines: 6, // the two blue lines: this far either side of the middle
  circle: 3, // the ring round the middle dot
  gate: { x: 40, z0: -1, z1: 1 }, // the gap in the bank behind the near goal
  cave: { a: 24.2, b: 20.5 }, // the cave's half length and half width
  wallZ: 19, // the flat faces the scoreboards hang on, either side
  top: 16,
  table: { x: 38, y: 0, z: 3 }, // the scorer's table: a lectern on the ledge by the way in
  sign: { x: 38, y: 0, z: 4, turn: 4 },
  posts: [44, 50, 56, 62, 68, 74], // lanterns on posts along both banks
  benches: [{ x0: 51, x1: 56 }, { x0: 62, x1: 67 }], // on the far shore
  fall: { x: 82, z0: -3, z1: 3 }, // the frozen waterfall on the end wall
};

const game = GAMES.find((g) => g.id === "hockey");
void game;
const wrap = (n, m) => ((n % m) + m) % m;

/** The middle of the rink (a point), and half its length and half its width, board to board. */
export const MID = { x: (FROST.rink.x0 + FROST.rink.x1 + 1) / 2, z: (FROST.rink.z0 + FROST.rink.z1 + 1) / 2 };
export const HALF = { long: (FROST.rink.x1 + 1 - FROST.rink.x0) / 2, wide: (FROST.rink.z1 + 1 - FROST.rink.z0) / 2 };
/** A goal: how far its line is from the middle, how deep its net, half its mouth, and its height. */
export const NET = FROST.net;

/** The area of columns to load to build the cave or play in it. */
export function frostArea() {
  return { from: { x: FROST.box.x0 - 1, z: FROST.box.z0 - 1 }, to: { x: FROST.box.x1 + 1, z: FROST.box.z1 + 1 } };
}

/** Whether a point is anywhere in the cave. */
export function inFrost(p) {
  const b = FROST.box;
  return p.x >= b.x0 && p.x <= b.x1 + 1 && p.z >= b.z0 && p.z <= b.z1 + 1 && (p.y === undefined || (p.y >= b.y0 - 2 && p.y <= b.y1 + 4));
}

/**
 * How far outside the rink's edge a point is (less than nothing: inside). The edge is a rectangle with round corners;
 * `inset` draws it that much smaller.
 */
export function rinkOut(p, inset = 0) {
  const hx = HALF.long - inset;
  const hz = HALF.wide - inset;
  const r = Math.max(0, FROST.round - inset);
  const ax = Math.abs(p.x - MID.x);
  const az = Math.abs(p.z - MID.z);
  if (ax > hx - r && az > hz - r) return Math.hypot(ax - (hx - r), az - (hz - r)) - r;
  return Math.max(ax - hx, az - hz);
}

// What the cave's walls and roof are made of at a block: ice, with outcrops of rock and veins of blue; rock behind
// the frozen waterfall, so that it shows.
function wallAt(x, y, z) {
  if (x >= FROST.fall.x - 2 && Math.abs(z) <= 7) return ROCK;
  if (rough(x + y * 0.7, z + y * 0.4, 5, 9) > 0.6) return ROCK;
  return hash(x + y, z - y, 3) < 0.1 ? BLUE : ICE;
}

// A number from 0 to 1 that is always the same for the same column: the cave's unevenness.
function hash(x, z, n = 0) {
  const s = Math.sin(x * 12.9898 + z * 78.233 + n * 37.719) * 43758.5453;
  return s - Math.floor(s);
}
// ... smoothed over `size` columns
function rough(x, z, size, n = 0) {
  const gx = Math.floor(x / size);
  const gz = Math.floor(z / size);
  const fx = x / size - gx;
  const fz = z / size - gz;
  const a = hash(gx, gz, n) * (1 - fx) + hash(gx + 1, gz, n) * fx;
  const b = hash(gx, gz + 1, n) * (1 - fx) + hash(gx + 1, gz + 1, n) * fx;
  return a * (1 - fz) + b * fz;
}

// How far out a column is in the cave: 0 at its middle, 1 at its wall.
function outIn(x, z) {
  const c = FROST.cave;
  return ((x + 0.5 - MID.x) / c.a) ** 4 + (z / c.b) ** 4;
}

/** Whether a column is open cave (air over a floor), not rock. */
export function inCave(x, z) {
  const b = FROST.box;
  if (x <= b.x0 || x >= b.x1 || z <= b.z0 || z >= b.z1) return false;
  if (x <= 38 && Math.abs(z) <= 3) return true; // the ledge at the tunnel's mouth
  if (x >= 42 && x <= 76) return Math.abs(z) < FROST.wallZ; // the faces the scoreboards hang on
  return outIn(x, z) <= 0.93 + rough(x, z, 4, 1) * 0.14;
}

/** The height of the cave's roof over a column: its lowest block. */
export function roofY(x, z) {
  const s = Math.min(1, outIn(x, z));
  return Math.max(6, Math.min(FROST.top - 1, Math.round(6.5 + 8.5 * Math.sqrt(1 - s) + (rough(x, z, 3, 2) - 0.5) * 1.8)));
}

/** The scoreboards: one on each long wall, facing the ice. */
export const FROST_BOARDS = { north: { z: -FROST.wallZ, x0: 44, step: 1 }, south: { z: FROST.wallZ, x0: 74, step: -1 } };
const BOARD_TOP = 10;
const BOARD_LIT = { h: "minecraft:sea_lantern", a: "minecraft:shroomlight", c: "minecraft:ochre_froglight", ".": BOARD_OFF };

// What kind of floor a cave column has: "ice" (the rink), "bank" (the snow round it), "shore".
function floorOf(x, z) {
  const out = (cx, cz) => rinkOut({ x: cx + 0.5, z: cz + 0.5 });
  if (out(x, z) < 0.5) return "ice";
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if ((dx || dz) && out(x + dx, z + dz) < 0.5) return "bank";
  return "shore";
}

// The marks in the ice: lines, the ring round the middle, the creases.
function markAt(x, z) {
  const dx = x + 0.5 - MID.x;
  const dz = z + 0.5 - MID.z;
  if (dx === 0 || Math.abs(dx) === FROST.lines) return true;
  const r = Math.hypot(dx, dz);
  if (r >= FROST.circle - 0.5 && r < FROST.circle + 0.5) return true;
  const g = Math.abs(dx) - NET.line; // past a goal's line
  return g < 0 && Math.hypot(g, dz) <= FROST.crease;
}

/** The blocks of the two goals: bars two high in a U open to the middle, a red bar round the top. */
export function netCells() {
  const out = [];
  for (const s of [1, -1]) {
    const gx = Math.floor(MID.x + s * NET.line); // the column the goal's line runs through
    const bx = gx + s; // the back's column
    for (let z = -NET.half; z <= NET.half; z++) {
      for (let y = 0; y < NET.high; y++) {
        out.push({ x: bx, y, z, id: BARS });
        if (Math.abs(z) === NET.half) out.push({ x: gx, y, z, id: BARS });
      }
      out.push({ x: bx, y: NET.high, z, id: BAR_RED });
      out.push({ x: gx, y: NET.high, z, id: BAR_RED });
    }
  }
  return out;
}

/**
 * Every block of the cave: a Map of "x,y,z" to the block's id. Air is left out: a cave built over an older plan is
 * cleared first.
 */
export function frostCells() {
  const m = new Map();
  const put = (x, y, z, id) => m.set(`${x},${y},${z}`, id);
  const { box, gate, fall } = FROST;
  const around = (x, z, fn) => {
    let best;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if (inCave(x + dx, z + dz)) best = Math.max(best ?? -9, fn(x + dx, z + dz));
    return best;
  };
  for (let x = box.x0; x <= box.x1; x++) {
    for (let z = box.z0; z <= box.z1; z++) {
      if (!inCave(x, z)) {
        // rock: only what is seen, the wall round the cave, as high as the roof it meets
        const top = around(x, z, roofY);
        if (top === undefined) continue;
        const door = x === box.x0 && Math.abs(z) <= 3; // the tunnel's end and its doorway (up to its roof) are the clubhouse's
        for (let y = door ? TUNNEL.high + 1 : -1; y <= top; y++) put(x, y, z, wallAt(x, y, z));
        continue;
      }
      // the roof: from its lowest block up to its neighbours', so that no gap shows between them
      const r = roofY(x, z);
      for (let y = r; y <= around(x, z, roofY); y++) put(x, y, z, wallAt(x, y, z));
      const kind = floorOf(x, z);
      const h = hash(x, z);
      if (kind === "ice") {
        put(x, -1, z, markAt(x, z) ? BLUE : ICE);
        if (wrap(x - 41, 6) === 3 && wrap(z + 8, 5) === 2) put(x, 6, z, LAMP);
        // short icicles high over the ice
        if (h < 0.05 && r >= 9) put(x, r - 1, z, ICE);
        continue;
      }
      if (kind === "bank") {
        put(x, -1, z, SNOW);
        if (!(x === gate.x && z >= gate.z0 && z <= gate.z1)) put(x, 0, z, SNOW);
        continue;
      }
      // the shore: snow, with the odd patch of bare ice and of rock
      const ledge = x <= 39 && Math.abs(z) <= 2; // the way from the tunnel to the gate: boards, the tunnel's line down the middle
      put(x, -1, z, ledge ? (z === 0 ? PAINT : WOOD) : h > 0.93 ? ICE : h > 0.86 ? ROCK : SNOW);
      if (wrap(x, 5) === 2 && wrap(z, 5) === 2 && r >= 6) put(x, 4, z, LAMP);
      const far = rinkOut({ x: x + 0.5, z: z + 0.5 });
      const clear = ledge || (x <= 40 && Math.abs(z) <= 5); // nothing stands by the way in
      if (clear) continue;
      // icicles from the roof, longer near the walls; ice standing up from the floor in the far corners
      const hang = hash(x, z, 5);
      if (hang < 0.11 && far > 1.5) {
        const len = 1 + Math.floor(hash(x, z, 6) * Math.min(4, r - 5));
        for (let i = 1; i <= len; i++) put(x, r - i, z, i === len && len > 1 ? BLUE : ICE);
      }
      if (hash(x, z, 7) < 0.07 && far > 5.5 && Math.abs(z) < FROST.wallZ - 1) {
        const len = 1 + Math.floor(hash(x, z, 8) * 2.2);
        for (let y = 0; y < len; y++) put(x, y, z, y === len - 1 && len > 1 ? BLUE : ICE);
      } else if (h < 0.45 && far > 1.2 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => !inCave(x + dx, z + dz))) put(x, 0, z, SNOW); // a drift at the wall's foot
    }
  }
  // the goals
  for (const c of netCells()) put(c.x, c.y, c.z, c.id);
  // lanterns on posts along both banks
  for (const x of FROST.posts) {
    for (const z of [FROST.rink.z0 - 2, FROST.rink.z1 + 2]) {
      put(x, -1, z, SNOW);
      put(x, 0, z, FENCE);
      put(x, 1, z, FENCE);
      put(x, 2, z, LANTERN);
    }
  }
  // the benches on the far shore: a seat, a rail behind it
  for (const b of FROST.benches) {
    for (let x = b.x0; x <= b.x1; x++) {
      const z = FROST.rink.z0 - 4;
      put(x, -1, z, SNOW);
      put(x, -1, z - 1, SNOW);
      put(x, 0, z, SEAT);
      put(x, 0, z - 1, FENCE);
    }
  }
  // the frozen waterfall: down the end wall from the roof, wider at its foot
  for (let z = fall.z0; z <= fall.z1; z++) {
    const edge = z === fall.z0 || z === fall.z1;
    for (let x = fall.x; x >= fall.x - 2; x--) {
      const depth = fall.x - x; // 0 against the wall
      if (!inCave(x, z)) continue;
      const top = depth === 0 ? roofY(x, z) - 1 : depth === 1 && !edge ? Math.min(roofY(x, z) - 1, 7 - Math.abs(z)) : Math.abs(z) <= 1 ? 1 : -2;
      for (let y = -1; y <= top; y++) put(x, y, z, wrap(z * 3 + y + depth, 4) === 0 || (depth === 1 && wrap(y + z, 3) === 0) ? ICE : BLUE);
    }
  }
  // the scoreboards, dark until a game lights them
  for (const b of Object.values(FROST_BOARDS)) {
    for (let c = 0; c < BOARD.width; c++) for (let row = 0; row < BOARD.height; row++) put(b.x0 + c * b.step, BOARD_TOP - row, b.z, BOARD_OFF);
  }
  put(FROST.table.x, -1, FROST.table.z, SNOW);
  put(FROST.sign.x, -1, FROST.sign.z, SNOW);
  m.delete(`${FROST.sign.x},0,${FROST.sign.z}`);
  put(FROST.table.x, FROST.table.y, FROST.table.z, "minecraft:lectern");
  return m;
}

// What is set after the rest: the seats, then bars, posts and lanterns (they join what is beside
// or under them), then the lectern.
const lateOf = (id) => (id === "minecraft:lectern" ? 4 : id === LANTERN ? 3 : id === BARS || id === BAR_RED || id === FENCE ? 2 : id === SEAT ? 1 : 0);

/** The cave's plan in lists of at most `batch` blocks of one kind, in the order they must be set. */
export function frostBatches(batch = 2048) {
  const by = new Map();
  for (const [k, id] of frostCells()) {
    const [x, y, z] = k.split(",").map(Number);
    if (!by.has(id)) by.set(id, []);
    by.get(id).push({ x, y, z });
  }
  const out = [];
  for (const id of [...by.keys()].sort((a, b) => lateOf(a) - lateOf(b) || (a < b ? -1 : 1))) {
    const cells = by.get(id);
    for (let i = 0; i < cells.length; i += batch) out.push({ id, cells: cells.slice(i, i + batch) });
  }
  return out;
}

/**
 * The boxes that empty the cave before it is built over an older plan (each under 32768 blocks; top first): all of it
 * but the columns the tunnel ends in.
 */
export function frostClears() {
  const b = FROST.box;
  const parts = [
    { x0: b.x0 + 1, x1: b.x1, z0: b.z0, z1: b.z1 },
    { x0: b.x0, x1: b.x0, z0: b.z0, z1: -4 },
    { x0: b.x0, x1: b.x0, z0: 4, z1: b.z1 },
  ];
  const out = [];
  for (let y = b.y1; y >= b.y0; y -= 4) for (const p of parts) out.push({ from: { x: p.x0, y: Math.max(b.y0, y - 3), z: p.z0 }, to: { x: p.x1, y, z: p.z1 } });
  // and over the doorway, above the tunnel's roof
  out.push({ from: { x: b.x0, y: TUNNEL.high + 1, z: -3 }, to: { x: b.x0, y: b.y1, z: 3 } });
  return out;
}

/** The board's picture: the player's goals on the left, the other side's on the right, the seconds left between. */
export function frostRows(home, away, ticks) {
  return boardRows(home, away, ticks);
}

/** The lamps to change to turn one picture into another, on both boards: lists of blocks by id. */
export function frostBoardChanges(before, after) {
  const by = new Map();
  for (let r = 0; r < BOARD.height; r++) {
    for (let c = 0; c < BOARD.width; c++) {
      const ch = after[r][c];
      if (before && before[r][c] === ch) continue;
      const id = BOARD_LIT[ch] ?? BOARD_OFF;
      if (!by.has(id)) by.set(id, []);
      for (const b of Object.values(FROST_BOARDS)) by.get(id).push({ x: b.x0 + c * b.step, y: BOARD_TOP - r, z: b.z });
    }
  }
  return [...by].map(([id, cells]) => ({ id, cells }));
}

// ---------------------------------------------------------------------------------------------------------------
// The rink. "home" is the player's side: it keeps the near goal (by the way in) and attacks the far one.

const DIR = { home: 1, away: -1 }; // the way a side attacks, along x

export const other = (side) => (side === "home" ? "away" : "home");
/** The point `f` blocks from the middle towards the goal a side attacks (less than nothing: towards its own) and `w` across. */
export const spot = (side, f, w) => ({ x: MID.x + DIR[side] * f, z: MID.z + w });
/** A point as a side sees it: how far towards the goal it attacks, how far across. */
export const fw = (side, p) => ({ f: (p.x - MID.x) * DIR[side], w: p.z - MID.z });
/** The middle of the mouth of the goal a side attacks, and of the one it keeps. */
export const goalOf = (side) => spot(side, NET.line, 0);
export const ownGoal = (side) => spot(side, -NET.line, 0);

/**
 * The puck. Speeds are blocks a tick. radius: half its width. net: how near the middle of a bar or a post its own
 * middle gets. slide: of its speed kept each tick on the ice. wall: of its speed into a board kept coming off it; rub:
 * of its speed along the board kept. post: off a post. floor: of a fall kept by a bounce on the ice. keeps: of its
 * speed left once it is in a goal.
 */
export const PUCK = { radius: 0.2, net: 0.27, edge: 0.3, g: 0.04, slide: 0.985, wall: 0.55, rub: 0.97, post: 0.6, floor: 0.2, settle: 0.12, still: 0.012, max: 1.4, keeps: 0.12, netDrag: 0.8, kind: 7, name: "Puck" };

/** The numbers of the game. Speeds are blocks a tick, times ticks. */
export const HOC = {
  need: 3, // goals that win
  time: 20 * 60 * 4, // ... or the most when this is up
  extra: 20 * 60 * 2, // level then: this much longer, and the next goal wins
  reach: 1.0, // how near a player's middle a free puck must come to be theirs
  reachAi: 0.85, // ... an athlete's
  reachKeeper: 0.95, // ... a goalie's
  steal: 0.8, // a player takes another's puck by getting this near it ...
  front: 0.25, // ... from this far in front of its owner's middle at least: a body between is a shield
  high: 1.0, // a puck this far over the ice at most can be played
  highKeeper: 1.7,
  air: 0.2, // feet this far off the ice make a touch a shot
  lead: 0.8, // a puck on a stick slides this far ahead of whoever has it
  spring: 0.45, // ... and is pulled there by this much of what it is short, each tick
  carryMax: 0.7, // ... no faster than this
  fresh: 8, // whoever sent a puck off cannot have it again for this long
  shy: 16, // ... and whoever had it knocked off their stick, for this long
  settle: 8, // a puck just won cannot be taken by a touch for this long
  check: 0.95, // a rush that passes this near the puck knocks it loose
  loose: 0.3, // ... at this speed
  shot: 0.95, // the speed of a player's shot, looking level
  soft: 0.4, // ... looking well down
  pitchSoft: 40, // degrees down that count as well down
  liftFrom: 4, // a look higher than this lifts the puck ...
  liftMax: 14, // ... and one higher than this lifts it no more
  cone: 10, // a shot within this many degrees of a partner goes onto their stick
  passNear: 3, // ... one this far off at least
  passFar: 26, // ... and this far at most
  passEnd: 0.4, // the speed a pass arrives with
  slow: 0, // the slowness a player carries the puck with (the effect's strength: 0 is the first)
  dead: 70, // between a goal and the puck back on the dot
  wait: 200, // a face-off the player does not come to is taken by a partner after this long
  set: [14, 34], // the whistle goes this long (somewhere between) after the player is at the ring
  ring: [1.3, 3.6], // at the ring: this far from the dot, on their own side
  ringW: 2, // ... and this far to either side at most
  mine: 12, // a face-off a partner takes is the two centres' own for this long
  hold: 22, // a goalie keeps a puck it has covered this long before it plays it
  freeze: 0.5, // a puck slower than this a goalie covers; a faster one comes off its pads
  stuck: 160, // an athlete that has had the puck this long does something with it
  crease: 3.2, // a goalie's ground: this far from the middle of its goal
  keep: 0.7, // nobody skates nearer the boards than this
};

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const unit = (from, to) => {
  const d = dist(from, to);
  return d > 1e-6 ? { x: (to.x - from.x) / d, z: (to.z - from.z) / d } : { x: 0, z: 0 };
};
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const turned = (d, a) => ({ x: d.x * Math.cos(a) - d.z * Math.sin(a), z: d.x * Math.sin(a) + d.z * Math.cos(a) });

/** The lines of the two nets: each { a, b } from one end to the other (points). Their ends by the mouth are the posts. */
export const NET_LINES = [1, -1].flatMap((s) => {
  const line = MID.x + s * NET.line;
  const back = line + s * NET.deep;
  return [
    { a: { x: line, z: MID.z - NET.half }, b: { x: back, z: MID.z - NET.half }, s },
    { a: { x: line, z: MID.z + NET.half }, b: { x: back, z: MID.z + NET.half }, s },
    { a: { x: back, z: MID.z - NET.half }, b: { x: back, z: MID.z + NET.half }, s },
  ];
});

// The nearest point of a net's line to a point, and how far along it that is (0 at its first end: a post).
function nearOn(l, p) {
  const dx = l.b.x - l.a.x;
  const dz = l.b.z - l.a.z;
  const t = clamp(((p.x - l.a.x) * dx + (p.z - l.a.z) * dz) / (dx * dx + dz * dz), 0, 1);
  return { x: l.a.x + dx * t, z: l.a.z + dz * t, t };
}

/** The inward push that brings a point back inside the rink's edge drawn `inset` smaller: { x, z, n } (n the way in), or undefined inside. */
export function rinkPush(p, inset) {
  const out = rinkOut(p, inset);
  if (out <= 0) return undefined;
  const hx = HALF.long - inset;
  const hz = HALF.wide - inset;
  const r = Math.max(0, FROST.round - inset);
  const dx = p.x - MID.x;
  const dz = p.z - MID.z;
  const ax = Math.abs(dx);
  const az = Math.abs(dz);
  let n;
  if (ax > hx - r && az > hz - r) {
    const ox = ax - (hx - r);
    const oz = az - (hz - r);
    const d = Math.hypot(ox, oz) || 1;
    n = { x: (-Math.sign(dx) * ox) / d, z: (-Math.sign(dz) * oz) / d };
  } else if (ax - hx > az - hz) n = { x: -Math.sign(dx), z: 0 };
  else n = { x: 0, z: -Math.sign(dz) };
  return { x: p.x + n.x * out, z: p.z + n.z * out, n };
}

/** A point kept on the ice inside the boards and out of the nets: where a puck on a stick may be. */
export function keepPuck(p, k = PUCK) {
  let q = { x: p.x, z: p.z };
  const push = rinkPush(q, k.edge);
  if (push) q = { x: push.x, z: push.z };
  for (const l of NET_LINES) {
    const c = nearOn(l, q);
    const d = Math.hypot(q.x - c.x, q.z - c.z);
    if (d >= k.net) continue;
    const n = d > 1e-6 ? { x: (q.x - c.x) / d, z: (q.z - c.z) / d } : { x: -l.s, z: 0 };
    q = { x: c.x + n.x * k.net, z: c.z + n.z * k.net };
  }
  return q;
}

/** Whether a point is in a net (behind a goal's line, between its bars). */
export function inNet(p) {
  const f = Math.abs(p.x - MID.x) - NET.line;
  return f > 0 && f < NET.deep && Math.abs(p.z - MID.z) < NET.half;
}

/**
 * Whether a puck that went from `a` to `b` crossed a goal's line on the way, between the posts and under the bar: the
 * side that has SCORED, or undefined.
 */
export function goalBy(a, b, k = PUCK) {
  for (const s of [1, -1]) {
    const line = MID.x + s * NET.line;
    const f0 = (a.x - line) * s;
    const f1 = (b.x - line) * s;
    if (f0 >= 0 || f1 < 0) continue;
    const t = f0 / (f0 - f1);
    const w = a.z + (b.z - a.z) * t - MID.z;
    const y = a.y + (b.y - a.y) * t;
    if (Math.abs(w) < NET.half - k.net && y - k.radius < NET.high) return s > 0 ? "home" : "away";
  }
  return undefined;
}

/**
 * One tick of a free puck: from `c` (its middle) with the move `v`. It slides on the ice, comes off the boards (round
 * the corners it keeps to them), off the bars and posts of the nets, and falls if it was lifted. Returns { c, v, hit,
 * speed, goal }: hit "board" | "post" | "net" | "ice" (the hardest thing met, at `speed`), goal the side that has
 * SCORED when it crossed a goal's line between the posts this tick.
 */
export function puckStep(c, v, k = PUCK) {
  const sp = Math.hypot(v.x, v.z);
  const n = Math.max(1, Math.ceil(sp / 0.18));
  let q = { x: c.x, y: c.y, z: c.z };
  let u = { x: v.x, y: v.y, z: v.z };
  let hit;
  let speed = 0;
  let goal;
  const met = (what, s) => {
    if (s > speed) {
      speed = s;
      hit = what;
    }
  };
  for (let i = 0; i < n; i++) {
    const p = { x: q.x + u.x / n, y: q.y + u.y / n, z: q.z + u.z / n };
    // a goal's line, between the posts and under the bar
    if (!goal) goal = goalBy(q, p, k);
    // the bars and the posts
    if (p.y - k.radius < NET.high) {
      for (const l of NET_LINES) {
        const e = nearOn(l, p);
        const d = Math.hypot(p.x - e.x, p.z - e.z);
        if (d >= k.net) continue;
        let nx;
        let nz;
        if (d > 1e-6) {
          nx = (p.x - e.x) / d;
          nz = (p.z - e.z) / d;
        } else {
          const b = Math.hypot(u.x, u.z) || 1;
          nx = -u.x / b;
          nz = -u.z / b;
        }
        p.x = e.x + nx * k.net;
        p.z = e.z + nz * k.net;
        const vn = u.x * nx + u.z * nz;
        if (vn < 0) {
          const post = e.t === 0 && l.a.x !== l.b.x;
          const keep = post ? k.post : k.wall * 0.5; // a net gives: little comes back off it
          u.x -= (1 + keep) * vn * nx;
          u.z -= (1 + keep) * vn * nz;
          met(post ? "post" : "net", -vn);
        }
      }
    }
    // the boards
    const push = rinkPush(p, k.edge);
    if (push) {
      p.x = push.x;
      p.z = push.z;
      const vn = u.x * push.n.x + u.z * push.n.z;
      if (vn < 0) {
        const tx = u.x - vn * push.n.x;
        const tz = u.z - vn * push.n.z;
        const hard = -vn > 0.06; // a puck that only runs along the boards loses nothing to them
        const rub = hard ? k.rub : 1;
        u.x = tx * rub - vn * k.wall * push.n.x;
        u.z = tz * rub - vn * k.wall * push.n.z;
        if (hard) met("board", -vn);
      }
    }
    q = p;
  }
  // the ice, or the air over it
  if (q.y <= k.radius + 1e-9 && u.y <= 0) {
    q.y = k.radius;
    if (u.y < -k.settle) {
      met("ice", -u.y);
      u.y = -u.y * k.floor;
    } else u.y = 0;
    u.x *= k.slide;
    u.z *= k.slide;
    if (Math.hypot(u.x, u.z) < k.still && u.y === 0) u = { x: 0, y: 0, z: 0 };
  } else u.y -= k.g;
  return { c: q, v: u, hit, speed, goal };
}

/** A free puck's way over the next `n` ticks: where its middle is after each (pts[0] is now). It ends at a goal. */
export function puckPath(c, v, n = 40, k = PUCK) {
  /** @type {{ x: number, y: number, z: number }[] & { goal?: string }} */
  const pts = [{ x: c.x, y: c.y, z: c.z }];
  let s = { c, v };
  for (let i = 1; i <= n; i++) {
    s = puckStep(s.c, s.v, k);
    pts.push(s.c);
    if (s.goal) {
      pts.goal = s.goal;
      break;
    }
  }
  return pts;
}

/**
 * The first tick a body could be at a free puck: `m` is { x, z }, `speed` what it skates at, `reach` how near it has
 * to get, `lag` ticks before it starts. Returns { t, at } (t past the path's end: it cannot).
 */
export function meet(m, path, speed, reach = HOC.reachAi, lag = 0, high = HOC.high) {
  for (let t = 0; t < path.length; t++) {
    const p = path[t];
    if (p.y - PUCK.radius > high) continue;
    if (dist(m, p) <= speed * Math.max(0, t - lag) + reach) return { t, at: p };
  }
  const end = path[path.length - 1];
  return { t: path.length + Math.ceil(dist(m, end) / Math.max(0.05, speed)), at: end };
}

/** The speed to send a puck along the ice so that it gets `d` blocks away still going at `end`. */
export function passSpeed(d, end = HOC.passEnd, k = PUCK) {
  return d * (1 - k.slide) + end;
}

/**
 * Where a puck on somebody's stick goes this tick: `m` is the body ({ x, z }), `dir` the way it faces (a unit vector
 * over the ice), `mv` its own move ({ x, z }), `c` the puck's middle. The puck is pulled to a point ahead of the
 * body, and kept on the ice. Returns where its middle is then, and its move.
 */
export function carryPuck(m, dir, mv, c, k = HOC) {
  const want = { x: m.x + dir.x * k.lead, z: m.z + dir.z * k.lead };
  let x = (mv?.x ?? 0) + (want.x - c.x) * k.spring;
  let z = (mv?.z ?? 0) + (want.z - c.z) * k.spring;
  const s = Math.hypot(x, z);
  if (s > k.carryMax) {
    x = (x / s) * k.carryMax;
    z = (z / s) * k.carryMax;
  }
  const at = keepPuck({ x: c.x + x, z: c.z + z });
  return { c: { x: at.x, y: PUCK.radius, z: at.z }, v: { x: at.x - c.x, y: 0, z: at.z - c.z } };
}

/** The way a look faces over the ground (a unit vector), or `back` when it looks straight up or down. */
export function flatOf(dir, back = { x: 0, z: 1 }) {
  const f = Math.hypot(dir.x, dir.z);
  return f > 0.05 ? { x: dir.x / f, z: dir.z / f } : back;
}

/**
 * A player's shot. `dir` is their look (a unit vector), `c` the puck, `mates` their own side's others ({ id, x, z,
 * vx, vz }). Level it is hard along the ice; a little up it is lifted; well down it is soft. A shot that looks close
 * by a partner goes onto that partner's stick, weighted to get there. Returns { v, to } (to: the partner's id).
 */
export function shotOf(dir, c, mates = [], k = HOC) {
  const flat = flatOf(dir);
  const up = (Math.asin(clamp(dir.y, -1, 1)) * 180) / Math.PI;
  if (up <= 12) {
    let best;
    for (const m of mates) {
      const d = dist(c, m);
      if (d < k.passNear || d > k.passFar) continue;
      const to = unit(c, m);
      const off = (Math.acos(clamp(to.x * flat.x + to.z * flat.z, -1, 1)) * 180) / Math.PI;
      if (off <= k.cone && (!best || off < best.off)) best = { m, off, d };
    }
    if (best && up > -k.pitchSoft / 2) {
      // onto the stick: where they will be when it gets there
      let at = { x: best.m.x, z: best.m.z };
      let speed = k.shot;
      for (let i = 0; i < 2; i++) {
        const d = dist(c, at);
        speed = clamp(passSpeed(d), k.soft, k.shot);
        const t = Math.min(30, d / Math.max(0.2, speed * 0.9));
        at = { x: best.m.x + (best.m.vx ?? 0) * t, z: best.m.z + (best.m.vz ?? 0) * t };
      }
      const to = unit(c, at);
      return { v: { x: to.x * speed, y: 0, z: to.z * speed }, to: best.m.id };
    }
  }
  if (up <= k.liftFrom) {
    const t = clamp(-up / k.pitchSoft, 0, 1);
    const speed = k.shot + (k.soft - k.shot) * t;
    return { v: { x: flat.x * speed, y: 0, z: flat.z * speed }, to: undefined };
  }
  const a = (Math.min(up, k.liftMax) * Math.PI) / 180;
  return { v: { x: flat.x * k.shot * Math.cos(a), y: k.shot * Math.sin(a), z: flat.z * k.shot * Math.cos(a) }, to: undefined };
}

// How far in front of a puck's owner a body is: along the way from the owner's middle to the puck.
function ahead(owner, c, m) {
  const d = Math.hypot(c.x - owner.x, c.z - owner.z);
  if (d < 0.2) return 1; // the puck is under them: no shield
  return ((m.x - owner.x) * (c.x - owner.x) + (m.z - owner.z) * (c.z - owner.z)) / d;
}

/** Whether a point is on the ground a side's goalie keeps: near the middle of its goal, in front of its line. */
export function inCrease(side, p, k = HOC) {
  const q = fw(side, p);
  return q.f >= -NET.line && Math.hypot(q.f + NET.line, q.w) <= k.crease;
}

/**
 * Who has the puck after this tick, if that changes.
 *   s.now      the tick
 *   s.puck     { c, v, owner, gotAt, kicker, kickAt, lost, lostAt }: owner the id of whoever has it on their stick,
 *              gotAt when they got it; kicker and kickAt who last sent it off and when; lost and lostAt who last had
 *              it knocked off their stick and when
 *   s.bodies   [{ id, side, role, x, z, up, human, tier, state, held }]: role "field" | "keeper"; state "dash" while
 *              in a check's rush; held: a goalie with the puck under it
 * Returns undefined, or { id, how }: how "control" (a free puck), "steal" (a player's touch on another's puck),
 * "check" (a rush: the puck is knocked loose, and nobody has it), "cover" (a goalie on a slow puck, or on one brought
 * too near), "rebound" (a hard puck off a goalie's pads: nobody has it), "deflect" (a puck too hard for an athlete:
 * it comes off them, and nobody has it).
 */
export function takerOf(s, k = HOC) {
  const b = s.puck;
  const owner = b.owner !== undefined ? s.bodies.find((m) => m.id === b.owner) : undefined;
  if (owner) {
    if (owner.held) return undefined; // under a goalie
    let got;
    for (const m of s.bodies) {
      if (m.side === owner.side) continue;
      const d = dist(m, b.c);
      let how;
      if (!m.human && m.state === "dash" && d <= k.check) how = "check";
      else if (s.now - b.gotAt < k.settle) continue;
      else if (m.human && d <= k.steal && ahead(owner, b.c, m) >= k.front) how = "steal";
      else if (m.role === "keeper" && d <= k.reachKeeper && inCrease(m.side, b.c)) how = "cover";
      if (how && (!got || d < got.d)) got = { id: m.id, how, d };
    }
    return got && { id: got.id, how: got.how };
  }
  if (inNet(b.c)) return undefined;
  let got;
  for (const m of s.bodies) {
    if (m.id === b.kicker && s.now - b.kickAt < k.fresh) continue;
    if (m.id === b.lost && s.now - b.lostAt < k.shy) continue;
    const keeper = m.role === "keeper";
    const reach = m.human ? k.reach : keeper ? k.reachKeeper : k.reachAi;
    const y = b.c.y - PUCK.radius - (m.up ?? 0);
    if (y > (keeper ? k.highKeeper : k.high) || y < -0.4) continue;
    const d = dist(m, b.c);
    if (d <= reach && (!got || d < got.d)) got = { m, d };
  }
  if (!got) return undefined;
  const m = got.m;
  const speed = Math.hypot(b.v.x, b.v.y, b.v.z);
  if (m.role === "keeper") return { id: m.id, how: speed > k.freeze ? "rebound" : "cover" };
  if (!m.human && speed > m.tier.control) return { id: m.id, how: "deflect" };
  return { id: m.id, how: "control" };
}

/** The move of a puck that comes off an athlete it was too hard for: back the way it came, slower. */
export function deflectOf(v, rand = Math.random) {
  const d = turned({ x: -v.x, z: -v.z }, (rand() - 0.5) * 1.6);
  return { x: d.x * 0.35, y: 0, z: d.z * 0.35 };
}

/** The move of a puck knocked loose by a check: on the way of the rush, more or less. `dir` is the rush's way. */
export function looseOf(dir, rand = Math.random, k = HOC) {
  const d = turned(dir, (rand() - 0.5) * 1.3);
  const s = k.loose * (0.8 + rand() * 0.4);
  return { x: d.x * s, y: 0, z: d.z * s };
}

/**
 * The move of a hard puck off a goalie's pads: out from the goal, turned to one side. `cfg` is the goalie's numbers:
 * steer [least, most] radians it turns the puck aside (a good one sends it to the corners), bounce how much of the
 * puck's speed comes back.
 */
export function reboundOf(side, c, v, cfg, rand = Math.random) {
  const out = unit(ownGoal(side), c);
  const base = out.x || out.z ? out : { x: DIR[side], z: 0 };
  const q = fw(side, c);
  const way = (Math.abs(q.w) < 0.25 ? (rand() < 0.5 ? -1 : 1) : Math.sign(q.w)) * DIR[side];
  const a = cfg.steer[0] + rand() * (cfg.steer[1] - cfg.steer[0]);
  let d = turned(base, way * a);
  if (d.x * DIR[side] < 0.12) {
    // never back into its own goal
    d = { x: DIR[side] * 0.12, z: Math.sign(d.z || way) * Math.sqrt(1 - 0.12 * 0.12) };
  }
  const s = clamp(Math.hypot(v.x, v.z) * cfg.bounce, 0.16, 0.42);
  return { x: d.x * s, y: 0, z: d.z * s };
}

/** A point kept where a skater may be: off the boards, and out of the nets and from behind their bars' ends. */
export function keepIn(p, k = HOC) {
  let q = { x: p.x, z: p.z };
  const push = rinkPush(q, k.keep);
  if (push) q = { x: push.x, z: push.z };
  for (const s of [1, -1]) {
    // a net's box, grown by a body: out by the nearest side
    const x0 = MID.x + s * (NET.line - 0.2);
    const x1 = MID.x + s * (NET.line + NET.deep + 0.6);
    const lo = Math.min(x0, x1);
    const hi = Math.max(x0, x1);
    const hw = NET.half + 0.6;
    const w = q.z - MID.z;
    if (q.x <= lo || q.x >= hi || Math.abs(w) >= hw) continue;
    const front = s > 0 ? q.x - lo : hi - q.x; // how far in from the mouth's side
    const backD = s > 0 ? hi - q.x : q.x - lo;
    const sideD = hw - Math.abs(w);
    if (front <= backD && front <= sideD) q.x = s > 0 ? lo : hi;
    else if (sideD <= backD) q.z = MID.z + Math.sign(w || 1) * hw;
    else q.x = s > 0 ? hi : lo;
  }
  return q;
}

/**
 * The next point to skate for on the way from `m` to `go`: `go` itself, or a corner of a net that stands between.
 */
export function around(m, go) {
  if (!go) return go;
  for (const s of [1, -1]) {
    const xa = MID.x + s * (NET.line - 0.5);
    const xb = MID.x + s * (NET.line + NET.deep + 0.9);
    const x0 = Math.min(xa, xb);
    const x1 = Math.max(xa, xb);
    const z0 = MID.z - NET.half - 0.9;
    const z1 = MID.z + NET.half + 0.9;
    const pad = 0.45;
    if (m.x > x0 && m.x < x1 && m.z > z0 && m.z < z1) {
      // close by a net already (carried or pushed there): straight on unless its bars are in the way, and then out
      // by the nearest side first
      const ba = MID.x + s * NET.line;
      const bb = MID.x + s * (NET.line + NET.deep + 0.1);
      const bars = [Math.min(ba, bb), Math.max(ba, bb), MID.z - NET.half - 0.1, MID.z + NET.half + 0.1];
      if (!crosses(m, go, ...bars)) continue;
      if (m.x > bars[0] && m.x < bars[1] && m.z > bars[2] && m.z < bars[3]) return { x: MID.x + s * (NET.line - 0.8), z: clamp(m.z, MID.z - NET.half + 0.5, MID.z + NET.half - 0.5) }; // in the net: out by its mouth
      let near;
      for (const c of [{ x: x0 - pad, z: m.z }, { x: x1 + pad, z: m.z }, { x: m.x, z: z0 - pad }, { x: m.x, z: z1 + pad }]) {
        if (crosses(m, c, ...bars)) continue;
        const d = dist(m, c);
        if (!near || d < near.d) near = { c, d };
      }
      if (near) return keepIn(near.c);
      continue;
    }
    if (!crosses(m, go, x0, x1, z0, z1)) continue;
    const corners = [
      { x: x0 - pad, z: z0 - pad },
      { x: x0 - pad, z: z1 + pad },
      { x: x1 + pad, z: z0 - pad },
      { x: x1 + pad, z: z1 + pad },
    ];
    let best;
    for (const c of corners) {
      if (crosses(m, c, x0, x1, z0, z1)) continue;
      const d = dist(m, c) + dist(c, go) + (crosses(c, go, x0, x1, z0, z1) ? 3 : 0);
      if (!best || d < best.d) best = { c, d };
    }
    if (best) return keepIn(best.c);
  }
  return go;
}

/** Whether the way from `a` to `b` passes through a net: no pass is sent that way. */
export function throughNet(a, b) {
  for (const s of [1, -1]) {
    const xa = MID.x + s * (NET.line - 0.1);
    const xb = MID.x + s * (NET.line + NET.deep + 0.4);
    if (crosses(a, b, Math.min(xa, xb), Math.max(xa, xb), MID.z - NET.half - 0.4, MID.z + NET.half + 0.4)) return true;
  }
  return false;
}

// Whether the way from `a` to `b` passes through a box.
function crosses(a, b, x0, x1, z0, z1) {
  let t0 = 0;
  let t1 = 1;
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  for (const [p, q] of [[-dx, a.x - x0], [dx, x1 - a.x], [-dz, a.z - z0], [dz, z1 - a.z]]) {
    if (Math.abs(p) < 1e-9) {
      if (q < 0) return false;
      continue;
    }
    const t = q / p;
    if (p < 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
    if (t0 > t1) return false;
  }
  return t1 - t0 > 1e-6;
}

// ---------------------------------------------------------------------------------------------------------------
// The athletes: three and a goalie across the ice, two partners and a goalie with the player.

/**
 * The sides, easiest first. speed and accel: how they skate (a player on the ice gets up to 0.27, and takes a second
 * to; with the puck a little less). think: ticks between one decision with the puck and the next. range: how near the
 * goal they shoot from. wind: ticks they draw the stick back before a shot (it shows). shot: its speed. spray: how
 * far wide of where they aim it may go. margin: how far inside the post they aim. pass: their hardest pass. passErr:
 * how far off line one may be (radians). want: how good a pass has to look before they make it. press: a rival this
 * near the puck hurries them. aware: how near a player's reach they turn the puck away from it. dodge: how often they
 * step out of a check they see coming. control: a puck faster than this comes off them. draw: ticks after a
 * face-off's whistle before they go. from, tell, dash, dashT, recover, lead, wild: their check (flagRules.lungeOf).
 * keeper: the goalie (react: ticks before it moves for a shot; dive: how fast it moves then; out: how far off its
 * line it stands; steer and bounce: its rebounds).
 */
export const SIDES = [
  {
    id: "rookie", name: "Rookies", squad: "the Rookies", speed: 0.19, accel: 0.026, think: 13, range: 8, wind: 14, shot: 0.7, spray: 1.3, margin: 0.9, pass: 0.6, passErr: 0.14, want: 6, press: 2.2, aware: 2.2, dodge: 0.15, control: 0.62, draw: 13,
    from: 2.6, tell: 14, dash: 0.34, dashT: 9, recover: 55, lead: 0.3, wild: 0.2,
    keeper: { speed: 0.12, accel: 0.03, react: 9, dive: 0.16, out: 0.9, steer: [0, 0.5], bounce: 0.45, from: 2.2, tell: 12, dash: 0.3, dashT: 6, recover: 45, lead: 0.3 },
    trophy: "minecraft:waxed_copper", medal: "bronze",
  },
  {
    // halfway between the other two: softer than this, a careless player beat them 3 to 0 on the test server
    id: "pro", name: "Pros", squad: "the Pros", speed: 0.235, accel: 0.035, think: 7, range: 9, wind: 8, shot: 0.9, spray: 0.65, margin: 0.62, pass: 0.78, passErr: 0.06, want: 3.8, press: 3.4, aware: 3.4, dodge: 0.65, control: 0.9, draw: 5,
    from: 3.2, tell: 10, dash: 0.47, dashT: 9, recover: 33, lead: 0.92, wild: 0.04,
    keeper: { speed: 0.175, accel: 0.045, react: 5, dive: 0.245, out: 1.3, steer: [0.6, 1.25], bounce: 0.33, from: 2.5, tell: 8, dash: 0.39, dashT: 6, recover: 30, lead: 0.85 },
    trophy: "minecraft:iron_block", medal: "silver",
  },
  {
    id: "allstar", name: "All-Stars", squad: "the All-Stars", speed: 0.245, accel: 0.038, think: 6, range: 10, wind: 7, shot: 0.95, spray: 0.5, margin: 0.55, pass: 0.85, passErr: 0.04, want: 3.5, press: 3.6, aware: 3.6, dodge: 0.75, control: 1.0, draw: 3,
    from: 3.4, tell: 9, dash: 0.5, dashT: 9, recover: 30, lead: 1, wild: 0,
    keeper: { speed: 0.19, accel: 0.05, react: 4, dive: 0.27, out: 1.4, steer: [0.8, 1.4], bounce: 0.3, from: 2.6, tell: 7, dash: 0.42, dashT: 6, recover: 26, lead: 1 },
    trophy: "minecraft:gold_block", medal: "gold",
  },
];
/** The player's partners and their goalie: steady, and no stars. */
export const MATES = {
  id: "mates", speed: 0.215, accel: 0.03, think: 9, range: 9, wind: 10, shot: 0.8, spray: 0.9, margin: 0.7, pass: 0.72, passErr: 0.07, want: 4, press: 3, aware: 3, dodge: 0.45, control: 0.82, draw: 8,
  from: 3, tell: 10, dash: 0.42, dashT: 9, recover: 38, lead: 0.75, wild: 0.08,
  keeper: { speed: 0.16, accel: 0.04, react: 6, dive: 0.23, out: 1.2, steer: [0.4, 1.1], bounce: 0.36, from: 2.4, tell: 9, dash: 0.36, dashT: 6, recover: 34, lead: 0.7 },
};

export const sideById = (id) => SIDES.find((t) => t.id === id);

/** The sides a player may take on: each one beaten opens the next. `won` is the list of beaten ids. */
export function openSides(won = []) {
  const out = [];
  for (const t of SIDES) {
    out.push(t);
    if (!won.includes(t.id)) break;
  }
  return out;
}

/** The best side beaten: its trophy stands on the plinth in the clubhouse. */
export function bestSide(won = []) {
  let best;
  for (const t of SIDES) if (won.includes(t.id)) best = t;
  return best;
}

/** The poses an athlete holds here (the entity's zoocraft:pose): 14 to 16 are the skater's own. */
export const HPOSE = { guard: 4, cheer: 7, down: 11, crouch: 13, skate: 14, glide: 15, slap: 16 };

/** Where everybody stands for a face-off, as their own side sees it: [f, w]. The player's own place is the first field one. */
export const STARTS = {
  keeper: [-NET.line + 0.9, 0],
  field: [[-1.7, 0], [-4.5, -4.5], [-4.5, 4.5]],
};

/** The place a body starts from: `n` its number among its side's field players (the goalie: "keeper"). */
export function startOf(side, n) {
  const [f, w] = n === "keeper" ? STARTS.keeper : STARTS.field[n % STARTS.field.length];
  return spot(side, f, w);
}

/** Whether a player is at the ring for a face-off: on their own side of the dot, off it, and near enough. */
export function atRing(side, p, k = HOC) {
  const q = fw(side, p);
  return q.f <= -k.ring[0] && q.f >= -k.ring[1] && Math.abs(q.w) <= k.ringW;
}

// How far a point is from the way from `a` to `b` (and how far along that way its foot is, 0 to 1).
function offLine(p, a, b) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const l2 = dx * dx + dz * dz || 1e-9;
  const t = ((p.x - a.x) * dx + (p.z - a.z) * dz) / l2;
  const c = clamp(t, 0, 1);
  return { d: Math.hypot(p.x - (a.x + dx * c), p.z - (a.z + dz * c)), t };
}

/** The places a side without the puck on its own stick takes up round whoever has it: ahead, behind, and out wide. */
export function supportSpots(side, puckAt) {
  const q = fw(side, puckAt);
  const far = q.w >= 0 ? -1 : 1; // the other wing from the puck
  return [
    spot(side, clamp(q.f + 6, -NET.line + 5, NET.line - 3.5), far * 4.5), // in front of the net, across from the puck
    spot(side, clamp(q.f - 6, -NET.line + 3, NET.line - 9), q.w * 0.3), // behind it, to pass back to
    spot(side, clamp(q.f + 2, -NET.line + 4, NET.line - 5), -far * 6), // up its own wing
  ];
}

/**
 * What every athlete wants this tick.
 *   s.now      the tick
 *   s.phase    "faceoff" (the puck lies on the dot, and nobody may touch it: s.taker is the home side's centre if
 *              that is an athlete) | "live" | "dead" (a goal: back to their places) | "over"
 *   s.dropAt   when the whistle last went (the puck became anybody's)
 *   s.puck     { c, v, owner, gotAt, kicker, kickAt, to, lastSide }: to the id a pass was meant for
 *   s.bodies   [{ id, side, role, n, x, z, vx, vz, up, ground, human, tier, held }]: n a field player's number
 *   s.mem      what they remember between ticks (returned, changed, as mem)
 * Returns { orders: { id: { go, speed, accel, face, look, pose, state, kick } }, mem }: state "tell", "dash" or
 * "rest" while in a check, "wind" drawing the stick back; kick { v, to, kind } is the puck's move, to be made now.
 */
export function hockeyPlan(s, rand = Math.random, k = HOC) {
  const mem = { ...s.mem };
  mem.l = { ...mem.l };
  mem.c = { ...mem.c };
  mem.k = { ...mem.k };
  mem.press = { ...mem.press };
  const orders = {};
  const b = s.puck;
  const owner = b.owner !== undefined ? s.bodies.find((m) => m.id === b.owner) : undefined;
  const path = owner ? undefined : puckPath(b.c, b.v);
  for (const side of ["home", "away"]) {
    const mine = s.bodies.filter((m) => m.side === side);
    const foes = s.bodies.filter((m) => m.side !== side);
    const field = mine.filter((m) => m.role === "field");
    const ai = field.filter((m) => !m.human);
    const keeper = mine.find((m) => m.role === "keeper" && !m.human);
    const own = ownGoal(side);
    const human = field.find((m) => m.human);
    // the centre: the player, or with none (or when the player has not come) the first partner
    const centre = (m) => (side === "away" ? m.n === 0 : s.taker === m.id);
    const place = (m) => {
      if (m.role === "keeper") return startOf(side, "keeper");
      if (centre(m)) return startOf(side, 0);
      // the wings: each its own, whoever is in the middle
      const wings = ai.filter((x) => !centre(x));
      return startOf(side, 1 + (wings.indexOf(m) % 2));
    };
    const stand = (m) => ({ go: place(m), speed: (m.role === "keeper" ? m.tier.keeper.speed : m.tier.speed) * 0.85, face: b.c, pose: HPOSE.glide });
    if (s.phase !== "live") {
      for (const m of [...ai, ...(keeper ? [keeper] : [])]) {
        orders[m.id] = stand(m);
        mem.l[m.id] = {};
      }
      continue;
    }
    // --- a check once begun is gone through with, whatever else happens
    const busy = new Set();
    for (const m of [...ai, ...(keeper ? [keeper] : [])]) {
      if (m.id === b.owner) {
        mem.l[m.id] = {};
        continue;
      }
      if (!mem.l[m.id]?.phase) continue;
      const cfg = m.role === "keeper" ? m.tier.keeper : m.tier;
      const r = lungeOf(m, mem.l[m.id], undefined, cfg, s.now, undefined, keepIn, rand);
      mem.l[m.id] = r.l;
      if (!r.order) continue;
      orders[m.id] = { ...r.order, face: r.order.face ? { x: m.x + r.order.face.x * 3, z: m.z + r.order.face.z * 3 } : undefined, look: true, pose: r.order.state === "tell" ? HPOSE.crouch : r.order.state === "dash" ? HPOSE.skate : HPOSE.glide };
      busy.add(m.id);
    }
    const free = ai.filter((m) => !busy.has(m.id));
    const prey = owner && !owner.held && owner.side !== side ? { x: b.c.x, z: b.c.z, vx: b.v.x, vz: b.v.z } : undefined;
    const lunge = (m, cfg, base, may) => {
      const r = lungeOf(m, mem.l[m.id], may ? prey : undefined, cfg, s.now, base, keepIn, rand);
      mem.l[m.id] = r.l;
      const o = r.order;
      if (o.state) return { ...o, face: o.face ? { x: m.x + o.face.x * 3, z: m.z + o.face.z * 3 } : undefined, look: true, pose: HPOSE.crouch };
      return o;
    };
    const slots = (bodies, spots) => {
      // each to the nearest place still open, the nearest of all first
      const left = [...spots];
      const out = new Map();
      const todo = [...bodies];
      while (todo.length && left.length) {
        let best;
        for (const m of todo) for (const p of left) if (!best || dist(m, p) < best.d) best = { m, p, d: dist(m, p) };
        out.set(best.m, best.p);
        todo.splice(todo.indexOf(best.m), 1);
        left.splice(left.indexOf(best.p), 1);
      }
      return out;
    };
    const support = (who) => {
      const spots = supportSpots(side, b.c);
      const hm = human && human.id !== b.owner ? human : undefined;
      if (hm) {
        // the player is somewhere: their partners take the places the player is not nearest
        let near = 0;
        for (let i = 1; i < 2; i++) if (dist(hm, spots[i]) < dist(hm, spots[near])) near = i;
        spots.splice(near, 1);
      }
      for (const [m, p] of slots(who, spots)) orders[m.id] = { go: keepIn(p), speed: m.tier.speed * 0.9, face: b.c, pose: HPOSE.glide };
    };
    const defend = (who, pressing) => {
      const rest = [...who];
      if (pressing && rest.length) {
        // one goes to the puck, and checks when near enough; the same one, until another is much nearer
        let p = rest.find((m) => m.id === mem.press[side]);
        const nearest = rest.reduce((a, m) => (dist(m, b.c) < dist(a, b.c) ? m : a), rest[0]);
        if (!p || dist(p, b.c) > dist(nearest, b.c) + 2) p = nearest;
        mem.press[side] = p.id;
        rest.splice(rest.indexOf(p), 1);
        const to = unit(b.c, own);
        const base = { go: keepIn({ x: b.c.x + to.x * 1.3, z: b.c.z + to.z * 1.3 }), speed: p.tier.speed, face: b.c, pose: HPOSE.skate };
        orders[p.id] = lunge(p, p.tier, base, true);
      }
      if (!rest.length) return;
      // one between the puck and the goal, the other goal-side of whoever is furthest up without the puck
      const out = unit(own, b.c);
      const d = Math.min(dist(own, b.c) * 0.5, 6);
      const cover = { x: own.x + out.x * Math.max(d, 2.6), z: own.z + out.z * Math.max(d, 2.6) };
      const threat = foes.filter((m) => m.role === "field" && m.id !== b.owner).reduce((a, m) => (!a || dist(m, own) < dist(a, own) ? m : a), undefined);
      const tg = threat ? unit(threat, own) : undefined;
      const mark = threat ? { x: threat.x + tg.x * 1.6, z: threat.z + tg.z * 1.6 } : spot(side, -6, 0);
      const presser = s.bodies.find((m) => m.id === mem.press[side]);
      const second = !pressing || !presser || mem.l[presser.id]?.phase === "rest" || dist(presser, b.c) > 5;
      let first = true;
      for (const [m, p] of slots(rest, [cover, mark])) {
        const base = { go: keepIn(p), speed: m.tier.speed * 0.95, face: b.c, pose: HPOSE.glide };
        orders[m.id] = first && p === cover ? lunge(m, m.tier, base, second) : base;
        if (p === cover) first = false;
      }
    };
    if (owner && owner.side === side) {
      // --- the puck is ours
      mem.press[side] = undefined;
      const carrier = free.find((m) => m.id === owner.id);
      if (carrier) orders[carrier.id] = carry(carrier, side, s, mem, foes, field, rand, k);
      support(free.filter((m) => m.id !== owner.id));
    } else if (owner) {
      // --- it is theirs
      defend(free, !owner.held);
    } else {
      // --- it is nobody's: whoever can be at it first goes, and a pass's own receiver before anybody. Just after a
      // face-off's whistle each side is a moment slow off its mark.
      const drawn = s.dropAt !== undefined && b.kickAt < s.dropAt;
      const slow = (m) => (drawn ? Math.max(0, s.dropAt + m.tier.draw - s.now) : 0);
      const times = field.map((m) => ({ m, ...meet(m, path, m.human ? 0.24 : m.tier.speed, m.human ? k.reach : k.reachAi, m.human ? 4 : slow(m)) }));
      let best = times.reduce((a, x) => (!a || x.t < a.t ? x : a), undefined);
      const meant = times.find((x) => x.m.id === b.to && x.t < path.length);
      if (meant) best = meant;
      const able = times.filter((x) => !x.m.human && !busy.has(x.m.id) && slow(x.m) === 0 && (!drawn || s.now - s.dropAt > k.mine || centre(x.m)));
      const aiBest = able.reduce((a, x) => (!a || x.t < a.t ? x : a), undefined);
      let chaser;
      if (aiBest) {
        const o = { go: keepIn(aiBest.at), speed: aiBest.m.tier.speed, face: b.c, pose: HPOSE.skate };
        if (best?.m.human && !drawn) {
          // the player's puck: a partner comes near and leaves it, until the player has plainly not gone for it
          const key = `${b.kickAt}:${b.to}`;
          if (mem.left?.key !== key) mem.left = { key, until: s.now + best.t + 14 };
          if (s.now < mem.left.until) {
            const back = unit(aiBest.at, aiBest.m);
            o.go = keepIn({ x: aiBest.at.x + back.x * 2.6, z: aiBest.at.z + back.z * 2.6 });
          }
        }
        orders[aiBest.m.id] = o;
        chaser = aiBest.m;
      }
      const rest = free.filter((m) => m !== chaser);
      if (drawn && s.now - s.dropAt <= k.mine) for (const m of rest) orders[m.id] = stand(m);
      else if (b.lastSide === side) support(rest);
      else defend(rest, false);
    }
    if (keeper && !busy.has(keeper.id)) orders[keeper.id] = keep(keeper, side, s, mem, owner, path, foes, field, prey, lunge, rand, k);
    for (const m of ai) if (!orders[m.id]) orders[m.id] = stand(m);
  }
  // nobody skates through a net: round its nearer corner
  for (const m of s.bodies) {
    const o = orders[m.id];
    if (o?.go && m.role !== "keeper") o.go = around(m, o.go);
  }
  return { orders, mem };
}

// An athlete with the puck on its stick: shoot, pass, or skate with it.
function carry(m, side, s, mem, foes, field, rand, k) {
  const b = s.puck;
  const t = m.tier;
  let c = mem.c[m.id];
  if (!c || c.key !== b.gotAt) c = { key: b.gotAt, next: s.now + Math.ceil(t.think / 2) };
  else c = { ...c };
  mem.c[m.id] = c;
  const goal = goalOf(side);
  const q = fw(side, b.c);
  const gd = dist(b.c, goal);
  if (c.wind) {
    if (s.now < c.wind.until) return { go: undefined, speed: 0, face: c.wind.at, look: true, pose: c.wind.kind === "shot" ? HPOSE.slap : HPOSE.glide, state: "wind" };
    const w = c.wind;
    c.wind = undefined;
    c.next = s.now + t.think;
    const dir = unit(b.c, w.at);
    return { go: undefined, speed: 0, face: w.at, look: true, pose: HPOSE.skate, kick: { v: { x: dir.x * w.speed, y: w.up ?? 0, z: dir.z * w.speed }, to: w.to, kind: w.kind } };
  }
  const near = foes.reduce((a, f) => (!a || dist(f, b.c) < dist(a, b.c) ? f : a), undefined);
  const dNear = near ? dist(near, b.c) : 99;
  const inFront = NET.line - q.f; // how far out from the goal's line (less than nothing: behind it)
  if (s.now >= c.next) {
    c.next = s.now + t.think;
    const pressed = dNear <= t.press;
    const stuck = s.now - b.gotAt > k.stuck;
    const angle = inFront >= 0.8 && inFront >= Math.abs(q.w) * 0.45; // not from too far round the side
    if ((gd <= t.range && angle) || (stuck && gd <= t.range * 1.7 && inFront > 0.8)) {
      // a shot: at the side the goalie is further from, as truly as they can
      const gk = foes.find((f) => f.role === "keeper");
      const kw = gk ? fw(side, gk).w : 0;
      const corner = Math.abs(kw) < 0.15 ? (rand() < 0.5 ? -1 : 1) : kw > 0 ? -1 : 1;
      const w = clamp(corner * (NET.half - t.margin) + (rand() + rand() - 1) * t.spray, -NET.half - 1.5, NET.half + 1.5);
      c.wind = { until: s.now + t.wind, at: spot(side, NET.line + 0.4, w), speed: t.shot, up: rand() < 0.3 ? 0.04 + rand() * 0.06 : 0, kind: "shot" };
      return { go: undefined, speed: 0, face: c.wind.at, look: true, pose: HPOSE.slap, state: "wind" };
    }
    // a pass: to whoever is further up and free, with nobody in the way
    let best;
    for (const r of field) {
      if (r.id === m.id) continue;
      const d = dist(b.c, r);
      if (d < 3.5 || d > 20) continue;
      const adv = fw(side, r).f - q.f;
      if (!pressed && !stuck && adv < 2 && inFront > 0) continue;
      if (adv < -8) continue;
      const blocked = foes.some((f) => {
        const o = offLine(f, b.c, r);
        return o.t > 0.08 && o.t < 1.05 && o.d < 1.3;
      });
      if (blocked || throughNet(b.c, r)) continue;
      const open = foes.reduce((a, f) => Math.min(a, dist(f, r)), 99);
      const slot = NET.line - fw(side, r).f; // a partner in front of the net is worth finding
      const score = adv + (open >= 2.5 ? 2 : -2) + (pressed ? 4 : 0) + (stuck ? 4 : 0) + (r.human ? 1.5 : 0) + (slot > 1 && slot < 8 && Math.abs(fw(side, r).w) < 4 ? 2.5 : 0) + (inFront <= 0 ? 4 : 0);
      if (!best || score > best.score) best = { r, d, score };
    }
    if (best && best.score >= t.want) {
      const r = best.r;
      const speed = clamp(passSpeed(best.d), 0.4, t.pass);
      const tt = Math.min(30, best.d / Math.max(0.2, speed * 0.9));
      const at = keepIn({ x: r.x + (r.vx ?? 0) * tt, z: r.z + (r.vz ?? 0) * tt });
      const dir = turned(unit(b.c, at), (rand() * 2 - 1) * t.passErr);
      c.wind = { until: s.now + 4, at: { x: b.c.x + dir.x * best.d, z: b.c.z + dir.z * best.d }, speed, to: r.id, kind: "pass" };
      return { go: undefined, speed: 0, face: c.wind.at, look: true, pose: HPOSE.glide, state: "wind" };
    }
    if (stuck) {
      // nothing on: round the boards and into their end
      c.wind = { until: s.now + 4, at: spot(side, NET.line + 3, (q.w >= 0 ? 1 : -1) * (HALF.wide - 1)), speed: t.pass, kind: "clear" };
      return { go: undefined, speed: 0, face: c.wind.at, look: true, pose: HPOSE.glide, state: "wind" };
    }
  }
  // skate with it: to the front of the goal (from behind it, out round the nearer post), round whoever stands in
  // the way, out of a check it sees, away from a player's reach
  const target = inFront < 1.2 ? spot(side, NET.line - 4, (q.w >= 0 ? 1 : -1) * 4.5) : spot(side, NET.line - 3.5, clamp(q.w * 0.5, -2.5, 2.5));
  let dir = unit(m, target);
  const ahead = foes.filter((f) => f.role === "field" && dist(f, m) < 5 && (f.x - m.x) * dir.x + (f.z - m.z) * dir.z > 0).reduce((a, f) => (!a || dist(f, m) < dist(a, m) ? f : a), undefined);
  if (ahead) {
    const cross = dir.x * (ahead.z - m.z) - dir.z * (ahead.x - m.x);
    if (c.swerveAt === undefined || s.now - c.swerveAt > 20) {
      c.swerve = Math.abs(cross) < 0.2 ? (q.w > 0 ? -1 : 1) * DIR[side] : cross > 0 ? -1 : 1;
      c.swerveAt = s.now;
    }
    dir = turned(dir, c.swerve * 0.95 * (1 - dist(ahead, m) / 5));
    const l = mem.l[ahead.id];
    if (!ahead.human && l?.phase === "tell" && dist(ahead, m) < 5) {
      const key = `${ahead.id}:${l.since}`;
      if (c.dodgeKey !== key) {
        c.dodgeKey = key;
        c.dodge = rand() < t.dodge;
      }
      if (c.dodge) {
        // across its line, to the side they are already on
        const sideOf = l.dir.x * (m.z - ahead.z) - l.dir.z * (m.x - ahead.x);
        dir = turned(l.dir, (sideOf >= 0 ? 1 : -1) * (Math.PI / 2) * 0.8);
      }
    }
  }
  const hm = foes.find((f) => f.human && dist(f, b.c) <= t.aware + k.reach);
  if (hm) {
    const away = unit(hm, m);
    const x = dir.x * 0.35 + away.x * 0.65;
    const z = dir.z * 0.35 + away.z * 0.65;
    const l = Math.hypot(x, z) || 1;
    dir = { x: x / l, z: z / l };
  }
  return { go: keepIn({ x: m.x + dir.x * 4, z: m.z + dir.z * 4 }), speed: t.speed * 0.9, pose: HPOSE.skate };
}

/** Where a goalie stands for a puck at `c`: out from the middle of its goal towards the puck, by its post for one behind the line. */
export function goalieSpot(side, c, out) {
  const g = ownGoal(side);
  const q = fw(side, c);
  if (q.f < -NET.line + 0.3) {
    // behind the goal's line, or level with it: on the post that side
    return spot(side, -NET.line + 0.45, clamp(q.w, -NET.half + 0.5, NET.half - 0.5));
  }
  const to = unit(g, c);
  const d = Math.min(out, dist(g, c) * 0.5);
  return { x: g.x + to.x * d, z: g.z + to.z * d };
}

// The one in goal.
function keep(m, side, s, mem, owner, path, foes, field, prey, lunge, rand, k) {
  const b = s.puck;
  const kt = m.tier.keeper;
  const q = fw(side, b.c);
  const base = { go: goalieSpot(side, b.c, kt.out), speed: kt.speed, accel: kt.accel, face: b.c, look: true, pose: q.f < 2 ? HPOSE.guard : HPOSE.glide };
  if (owner && owner.id === m.id) {
    // covered: kept a moment, then along the ice to whoever is free
    if (s.now - b.gotAt < k.hold) return { go: undefined, speed: 0, face: spot(side, 0, 0), look: true, pose: HPOSE.down, state: "hold" };
    let best;
    for (const r of field) {
      const open = foes.reduce((a, f) => Math.min(a, dist(f, r)), 99);
      const blocked = foes.some((f) => {
        const o = offLine(f, b.c, r);
        return o.t > 0.08 && o.t < 1.05 && o.d < 1.2;
      });
      if (throughNet(b.c, r) || fw(side, r).f < -NET.line + 1) continue; // never across its own goal
      const score = Math.min(open, 6) + (r.human ? 2 : 0) + fw(side, r).f * 0.2 - (blocked ? 5 : 0) + rand() * 0.5;
      if (!best || score > best.score) best = { r, score };
    }
    const at = best ? { x: best.r.x, z: best.r.z } : spot(side, -6, (q.w >= 0 ? 1 : -1) * 6);
    const dir = unit(b.c, at);
    const speed = clamp(passSpeed(dist(b.c, at)), 0.4, 0.7);
    return { go: undefined, speed: 0, face: at, look: true, pose: HPOSE.glide, kick: { v: { x: dir.x * speed, y: 0, z: dir.z * speed }, to: best?.r.id, kind: "out" } };
  }
  if (!owner) {
    // a puck on its way in: across to where it will pass, once it is seen
    const g = ownGoal(side);
    let cross;
    for (let i = 1; i < path.length; i++) {
      const p = fw(side, path[i]);
      if (p.f <= -NET.line + kt.out * 0.6 && p.f > -NET.line - 0.6 && Math.abs(p.w) <= NET.half + 1.2) {
        cross = { i, w: p.w };
        break;
      }
    }
    if (cross && Math.hypot(b.v.x, b.v.z) > 0.25) {
      const key = `${b.kickAt}`;
      let kk = mem.k[m.id];
      if (!kk || kk.key !== key) kk = { key, at: s.now + kt.react };
      mem.k[m.id] = kk;
      if (s.now >= kk.at) return { go: spot(side, -NET.line + kt.out * 0.6, clamp(cross.w, -NET.half + 0.3, NET.half - 0.3)), speed: kt.dive, accel: kt.dive, face: b.c, look: true, pose: HPOSE.down };
      return base;
    }
    // a slow puck on its ground that it can get to first
    if (inCrease(side, b.c) && Math.hypot(b.v.x, b.v.z) < 0.35) {
      const mineT = meet(m, path, kt.speed, k.reachKeeper, 0, k.highKeeper);
      const theirs = foes.reduce((a, f) => Math.min(a, meet(f, path, f.human ? 0.26 : f.tier.speed, k.reach).t), 999);
      if (mineT.t <= theirs && dist(mineT.at, g) <= k.crease) return { go: mineT.at, speed: kt.speed * 1.2, accel: kt.accel, face: b.c, look: true, pose: HPOSE.down };
    }
    return base;
  }
  if (owner.side !== side && prey && inCrease(side, b.c) && dist(m, b.c) <= kt.from) {
    // somebody bringing it onto its ground: out at them with the stick
    return lunge(m, kt, base, true);
  }
  return base;
}
