// Football in the Sports dimension (0.1.415; pure): the Lantern Bowl at the end of the brown tunnel, a brick bowl
// with a marked gridiron under four light towers, and the rules of a game of four against four. Austin, 6 Dec:
// "plenty of tunnels that lead to games like ... football, etc." and "I want these sports to be clean, smooth, and
// the spaces you play to be unique and cool". Everything is measured as the clubhouse is (sports/hubRules.js): from
// the middle of the hall's floor, y 0 where feet stand.
//
// The player is the home side's quarterback when it has the ball and its free safety when it has not. A play starts
// with a snap that waits for the player; the ball is in their hand and is thrown by using it, to where they look (to
// a receiver they look at, led). Nobody is brought down by a body brushing past: a tackler crouches, then dives down
// a line set at the crouch. The player tackles by reaching whoever has the ball.
import { BALL, BALLS, lobIn } from "./ballRules.js";
import { BOARD, boardRows } from "./basketballRules.js";
import { GAMES, TUNNEL, along } from "./hubRules.js";
import { lungeOf } from "./flagRules.js";

/** The bowl's plan: raise it when the plan changes, and the bowl is built again. */
export const BOWL_V = 1;

const BRICK = "minecraft:brick_block";
const COPING = "minecraft:quartz_block";
const FLOOR = "minecraft:smooth_stone";
const STEP = "minecraft:stone_bricks";
const TURF = "minecraft:green_concrete";
const MOWN = "minecraft:green_wool";
const LINE = "minecraft:white_concrete";
const PYLON = "minecraft:orange_concrete";
const GOLD = "minecraft:yellow_concrete";
const BLACK = "minecraft:black_concrete";
const RED = "minecraft:red_concrete";
const BROWN = "minecraft:brown_concrete";
const POST = "minecraft:bamboo_fence";
const SEAT = "minecraft:spruce_slab";
const BARS = "minecraft:iron_bars";
const LAMP = "minecraft:light_block_15";
const GLOW = "minecraft:sea_lantern";
const BOARD_OFF = "minecraft:black_concrete";
/** The lines drawn across the turf for a down: where the ball is, and how far there is to go. */
export const DOWN_LINES = { scrimmage: "minecraft:blue_concrete", gain: "minecraft:yellow_glazed_terracotta" };

/** The bowl's measures, in block columns unless said. */
export const BOWL = {
  box: { x0: 27, x1: 92, z0: 27, z1: 79, y0: -1, y1: 19 }, // everything it is (its corner by the tunnel is cut off)
  cut: 62, // the wall across the cut corner is the columns this far along the tunnel's way and one less
  field: { x0: 36, x1: 86, z0: 43, z1: 63 }, // the turf in play: five columns of end zone, forty-one from goal line to goal line, five more
  lines: { first: 41, step: 4, count: 11 }, // the yard lines' columns: goal line, 10, 20 ... 50 ... 10, goal line
  rows: 8, // rows of seats either side
  wallTop: 11,
  posts: [35, 87], // the goalposts' columns: on each end line
  towers: [
    { x: 38, z: 29 },
    { x: 84, z: 29 },
    { x: 38, z: 77 },
    { x: 84, z: 77 },
  ],
  table: { x: 31, y: 0, z: 40 }, // the scorer's table: a lectern beside the way from the tunnel to the field
  sign: { x: 31, y: 0, z: 41, turn: 4 },
};

const tunnel = GAMES.find((g) => g.id === "football");
const wrap = (n, m) => ((n % m) + m) % m;

/** The area of columns to load to build the bowl or play in it. */
export function bowlArea() {
  return { from: { x: BOWL.box.x0 - 1, z: BOWL.box.z0 - 1 }, to: { x: BOWL.box.x1 + 1, z: BOWL.box.z1 + 1 } };
}

/** Whether a point is anywhere in the bowl. */
export function inBowl(p) {
  const b = BOWL.box;
  return p.x >= b.x0 && p.x <= b.x1 + 1 && p.z >= b.z0 && p.z <= b.z1 + 1 && p.x + p.z >= BOWL.cut - 2 && (p.y === undefined || (p.y >= b.y0 - 2 && p.y <= b.y1 + 6));
}

/** The scoreboards: one on the wall behind each end zone. */
export const BOWL_BOARDS = { east: { x: 92, z0: 38, step: 1 }, west: { x: 27, z0: 68, step: -1 } };
const BOARD_LIT = { h: "minecraft:shroomlight", a: "minecraft:sea_lantern", c: "minecraft:ochre_froglight", ".": BOARD_OFF };

// The numbers painted on the turf, three wide and five long, rows top first.
const PAINT = {
  0: ["###", "#.#", "#.#", "#.#", "###"],
  2: ["###", "..#", "###", "#..", "###"],
  5: ["###", "#..", "###", "..#", "###"],
};
// Only every other numbered line is painted, or the numbers would run into each other.
const NUMBERS = [
  { x: 49, n: 2 },
  { x: 61, n: 5 },
  { x: 73, n: 2 },
];

/** Whether a column of the turf is paint of a yard number: read from the south stand along one side, from the north along the other. */
function numberAt(x, z) {
  for (const { x: lx, n } of NUMBERS) {
    const dx = x - lx;
    if (Math.abs(dx) > 3 || dx === 0) continue;
    for (const south of [true, false]) {
      const row = south ? z - 57 : 49 - z; // the top of a digit is away from its reader
      if (row < 0 || row > 4) continue;
      const left = south ? dx < 0 : dx > 0; // the tens to the reader's left of the line
      const col = south ? (dx < 0 ? dx + 3 : dx - 1) : dx > 0 ? 3 - dx : -dx - 1;
      if (PAINT[left ? n : 0][row][col] === "#") return true;
    }
  }
  return false;
}

/** The block of the turf (the floor, y -1) in a column of the field or its border, as planned: what a down's line is put back to. */
export function turfAt(x, z) {
  const f = BOWL.field;
  const inField = x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1;
  if (!inField) {
    const corner = (x === f.x0 || x === f.x1 || x === BOWL.lines.first || x === BOWL.lines.first + BOWL.lines.step * (BOWL.lines.count - 1)) && (z === f.z0 - 1 || z === f.z1 + 1);
    return corner ? PYLON : LINE;
  }
  const k = (x - BOWL.lines.first) / BOWL.lines.step;
  if (x < BOWL.lines.first) return wrap(x + z, 3) === 0 ? BLACK : GOLD; // the home end zone
  if (k > BOWL.lines.count - 1) return wrap(x - z, 3) === 0 ? LINE : RED; // the other side's
  const numbered = (z >= 44 && z <= 50) || (z >= 56 && z <= 62); // the two strips the numbers lie in: the yard lines break there, or the digits would run into them
  if (Number.isInteger(k) && !(numbered && k > 0 && k < BOWL.lines.count - 1)) return LINE;
  if (numberAt(x, z)) return LINE;
  return Math.floor(k - (Number.isInteger(k) ? 0.5 : 0)) % 2 === 0 ? TURF : MOWN;
}

/** The colour of a seat: slanting bands, the home side's colours to the north, the other side's to the south. */
function seat(x, row, north) {
  const band = wrap(x + (north ? row : -row), 8) < 4;
  return north ? (band ? GOLD : BLACK) : band ? RED : LINE;
}

/**
 * Every block of the bowl: a Map of "x,y,z" to the block's id. Air is left out: a bowl built over an older plan is
 * cleared first.
 */
export function bowlCells() {
  const m = new Map();
  const put = (x, y, z, id) => m.set(`${x},${y},${z}`, id);
  const { box, field, rows } = BOWL;
  const top = BOWL.wallTop;
  for (let x = box.x0; x <= box.x1; x++) {
    for (let z = box.z0; z <= box.z1; z++) {
      const a = x + z; // how far along the tunnel's way
      if (a < BOWL.cut - 1) continue; // the cut corner: outside
      const t = along(tunnel, x, z);
      if (a <= BOWL.cut) {
        // the wall across the cut corner; the tunnel's end and its doorway (up to its roof) are the clubhouse's
        const own = t.inside || t.wall;
        for (let y = own ? TUNNEL.high + 1 : -1; y <= top; y++) put(x, y, z, y === top ? COPING : own && y === TUNNEL.high + 1 ? BROWN : BRICK);
        continue;
      }
      if (x === box.x0 || x === box.x1 || z === box.z0 || z === box.z1) {
        // the outer wall: brick, a white coping on top
        for (let y = -1; y <= top; y++) put(x, y, z, y === top ? COPING : BRICK);
        continue;
      }
      const inField = x >= field.x0 && x <= field.x1 && z >= field.z0 && z <= field.z1;
      const onBorder = x >= field.x0 - 1 && x <= field.x1 + 1 && z >= field.z0 - 1 && z <= field.z1 + 1;
      if (inField || onBorder) {
        put(x, -1, z, turfAt(x, z));
        if (wrap(x - field.x0, 6) === 3 && wrap(z - field.z0, 6) === 3) put(x, 7, z, LAMP);
        continue;
      }
      const north = z < field.z0;
      const off = north ? field.z0 - 1 - z : z - field.z1 - 1; // columns out from the sideline
      const beside = x >= field.x0 - 1 && x <= field.x1 + 1;
      if (beside && off <= 2) {
        // the apron along each sideline, and the benches on it
        put(x, -1, z, TURF);
        if (off === 2 && ((x >= 50 && x <= 57) || (x >= 65 && x <= 72))) put(x, 0, z, SEAT);
        continue;
      }
      const inStand = x >= field.x0 && x <= field.x1;
      if (inStand && off <= 2 + rows) {
        // the stands: each row a step higher; only the ends are filled under
        const row = off - 2;
        if (x === field.x0 || x === field.x1) for (let y = -1; y < row - 1; y++) put(x, y, z, STEP);
        put(x, row - 1, z, seat(x, row, north));
        continue;
      }
      if (inStand) {
        // the walk along the top of each stand
        if (x === field.x0 || x === field.x1) for (let y = -1; y < rows - 1; y++) put(x, y, z, STEP);
        put(x, rows - 1, z, STEP);
        if (wrap(x, 6) === 2 && off === 2 + rows + 2) put(x, rows + 5, z, LAMP);
        continue;
      }
      // everywhere else: paving behind the end zones
      put(x, -1, z, FLOOR);
      if (wrap(x, 5) === 2 && wrap(z, 5) === 2) put(x, 5, z, LAMP);
    }
  }
  // the line of brown from the tunnel's mouth to the home end zone
  for (const [x, z] of [[32, 32], [33, 33], ...Array.from({ length: 15 }, (_, i) => [33, 34 + i]), [34, 48], [34, 47]]) if (m.get(`${x},-1,${z}`) === FLOOR) put(x, -1, z, BROWN);
  // the goalposts: a post on each end line, a bar across, two uprights
  const midZ = (field.z0 + field.z1) / 2;
  for (const x of BOWL.posts) {
    for (let y = 0; y <= 2; y++) put(x, y, midZ, POST);
    for (let z = midZ - 3; z <= midZ + 3; z++) put(x, 3, z, POST);
    for (let y = 4; y <= 8; y++) for (const z of [midZ - 3, midZ + 3]) put(x, y, z, POST);
  }
  // the light towers: a thin mast on the walk at each corner, a bank of lamps turned to the field
  for (const tw of BOWL.towers) {
    for (let y = rows; y <= rows + 8; y++) put(tw.x, y, tw.z, BARS);
    for (let y = rows + 9; y <= rows + 10; y++) for (let dx = -1; dx <= 1; dx++) put(tw.x + dx, y, tw.z, GLOW);
  }
  // the scoreboards, dark until a game lights them
  for (const b of Object.values(BOWL_BOARDS)) {
    for (let c = 0; c < BOARD.width; c++) for (let row = 0; row < BOARD.height; row++) put(b.x, BOARD.top - row, b.z0 + c * b.step, BOARD_OFF);
  }
  put(BOWL.table.x, BOWL.table.y, BOWL.table.z, "minecraft:lectern");
  return m;
}

// What is set after the rest: bars and posts (they join their neighbours), then the lectern.
const lateOf = (id) => (id === "minecraft:lectern" ? 3 : id === BARS || id === POST ? 2 : id === SEAT ? 1 : 0);

/** The bowl's plan in lists of at most `batch` blocks of one kind, in the order they must be set. */
export function bowlBatches(batch = 2048) {
  const by = new Map();
  for (const [k, id] of bowlCells()) {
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

/** The boxes that empty the bowl before it is built over an older plan (each under 32768 blocks; top first): all of it but the corner the tunnel ends in. */
export function bowlClears() {
  const b = BOWL.box;
  const edge = 33; // the tunnel's columns are all west and north of this
  const parts = [
    { x0: edge + 1, x1: b.x1, z0: b.z0, z1: b.z1 },
    { x0: b.x0, x1: edge, z0: edge + 1, z1: b.z1 },
  ];
  // and the few columns of the bowl's own inside that corner
  for (let x = b.x0; x <= edge; x++) {
    const z0 = Math.max(b.z0, BOWL.cut + 1 - x);
    if (z0 <= edge) parts.push({ x0: x, x1: x, z0, z1: edge });
  }
  const out = [];
  for (let y = b.y1; y >= b.y0; y -= 4) {
    for (const p of parts) {
      const mid = Math.floor((p.z0 + p.z1) / 2); // a slab four high and the whole bowl wide is over 32768 blocks: in two
      const halves = (p.x1 - p.x0 + 1) * (p.z1 - p.z0 + 1) * 4 > 30000 ? [[p.z0, mid], [mid + 1, p.z1]] : [[p.z0, p.z1]];
      for (const [z0, z1] of halves) out.push({ from: { x: p.x0, y: Math.max(b.y0, y - 3), z: z0 }, to: { x: p.x1, y, z: z1 } });
    }
  }
  return out;
}

/** The board's picture: the player's points on the left, the other side's on the right; between them, the down. */
export function bowlRows(home, away, down) {
  // the clock's last figure alone, moved to the middle
  return boardRows(home, away, down ? down * 20 : undefined).map((r) => `${r.slice(0, 9)}.....${r.slice(19, 22)}.....${r.slice(22)}`);
}

/** The lamps to change to turn one picture into another, on both boards: lists of blocks by id. */
export function bowlBoardChanges(before, after) {
  const by = new Map();
  for (let r = 0; r < BOARD.height; r++) {
    for (let c = 0; c < BOARD.width; c++) {
      const ch = after[r][c];
      if (before && before[r][c] === ch) continue;
      const id = BOARD_LIT[ch] ?? BOARD_OFF;
      if (!by.has(id)) by.set(id, []);
      for (const b of Object.values(BOWL_BOARDS)) by.get(id).push({ x: b.x, y: BOARD.top - r, z: b.z0 + c * b.step });
    }
  }
  return [...by].map(([id, cells]) => ({ id, cells }));
}

/**
 * The turf to change to draw a down's lines: `was` and `now` are { scrimmage, gain } as columns (x), either left out.
 * Old lines go back to the turf as planned. Returns lists of blocks by id.
 */
export function downLineChanges(was, now) {
  const f = BOWL.field;
  const want = new Map();
  const col = (x, id) => {
    if (x === undefined || x < f.x0 || x > f.x1) return;
    for (let z = f.z0; z <= f.z1; z++) want.set(`${x},${z}`, id ?? turfAt(x, z));
  };
  for (const x of [was?.scrimmage, was?.gain]) col(x, undefined);
  if (now?.gain !== undefined) col(now.gain, DOWN_LINES.gain);
  if (now?.scrimmage !== undefined) col(now.scrimmage, DOWN_LINES.scrimmage);
  const by = new Map();
  for (const [k, id] of want) {
    const [x, z] = k.split(",").map(Number);
    if (!by.has(id)) by.set(id, []);
    by.get(id).push({ x, y: -1, z });
  }
  return [...by].map(([id, cells]) => ({ id, cells }));
}

// ---------------------------------------------------------------------------------------------------------------
// The field. "home" is the player's side: it keeps the end zone by the way in and attacks the far one. A place on
// the field is told as a side sees it: `f` blocks out from its own goal line (40 is the other goal line), `w` across
// from the middle (the same hand for both sides: each sees its own left as less than nothing).

/** Where each side's own goal line runs (x), the field's middle across (z), half its width, and how deep an end zone is. */
export const GOALX = { home: BOWL.lines.first + 0.5, away: BOWL.lines.first + BOWL.lines.step * (BOWL.lines.count - 1) + 0.5 };
export const LEN = GOALX.away - GOALX.home;
export const MIDZ = (BOWL.field.z0 + BOWL.field.z1 + 1) / 2;
export const WIDE = (BOWL.field.z1 + 1 - BOWL.field.z0) / 2;
export const ENDZONE = GOALX.home - BOWL.field.x0;
const DIR = { home: 1, away: -1 };

export const other = (side) => (side === "home" ? "away" : "home");
export const fw = (side, p) => ({ f: (p.x - GOALX[side]) * DIR[side], w: (p.z - MIDZ) * DIR[side] });
export const spot = (side, f, w) => ({ x: GOALX[side] + DIR[side] * f, z: MIDZ + DIR[side] * w });

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const unit = (a, b) => {
  const d = dist(a, b);
  return d < 1e-9 ? { x: 0, z: 0 } : { x: (b.x - a.x) / d, z: (b.z - a.z) / d };
};

/** How far a point is outside the field of play and its end zones (less than nothing: inside). */
export function fieldOut(p) {
  const q = fw("home", p);
  return Math.max(-ENDZONE - q.f, q.f - LEN - ENDZONE, Math.abs(q.w) - WIDE);
}
/** A point kept on the field, `pad` inside its edges. */
export function keepIn(p, pad = 0.4) {
  const q = fw("home", p);
  return spot("home", clamp(q.f, -ENDZONE + pad, LEN + ENDZONE - pad), clamp(q.w, -WIDE + pad, WIDE - pad));
}
/** The yard a place is on, as football counts: 1 to 50 from the nearer goal line, and whose half it is in ("own", "their" or "mid"). */
export function yardOf(f) {
  const y = Math.round((clamp(f, 0, LEN) / LEN) * 100);
  return y === 50 ? { n: 50, half: "mid" } : y < 50 ? { n: Math.max(1, y), half: "own" } : { n: Math.max(1, 100 - y), half: "their" };
}
/** The column of the turf a down's line is drawn in, for a place `f` out as the side with the ball sees it. */
export const lineColumn = (has, f) => Math.floor(spot(has, f, 0).x);

/** The numbers of the game. Times are ticks, speeds blocks a tick. */
export const GRID = {
  drives: 3, // each side has the ball this many times
  td: 7, // a touchdown
  downs: 4, // plays to reach the line to gain
  start: 8, // a drive starts this far out from its own goal line: the 20
  half: LEN / 2, // the first line to gain: midfield. Past it, the goal line
  penalty: 2, // a defender across the line too soon gives up this much: five yards
  count: 50, // after the snap, nobody may cross the line to rush until this has passed
  qb: { near: 1.5, far: 5.5, wide: 1.6 }, // where the quarterback stands for the snap: this far behind the ball, this far to a side at most
  set: [14, 32], // the snap comes this long after everybody is set, never the same twice
  delay: 500, // the player not set for this long: the down is lost
  wait: 200, // the other side's snap waits this long for the player to be on their own side of the line
  huddle: 130, // lining up takes this long at most
  dead: 44, // between the whistle and lining up again
  over: 160, // a finished game stays up this long
  touch: 1.05, // the player brings down whoever has the ball by coming this near their middle
  hit: 0.95, // a dive brings down whoever it passes this near
  grab: 1.1, // an athlete wraps up another athlete from this near ...
  breaks: 0.5, // ... unless the tackle is broken: this much of the runner's dodge
  reach: 1.25, // a pass this near a receiver's middle is in their hands
  reachDef: 1.0, // ... a defender's
  reachYou: 1.25, // ... the player's
  low: 0.2, // a pass can be caught from this far over the turf ...
  high: 2.5, // ... to this far
  facing: 80, // the player catches a pass they look at within this many degrees; else it only comes off them
  cone: 14, // the player's throw goes to a receiver they look at within this many degrees
  speed: 0.9, // how fast a pass covers the ground
  far: 30, // the longest pass
  hand: 1.6, // how high a ball leaves a hand
  chest: 1.3, // how high it is thrown to arrive
  loose: 0.95, // the speed of a throw at nobody
  early: 5, // a pass cannot be touched for this long after it leaves the hand
  crowd: 1.7, // a defender this near a receiver contests the catch
  slow: 0, // the slowness a player carries the ball with (the effect's strength: 0 is the first)
};

/** The ball: light enough to hang a little. */
export const FOOTBALL = { ...BALL, ...BALLS.football };

/** The routes a receiver may run: turns as [blocks downfield, blocks towards the middle] from where they line up. */
export const ROUTES = {
  go: [[18, 0]],
  slant: [[2, 0], [9, 6]],
  out: [[6, 0], [6.5, -2.6]],
  curl: [[9, 0], [7.5, 1]],
  post: [[8, 0], [17, 6]],
  corner: [[8, 0], [15, -2.6]],
  cross: [[3, 0], [5, 11]],
  hitch: [[5, 0], [4, 0.6]],
};

/** Where everybody lines up for a play: the side with the ball `has`, the ball `at` blocks out. Places by position. */
export function lineup(has, at) {
  const o = (f, w) => spot(has, clamp(f, -ENDZONE + 0.6, LEN + ENDZONE - 0.8), w);
  return {
    qb: o(at - 3.5, 0),
    c: o(at - 0.6, 0),
    wl: o(at - 0.6, -7),
    wr: o(at - 0.6, 7),
    rush: o(at + 1.4, 0.9),
    cl: o(at + 3, -7),
    cr: o(at + 3, 7),
    s: o(Math.min(at + 9, LEN + 3), 0),
  };
}
/** Who plays where, by which side has the ball: the player is "p", their partners m0 to m2, the others a0 to a2 and aq. */
export const SLOTS = {
  home: { p: "qb", m0: "c", m1: "wl", m2: "wr", a0: "rush", a1: "cl", a2: "cr", aq: "s" },
  away: { aq: "qb", a0: "c", a1: "wl", a2: "wr", m0: "rush", m1: "cl", m2: "cr", p: "s" },
};
/** Who covers whom. */
export const COVERS = { cl: "wl", cr: "wr" };
const OFFENCE = new Set(["qb", "c", "wl", "wr"]);

/** Whether the player stands where a quarterback takes the snap. */
export function atSnap(has, at, p, k = GRID) {
  const q = fw(has, p);
  return q.f <= at - k.qb.near && q.f >= at - k.qb.far && Math.abs(q.w) <= k.qb.wide;
}
/** Whether a defender is on their own side of the line. */
export const onside = (has, at, p) => fw(has, p).f >= at + 0.3;

/** A receiver's route for a play: a way through the field, turned for their side, shortened near the goal line. */
export function routeFor(has, at, slot, name) {
  const side = slot === "wl" ? -1 : 1;
  const from = { f: at - 0.6, w: side * 7 };
  const turns = ROUTES[name];
  const deep = Math.max(...turns.map((t) => t[0]));
  const room = LEN + ENDZONE - 1.2 - from.f;
  const squeeze = Math.min(1, room / deep);
  return turns.map(([f, inw]) => spot(has, from.f + f * squeeze, clamp(from.w - side * inw, -WIDE + 0.9, WIDE - 0.9)));
}
/** The routes a side calls for a play: one for each receiver, not the same one twice. */
export function callRoutes(rand = Math.random) {
  const names = Object.keys(ROUTES);
  const a = names[Math.floor(rand() * names.length)];
  let b = names[Math.floor(rand() * names.length)];
  if (b === a) b = names[(names.indexOf(a) + 1 + Math.floor(rand() * (names.length - 1))) % names.length];
  return { wl: a, wr: b };
}

/**
 * The throw that leads somebody: from a hand at `from` to where `r` ({ x, z, vx, vz }) will be when the ball comes
 * down. Returns the ball's first move `v`, where it comes down `T`, and after how many moves `n`.
 */
export function leadThrow(from, r, k = GRID, ball = FOOTBALL) {
  let T = { x: r.x, z: r.z };
  let n = 4;
  for (let i = 0; i < 4; i++) {
    n = Math.max(4, Math.round(dist(from, T) / k.speed));
    T = keepIn({ x: r.x + (r.vx ?? 0) * n * 0.9, z: r.z + (r.vz ?? 0) * n * 0.9 }, 0.7);
  }
  const d = dist(from, T);
  if (d > k.far) {
    const u = unit(from, T);
    T = { x: from.x + u.x * k.far, z: from.z + u.z * k.far };
    n = Math.round(k.far / k.speed);
  }
  return { v: lobIn(from, { x: T.x, y: k.chest, z: T.z }, n, ball), T, n };
}

/** Where a ball thrown with first move `v` from `from` comes down to the turf, and after how many moves. */
export function landing(from, v, ball = FOOTBALL) {
  let y = from.y;
  let vy = v.y;
  let n = 0;
  while (n < 200 && (y > 0.25 || vy > 0)) {
    y += vy;
    vy -= ball.g;
    n++;
  }
  return { T: { x: from.x + v.x * n, z: from.z + v.z * n }, n };
}

/**
 * The player's throw. `from` is the hand, `look` where they look (a unit vector), `mates` the receivers
 * ({ id, x, z, vx, vz }). Looking at a receiver, or at where they are going (within k.cone degrees across), the ball is led to them; else it goes
 * where the player looks. Returns { v, T, n, to }: `to` the receiver it is meant for, if any.
 */
export function throwOf(from, look, mates, k = GRID, ball = FOOTBALL) {
  const flat = Math.hypot(look.x, look.z);
  let best;
  if (flat > 1e-6) {
    for (const r of mates) {
      const lead = leadThrow(from, r, k, ball);
      const u = unit(from, lead.T);
      if (!u.x && !u.z) continue;
      // looking at them, or at where they are going: either will do
      const w = unit(from, r);
      const cos = clamp(Math.max(look.x * u.x + look.z * u.z, look.x * w.x + look.z * w.z) / flat, -1, 1);
      const off = (Math.acos(cos) * 180) / Math.PI;
      if (off <= k.cone && (!best || off < best.off)) best = { ...lead, to: r.id, off };
    }
  }
  if (best) return { v: best.v, T: best.T, n: best.n, to: best.to };
  const v = { x: look.x * k.loose, y: look.y * k.loose + 0.12, z: look.z * k.loose };
  return { v, ...landing(from, v, ball), to: undefined };
}

/**
 * Who a pass comes to on this move. `a` and `b` are the ball before and after it ({ x, y, z }), `ball` its notes
 * ({ to, side, by, at }: who it is meant for, which side threw it, who threw it, when), `bodies` everybody
 * ({ id, side, slot, human, x, z, look: { x, z } for the player, tier }). Returns undefined, or { id, kind }:
 * "catch" | "drop" (it came to a receiver's hands and stayed, or did not), "pick" | "knock" (a defender took it, or
 * only got a hand to it).
 */
export function catchOf(a, b, ball, bodies, now, rand = Math.random, k = GRID) {
  if (now - ball.at < k.early) return undefined;
  let first;
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const l2 = dx * dx + dz * dz;
  for (const m of bodies) {
    if (m.id === ball.by) continue;
    const mine = m.side === ball.side;
    if (mine && m.slot !== "wl" && m.slot !== "wr") continue;
    const t = l2 < 1e-9 ? 0 : clamp(((m.x - a.x) * dx + (m.z - a.z) * dz) / l2, 0, 1);
    const p = { x: a.x + dx * t, y: a.y + (b.y - a.y) * t, z: a.z + dz * t };
    if (p.y < k.low || p.y > k.high) continue;
    const reach = m.human ? k.reachYou : mine ? k.reach : (m.tier.cover.reach ?? k.reachDef);
    if (dist(p, m) > reach) continue;
    if (!first || t < first.t) first = { m, t, p };
  }
  if (!first) return undefined;
  const m = first.m;
  if (m.side !== ball.side) {
    if (m.human) {
      const u = unit(m, a);
      const l = Math.hypot(m.look?.x ?? 0, m.look?.z ?? 0);
      const cos = l > 1e-6 ? (m.look.x * u.x + m.look.z * u.z) / l : -1;
      return { id: m.id, kind: cos >= Math.cos((k.facing * Math.PI) / 180) ? "pick" : "knock" };
    }
    return { id: m.id, kind: rand() < m.tier.pick ? "pick" : "knock" };
  }
  if (m.human) return { id: m.id, kind: "catch" };
  const crowd = bodies.filter((d) => d.side !== ball.side && dist(d, m) <= k.crowd);
  let p = m.tier.hands * (m.id === ball.to || ball.to === undefined ? 1 : 0.7);
  for (const d of crowd) p *= 1 - (d.human ? 0.35 : d.tier.knock);
  return { id: m.id, kind: rand() < p ? "catch" : "drop" };
}

// ---------------------------------------------------------------------------------------------------------------
// The count of a game: drives, downs, the line to gain, the score.

/** A game at its start: the player's side has the ball first. */
export function newGame(k = GRID) {
  return { home: 0, away: 0, has: "home", drive: { home: 1, away: 0 }, down: 1, at: k.start, gain: k.half, max: k.drives, ot: false };
}

/**
 * The game after a play. `r` is how the play ended, as the side with the ball sees it:
 *   { kind: "gain", f }    the ball is dead `f` blocks out (a run, a catch, a sack)
 *   { kind: "incomplete" } | { kind: "delay" }    a down gone, the ball where it was
 *   { kind: "td" }         a touchdown
 *   { kind: "turnover" }   the other side has taken the ball and been brought down
 *   { kind: "pickTd" }     ... and has taken it all the way back
 *   { kind: "offside" }    a defender crossed too soon: the ball moves up and the down is played again
 * Returns the game as it now stands, and what happened: `what` "first" | "down" | "downs" (the ball lost on downs) |
 * "td" | "turnover" | "pickTd" | "offside", `drive` true when a new drive starts, `over` "home" | "away" | "draw"
 * when the game is done, `extra` true when this drive is the first of an extra turn each.
 */
export function afterPlay(g0, r, k = GRID) {
  const g = { ...g0, drive: { ...g0.drive } };
  let what = "down";
  let ends = false;
  if (r.kind === "td") {
    g[g.has] += k.td;
    what = "td";
    ends = true;
  } else if (r.kind === "pickTd") {
    g[other(g.has)] += k.td;
    what = "pickTd";
    ends = true;
  } else if (r.kind === "turnover") {
    what = "turnover";
    ends = true;
  } else if (r.kind === "offside") {
    g.at = Math.min(g.at + k.penalty, g.gain - 0.5);
    what = "offside";
  } else {
    if (r.kind === "gain") g.at = clamp(r.f, 0.5, LEN - 0.5);
    if (r.kind === "gain" && g.gain < LEN && g.at >= g.gain) {
      g.down = 1;
      g.gain = LEN;
      what = "first";
    } else {
      g.down += 1;
      if (g.down > k.downs) {
        what = "downs";
        ends = true;
      }
    }
  }
  if (!ends) return { g, what, drive: false };
  // the drive is over: is the game?
  const left = { home: g.max - g.drive.home, away: g.max - g.drive.away };
  let over;
  if (g.home + k.td * left.home < g.away) over = "away";
  else if (g.away + k.td * left.away < g.home) over = "home";
  else if (!left.home && !left.away) {
    if (g.home !== g.away) over = g.home > g.away ? "home" : "away";
    else if (g.ot) over = "draw";
  }
  if (over) return { g, what, drive: false, over };
  let extra = false;
  if (!left.home && !left.away) {
    g.ot = true;
    g.max += 1;
    extra = true;
  }
  g.has = other(g.has);
  g.drive[g.has] += 1;
  g.down = 1;
  g.at = k.start;
  g.gain = k.half;
  return { g, what, drive: true, extra };
}

// ---------------------------------------------------------------------------------------------------------------
// The sides, and what every athlete wants.

/**
 * The sides the player meets, weakest first. speed, accel: how its receivers and runners move. hands: how surely a
 * pass in a receiver's hands is caught. cover: how its defenders shadow a receiver (their speed, how many ticks
 * behind the receiver's turns they are, how far off they stand, how soon they break on a thrown ball, how far they
 * reach for one). pick, knock:
 * how often a defender who gets to a pass takes it, and how often one beside a receiver breaks the catch up. rush:
 * its rusher's speed and how long a blocker holds them (ticks, against a blocker whose `block` is 40). qb: how long
 * its quarterback holds the ball at most (a time between the two), how open (blocks) a receiver must be and how
 * often it looks (readField), how far
 * off (blocks in ten) its passes land, how often it runs when rushed, how near a rusher it feels. dodge: how often a
 * runner turns out of a dive it sees. from, tell, dash, dashT, recover, lead, wild: the dive (flagRules.lungeOf).
 */
export const SIDES = [
  {
    id: "rookie", name: "Rookies", squad: "the Rookies", speed: 0.2, accel: 0.03, hands: 0.8, cover: { speed: 0.19, lag: 9, cushion: 1.5, react: 9, reach: 0.7 }, pick: 0.06, knock: 0.22,
    rush: { speed: 0.19, shed: 40 }, block: 30, qb: { hold: [70, 110], need: 0.8, think: 8, spray: 1.5, scramble: 0.1, sense: 2.6 }, dodge: 0.15,
    from: 2.6, tell: 13, dash: 0.36, dashT: 8, recover: 50, lead: 0.4, wild: 0.2,
    trophy: "minecraft:waxed_copper", medal: "bronze",
  },
  {
    id: "pro", name: "Pros", squad: "the Pros", speed: 0.225, accel: 0.034, hands: 0.88, cover: { speed: 0.225, lag: 6, cushion: 1.5, react: 6, reach: 0.95 }, pick: 0.14, knock: 0.38,
    rush: { speed: 0.22, shed: 28 }, block: 40, qb: { hold: [50, 85], need: 1.2, think: 5, spray: 0.8, scramble: 0.25, sense: 3 }, dodge: 0.45,
    from: 3, tell: 10, dash: 0.45, dashT: 8, recover: 36, lead: 0.8, wild: 0.08,
    trophy: "minecraft:iron_block", medal: "silver",
  },
  {
    id: "allstar", name: "All-Stars", squad: "the All-Stars", speed: 0.24, accel: 0.04, hands: 0.95, cover: { speed: 0.23, lag: 5, cushion: 1.5, react: 5, reach: 1 }, pick: 0.24, knock: 0.42,
    rush: { speed: 0.24, shed: 28 }, block: 50, qb: { hold: [40, 70], need: 1.4, think: 3, spray: 0.4, scramble: 0.4, sense: 3.4 }, dodge: 0.7,
    from: 3.4, tell: 8, dash: 0.5, dashT: 8, recover: 28, lead: 1, wild: 0,
    trophy: "minecraft:gold_block", medal: "gold",
  },
];
/** The player's partners: steady, and no stars. */
export const MATES = {
  id: "mates", speed: 0.22, accel: 0.033, hands: 0.88, cover: { speed: 0.215, lag: 7, cushion: 1.5, react: 7, reach: 0.9 }, pick: 0.1, knock: 0.33,
  rush: { speed: 0.215, shed: 30 }, block: 40, qb: { hold: [50, 85], need: 1.2, think: 5, spray: 0.8, scramble: 0.2, sense: 3 }, dodge: 0.4,
  from: 3, tell: 10, dash: 0.44, dashT: 8, recover: 38, lead: 0.8, wild: 0.08,
};
export const sideById = (id) => SIDES.find((s) => s.id === id);

/** The poses of an athlete here (BP/entities/athlete.json zoocraft:pose). */
// aim: the ball held ready at the hip; hold: running with it tucked there; windup: the arm drawn back to throw
export const FPOSE = { stand: 0, run: 1, guard: 4, reach: 5, cheer: 7, hold: 8, windup: 9, aim: 10, down: 11, crouch: 13 };

/** Where a runner is brought down or steps out, as their own side sees it: the ball is dead there. */
export function deadAt(side, p) {
  return clamp(fw(side, p).f, -ENDZONE, LEN + ENDZONE);
}
/** Whether whoever has the ball has reached the end zone they attack. */
export const scored = (side, p) => fw(side, p).f >= LEN;
/** Whether whoever has the ball has stepped off the field. */
export const steppedOut = (p) => fieldOut(p) > 0;

/**
 * Who has brought a runner down, if anybody. The player is brought down only by a dive: one of `foes` in the dash of
 * a dive (mem.l) within reach of them. An athlete is wrapped up by any athlete who gets a hand on them, unless they
 * break that one tackle (told once for each tackler, and kept in mem.d; never when `sure`: a quarterback in the
 * pocket breaks none).
 */
export function tackledBy(runner, foes, mem, rand = Math.random, sure = false, k = GRID) {
  for (const m of foes) {
    if (m.human) continue;
    if (runner.human) {
      if (mem.l?.[m.id]?.phase === "dash" && dist(m, runner) <= k.hit) return m.id;
      continue;
    }
    if (dist(m, runner) > k.grab) continue;
    if (sure) return m.id;
    const key = `b:${runner.id}:${m.id}`;
    mem.d = mem.d ?? {};
    if (mem.d[key] === undefined) mem.d[key] = rand() < runner.tier.dodge * k.breaks;
    if (!mem.d[key]) return m.id;
  }
  return undefined;
}

/**
 * What every athlete wants this tick.
 *   s.now, s.phase   "huddle" (to their places) | "set" (in them) | "live" | "dead" | "over"
 *   s.has, s.at      the side with the ball, and how far out the ball lies (the line of scrimmage)
 *   s.snapAt         when the ball was snapped
 *   s.ball           { state: "held" | "air" | "dead", carrier (id), free (true once the carrier may be chased down:
 *                    past the line, or after a catch), T, due (the tick a pass comes down), to, thrownAt }
 *   s.bodies         [{ id, side, slot, human, x, z, vx, vz, tier }]: slot "qb" "c" "wl" "wr" | "rush" "cl" "cr" "s"
 *   s.routes         { wl, wr }: each receiver's way (points)
 *   s.mem            what they remember between ticks (returned, changed, as mem)
 * Returns { orders: { id: { go, speed, accel, face, pose, state, throw, away } }, mem }: state "tell", "dash" or
 * "rest" in a dive; throw { v, T, n, to } is a quarterback's pass, to be made now; away true: it throws the ball away.
 */
export function footballPlan(s, rand = Math.random, k = GRID) {
  const mem = { ...s.mem };
  for (const key of ["l", "r", "trail", "shed", "q", "d"]) mem[key] = { ...mem[key] };
  const orders = {};
  const off = s.has;
  const at = s.at;
  const ai = s.bodies.filter((m) => !m.human);
  const by = (side, slot) => s.bodies.find((m) => m.side === side && m.slot === slot);
  const places = lineup(off, at);
  const ball = s.ball ?? {};
  const carrier = ball.state === "held" ? s.bodies.find((m) => m.id === ball.carrier) : undefined;
  const t = s.now - (s.snapAt ?? s.now);
  if (s.phase !== "live") {
    for (const m of ai) {
      mem.l[m.id] = {};
      const p = places[m.slot];
      const there = dist(m, p) < 0.5;
      const line = m.slot === "c" || m.slot === "rush";
      orders[m.id] = {
        go: s.phase === "dead" || s.phase === "over" ? undefined : p,
        speed: m.tier.speed * 0.95,
        face: OFFENCE.has(m.slot) ? spot(off, at + 20, fw(off, m).w) : spot(off, at - 3.5, 0),
        pose: s.phase === "set" && there && line ? FPOSE.crouch : undefined,
      };
    }
    return { orders, mem };
  }
  // the receivers' trails: what whoever covers them is still reading
  for (const m of s.bodies) {
    if (m.slot !== "wl" && m.slot !== "wr") continue;
    const tr = [...(mem.trail[m.id] ?? []), { x: m.x, z: m.z }];
    mem.trail[m.id] = tr.slice(-12);
  }
  const defs = s.bodies.filter((m) => m.side !== off);
  // --- a dive once begun is gone through with, whatever else happens
  const busy = new Set();
  for (const m of ai) {
    if (!mem.l[m.id]?.phase) continue;
    if (m.id === ball.carrier) {
      mem.l[m.id] = {};
      continue;
    }
    const r = lungeOf(m, mem.l[m.id], undefined, m.tier, s.now, undefined, keepIn, rand);
    mem.l[m.id] = r.l;
    if (!r.order) continue;
    orders[m.id] = { ...r.order, face: r.order.face ? { x: m.x + r.order.face.x * 3, z: m.z + r.order.face.z * 3 } : undefined, pose: r.order.state === "tell" ? FPOSE.crouch : r.order.state === "dash" ? FPOSE.reach : FPOSE.stand };
    busy.add(m.id);
  }
  const chase = (m, prey, speed) => {
    // to where they will be, not where they are
    let p = prey;
    for (let i = 0; i < 2; i++) {
      const n = Math.min(30, dist(m, p) / Math.max(0.05, speed));
      p = { x: prey.x + (prey.vx ?? 0) * n, z: prey.z + (prey.vz ?? 0) * n };
    }
    return keepIn(p, 0.3);
  };
  const dive = (m, prey, base) => {
    const r = lungeOf(m, mem.l[m.id], prey, m.tier, s.now, base, keepIn, rand);
    mem.l[m.id] = r.l;
    const o = r.order;
    if (o.state) return { ...o, face: o.face ? { x: m.x + o.face.x * 3, z: m.z + o.face.z * 3 } : undefined, pose: FPOSE.crouch };
    return o;
  };
  // --- somebody is running with the ball where they may be brought down: everybody on the other side goes for them
  if (carrier && ball.free) {
    const prey = { x: carrier.x, z: carrier.z, vx: carrier.vx, vz: carrier.vz };
    for (const m of ai) {
      if (busy.has(m.id)) continue;
      if (m.id === carrier.id) {
        orders[m.id] = runWith(m, s.bodies.filter((d) => d.side !== m.side), mem, s.now, rand);
        continue;
      }
      if (m.side === carrier.side) {
        // their own side goes with them
        const q = fw(m.side, carrier);
        const mine = fw(m.side, m);
        orders[m.id] = { go: spot(m.side, q.f + 2, clamp(q.w + (mine.w >= q.w ? 3 : -3), -WIDE + 1, WIDE - 1)), speed: m.tier.speed * 0.9, pose: FPOSE.run };
        continue;
      }
      // the player is dived at, so that they can see it coming; an athlete is simply run down
      const sp = m.tier.cover.speed;
      const base = { go: chase(m, prey, sp), speed: sp, accel: m.tier.accel, pose: FPOSE.run };
      orders[m.id] = carrier.human ? dive(m, prey, base) : base;
    }
    return { orders, mem };
  }
  // --- a pass is in the air
  if (ball.state === "air") {
    const T = ball.T;
    const left = Math.max(0, (ball.due ?? s.now) - s.now);
    const mates = ai.filter((m) => m.side === off && (m.slot === "wl" || m.slot === "wr"));
    const meant = ball.to !== undefined ? mates.find((m) => m.id === ball.to) : mates.filter((m) => dist(m, T) <= 9).sort((a, b) => dist(a, T) - dist(b, T))[0];
    for (const m of ai) {
      if (busy.has(m.id)) continue;
      if (m.side === off) {
        if (m === meant) orders[m.id] = { go: T, speed: m.tier.speed * 1.05, accel: m.tier.accel * 1.3, face: s.ballAt ?? T, pose: left <= 6 ? FPOSE.reach : FPOSE.run };
        else orders[m.id] = { go: undefined, speed: 0, face: T };
        continue;
      }
      const cv = m.tier.cover;
      if (s.now - ball.thrownAt < cv.react) {
        orders[m.id] = mem.r[m.id] ?? { go: undefined, speed: 0 };
        continue;
      }
      const near = dist(m, T) <= cv.speed * left + 4;
      orders[m.id] = { go: near ? T : meant ? { x: meant.x, z: meant.z } : T, speed: cv.speed * 1.05, accel: m.tier.accel * 1.2, face: s.ballAt ?? T, pose: left <= 6 && dist(m, T) < 2 ? FPOSE.reach : FPOSE.run };
    }
    return { orders, mem };
  }
  // --- the quarterback has it behind the line
  const qb = by(off, "qb");
  const rusher = by(other(off), "rush");
  const blocker = by(off, "c");
  const counted = t >= k.count;
  for (const m of ai) {
    if (busy.has(m.id)) continue;
    let o;
    if (m.slot === "wl" || m.slot === "wr") {
      const pts = s.routes?.[m.slot] ?? [];
      const note = mem.r[m.id]?.route ?? { i: 0 };
      let i = note.i;
      while (i < pts.length && dist(m, pts[i]) < 0.8) i++;
      if (i < pts.length) o = { go: pts[i], speed: m.tier.speed, accel: m.tier.accel, pose: FPOSE.run, route: { i } };
      else {
        // the route is run: work to open grass, away from whoever is nearest, never back behind the line
        const foe = defs.slice().sort((a, b) => dist(a, m) - dist(b, m))[0];
        const u = foe ? unit(foe, m) : { x: 0, z: 0 };
        const q = fw(off, { x: m.x + u.x * 3, z: m.z + u.z * 3 });
        o = { go: spot(off, clamp(q.f, at + 3, LEN + ENDZONE - 1), clamp(q.w, -WIDE + 1, WIDE - 1)), speed: m.tier.speed * 0.8, accel: m.tier.accel, face: qb ? { x: qb.x, z: qb.z } : undefined, pose: FPOSE.run, route: { i } };
      }
    } else if (m.slot === "c") {
      // the blocker stays between the rusher and the quarterback
      if (rusher && qb) {
        const u = unit(rusher, qb);
        o = { go: { x: rusher.x + u.x * 1.0, z: rusher.z + u.z * 1.0 }, speed: m.tier.speed, accel: m.tier.accel * 1.5, face: { x: rusher.x, z: rusher.z }, pose: FPOSE.guard };
      } else o = { go: undefined, speed: 0 };
    } else if (m.slot === "qb") {
      o = quarterback(m, s, mem, defs, rand, k);
    } else if (m.slot === "rush") {
      if (!counted || !qb) o = { go: places.rush, speed: m.tier.rush.speed, pose: FPOSE.crouch, face: qb ? { x: qb.x, z: qb.z } : undefined };
      else {
        // held up by the blocker for a while, then through
        const note = mem.shed[m.id] ?? {};
        let held = false;
        if (blocker && !note.free) {
          if (note.since === undefined && dist(m, blocker) < 1.6) note.since = s.now;
          if (note.since !== undefined) {
            const need = m.tier.rush.shed * ((blocker.tier?.block ?? 40) / 40);
            if (s.now - note.since >= need) note.free = true;
            else held = true;
          }
        }
        mem.shed[m.id] = note;
        const prey = { x: qb.x, z: qb.z, vx: qb.vx, vz: qb.vz };
        if (held) o = { go: { x: qb.x, z: qb.z }, speed: 0.035, accel: 0.02, face: { x: qb.x, z: qb.z }, pose: FPOSE.guard };
        else {
          const base = { go: chase(m, prey, m.tier.rush.speed), speed: m.tier.rush.speed, accel: m.tier.accel, pose: FPOSE.run };
          o = qb.human ? dive(m, prey, base) : base;
        }
      }
    } else if (m.slot === "cl" || m.slot === "cr") {
      const r = by(off, COVERS[m.slot]);
      if (!r) o = { go: places[m.slot], speed: m.tier.cover.speed };
      else {
        const cv = m.tier.cover;
        const tr = mem.trail[r.id] ?? [];
        // it reads them late: where they were going a moment ago, carried on. On a straight run that is where they
        // are; after a turn it is wrong for as long as the read is late, and that is the window
        const i = Math.max(0, tr.length - 1 - cv.lag);
        const seen = tr[i] ?? r;
        const before = tr[i - 1] ?? seen;
        const late = tr.length - 1 - i;
        const q = fw(off, { x: seen.x + (seen.x - before.x) * late, z: seen.z + (seen.z - before.z) * late });
        // off them by its cushion, on the goal's side; it gives ground, and never comes up to meet them
        const deep = Math.max(q.f + cv.cushion, Math.min(fw(off, m).f, at + 3));
        o = { go: spot(off, clamp(deep, at + 1, LEN + ENDZONE - 0.6), clamp(q.w * 0.94, -WIDE + 0.6, WIDE - 0.6)), speed: cv.speed, accel: m.tier.accel, face: { x: r.x, z: r.z }, pose: FPOSE.run };
      }
    } else {
      // the safety: deeper than the deepest receiver, shaded their way
      const rs = s.bodies.filter((r) => r.side === off && (r.slot === "wl" || r.slot === "wr")).map((r) => fw(off, r));
      const deep = rs.sort((a, b) => b.f - a.f)[0];
      o = { go: spot(off, clamp(Math.max(at + 9, (deep?.f ?? at) + 2.5), at + 4, LEN + ENDZONE - 0.8), clamp((deep?.w ?? 0) * 0.45, -WIDE + 1, WIDE - 1)), speed: m.tier.cover.speed, accel: m.tier.accel, face: qb ? { x: qb.x, z: qb.z } : undefined, pose: FPOSE.run };
    }
    orders[m.id] = o;
    mem.r[m.id] = { go: o.go, speed: o.speed, accel: o.accel, pose: o.pose, route: o.route };
  }
  return { orders, mem };
}

/** How a runner goes: for the goal line, round whoever is in the way, out of a dive they see coming. */
function runWith(m, foes, mem, now, rand) {
  const q = fw(m.side, m);
  let w = q.w;
  // whoever is ahead and near pushes them across
  let push = 0;
  for (const d of foes) {
    const dq = fw(m.side, d);
    const ahead = dq.f - q.f;
    if (ahead < -1 || ahead > 7) continue;
    const across = dq.w - q.w;
    if (Math.abs(across) > 4.5) continue;
    push += (across >= 0 ? -1 : 1) * (4.5 - Math.abs(across)) * (1 - Math.max(0, ahead) / 8);
  }
  w = clamp(q.w + clamp(push, -4, 4), -WIDE + 1, WIDE - 1);
  // a dive they see coming: turn out of its line, if they read it
  for (const d of foes) {
    const l = mem.l?.[d.id];
    const near = dist(d, m) <= (d.tier?.from ?? 3) + 1;
    const key = `${m.id}:${d.id}`;
    if (d.human) {
      if (!near) continue;
      const note = mem.d[key];
      if (!note || now - note.at > 14) mem.d[key] = { at: now, turn: rand() < m.tier.dodge };
      if (mem.d[key].turn) w = clamp(q.w + (fw(m.side, d).w >= q.w ? -3.5 : 3.5), -WIDE + 1, WIDE - 1);
      continue;
    }
    if (l?.phase !== "tell" || !near) continue;
    if (!mem.d[key] || mem.d[key].tell !== l.until) mem.d[key] = { tell: l.until, turn: rand() < m.tier.dodge };
    if (!mem.d[key].turn) continue;
    // across the line of the dive, to the side they are already on
    const side = l.dir.x * (m.z - d.z) - l.dir.z * (m.x - d.x) >= 0 ? 1 : -1;
    const out = { x: m.x - l.dir.z * side * 3 + (m.side === "home" ? 1 : -1) * 1.5, z: m.z + l.dir.x * side * 3 };
    return { go: keepIn(out, 0.8), speed: m.tier.speed, accel: m.tier.accel * 1.4, pose: FPOSE.hold };
  }
  return { go: spot(m.side, LEN + ENDZONE - 0.5, w), speed: m.tier.speed, accel: m.tier.accel, pose: FPOSE.hold };
}

/** How open a receiver would be for a pass thrown now: how far the nearest defender will be from where it comes down. */
export function openness(from, r, defs, k = GRID) {
  const lead = leadThrow(from, r, k);
  let sep = 99;
  for (const d of defs) {
    const speed = d.human ? 0.26 : d.tier.cover.speed;
    const react = d.human ? 5 : d.tier.cover.react;
    sep = Math.min(sep, dist(d, lead.T) - speed * Math.max(0, lead.n - react));
    // somebody standing in the ball's way, where it is still low enough to reach
    for (let i = k.early; i < lead.n - 1; i++) {
      const y = from.y + lead.v.y * i - (FOOTBALL.g * i * (i - 1)) / 2;
      if (y > k.high) continue;
      if (dist(d, { x: from.x + lead.v.x * i, z: from.z + lead.v.z * i }) <= k.reachDef + 0.35) sep = Math.min(sep, 0);
    }
  }
  return { ...lead, sep };
}

/**
 * A quarterback's look at the field. A receiver is thrown to when they are as open as they are going to get: open
 * by cfg.need and no longer getting more so, or wide open (half as much again). A look is taken every cfg.think
 * ticks; between looks the last one stands. `note` is the quarterback's own (kept between ticks). Returns the most
 * open receiver's throw as `best` ({ v, T, n, sep, to }) and `now` true when it is the moment to throw it.
 */
export function readField(from, mates, defs, note, now, cfg, k = GRID) {
  if (note.seen && now - note.seen.at < cfg.think) return { best: note.seen.best, now: false };
  let best;
  const was = note.seps ?? {};
  const seps = {};
  let go = false;
  for (const r of mates) {
    const o = openness(from, r, defs, k);
    seps[r.id] = o.sep;
    if (!best || o.sep > best.sep) best = { ...o, to: r.id };
  }
  if (best) go = best.sep >= cfg.need * 1.5 || (best.sep >= cfg.need && was[best.to] !== undefined && best.sep <= was[best.to] + 0.02);
  note.seps = seps;
  note.seen = { at: now, best };
  return { best, now: go };
}

// The quarterback: drops back, looks for whoever is open enough, and throws when they are, or when the time is up.
function quarterback(m, s, mem, defs, rand, k) {
  const off = m.side;
  const at = s.at;
  const t = s.now - s.snapAt;
  const note = mem.q[m.id] ?? { hold: m.tier.qb.hold[0] + Math.floor(rand() * (m.tier.qb.hold[1] - m.tier.qb.hold[0])) };
  mem.q[m.id] = note;
  const back = spot(off, at - 6, 0);
  const stand = { go: back, speed: m.tier.speed * 0.8, accel: m.tier.accel, face: spot(off, at + 12, 0), pose: FPOSE.aim };
  if (note.run) return { go: spot(off, LEN + ENDZONE - 0.5, note.run * (WIDE - 2)), speed: m.tier.speed, accel: m.tier.accel, pose: FPOSE.hold };
  if (t < 14) return stand;
  const from = { x: m.x, y: k.hand, z: m.z };
  const mates = s.bodies.filter((r) => r.side === off && (r.slot === "wl" || r.slot === "wr"));
  const look = readField(from, mates, defs, note, s.now, m.tier.qb, k);
  const best = look.best;
  const rushed = defs.some((d) => dist(d, m) <= m.tier.qb.sense && (d.human || mem.shed?.[d.id]?.free || d.slot !== "rush") && t >= k.count);
  const aim = (o, wide) => {
    const err = (m.tier.qb.spray * wide * dist(from, o.T)) / 10;
    const T = keepIn({ x: o.T.x + (rand() * 2 - 1) * err, z: o.T.z + (rand() * 2 - 1) * err }, 0.5);
    return { v: lobIn(from, { x: T.x, y: k.chest, z: T.z }, o.n, FOOTBALL), T, n: o.n, to: o.to };
  };
  if (look.now && t >= m.tier.qb.hold[0] * 0.5) return { ...stand, throw: aim(best, 1) };
  if (rushed) {
    if (best && best.sep >= m.tier.qb.need * 0.45) return { ...stand, throw: aim(best, 1.8) };
    if (rand() < m.tier.qb.scramble) {
      // tuck it and run, away from whoever is coming
      const d = defs.slice().sort((a, b) => dist(a, m) - dist(b, m))[0];
      note.run = fw(off, d).w >= fw(off, m).w ? -1 : 1;
      return { go: spot(off, LEN + ENDZONE - 0.5, note.run * (WIDE - 2)), speed: m.tier.speed, accel: m.tier.accel, pose: FPOSE.hold };
    }
    return { ...stand, away: true };
  }
  if (t >= note.hold) return best && best.sep >= 0.2 ? { ...stand, throw: aim(best, 1.3) } : { ...stand, away: true };
  return stand;
}
