// Basketball in the Sports dimension (0.1.408; pure): the Lions' Den at the end of the orange tunnel, its court and
// hoops, the scoreboards, and the rules of a game of one on one. Austin, 6 Dec: "plenty of tunnels that lead to games
// like basketball ..." and "I want these sports to be clean, smooth, and the spaces you play to be unique and cool".
// Everything is measured as the clubhouse is (sports/hubRules.js): from the middle of the hall's floor, y 0 where
// feet stand. A block's column x covers x to x + 1, so the court's middle line is at x 0.5.

/** The den's plan: raise it when the plan changes, and the den is built again. */
export const DEN_V = 1;

export const HOOP = "zoocraft:hoop";
export const BALL_ITEM = "zoocraft:basketball";

const WOOD = "minecraft:stripped_oak_wood";
const DARK = "minecraft:stripped_spruce_wood";
const COURT = "minecraft:stripped_birch_wood";
const LINE = "minecraft:smooth_quartz";
const PAINT = "minecraft:orange_concrete";
const GLOW = "minecraft:ochre_froglight";
const BARRIER = "minecraft:barrier";
const LAMP = "minecraft:light_block_15";
const BOARD_OFF = "minecraft:black_concrete";

/** The den's measures, in block columns unless said. */
export const DEN = {
  box: { x0: -23, x1: 23, z0: -67, z1: -35, y0: -1, y1: 16 }, // everything the den is
  court: { x0: -14, x1: 14, z0: -58, z1: -44 }, // inside the lines (the lines are its outermost blocks)
  cage: { x0: -16, x1: 16, z0: -60, z1: -42, top: 10 }, // the low wall round the court, and the unseen wall over it
  gate: { x0: -1, x1: 1, z: -42, high: 3 }, // the way in through the low wall
  mid: { x: 0.5, z: -50.5 }, // the middle of the court (not a column: a point)
  walk: 2, // the walkway round the cage
  rows: 4, // rows of seats
  wallTop: 10,
  northTop: 16,
  table: { x: 3, y: 0, z: -41 }, // the scorer's table: a lectern by the way in
  sign: { x: 4, y: 0, z: -41, turn: 0 },
};

/** The area of columns to load to build the den or play in it. */
export function denArea() {
  return { from: { x: DEN.box.x0 - 1, z: DEN.box.z0 - 1 }, to: { x: DEN.box.x1 + 1, z: DEN.box.z1 + 1 } };
}

/**
 * The hoops. `x y z` is the middle of the ring (a point), `side` +1 for the east end and -1 for the west, `block` the
 * column the ring's block stands in, `board` the columns of the backboard's panes.
 */
export const RIMS = {
  east: { id: "east", x: 12.95, y: 3, z: -50.5, side: 1, block: { x: 12, y: 2, z: -51 }, face: "west" },
  west: { id: "west", x: -11.95, y: 3, z: -50.5, side: -1, block: { x: -12, y: 2, z: -51 }, face: "east" },
};

/** Whether a point is inside the cage: where a ball or a player in a game belongs. */
export function inCage(p, slack = 0) {
  const c = DEN.cage;
  return p.x > c.x0 + 1 - slack && p.x < c.x1 + slack && p.z > c.z0 + 1 - slack && p.z < c.z1 + slack;
}

/** Whether a point is anywhere in the den (the stands and the walkways too). */
export function inDen(p) {
  const b = DEN.box;
  return p.x >= b.x0 && p.x <= b.x1 + 1 && p.z >= b.z0 && p.z <= b.z1 + 1 && p.y >= b.y0 - 2 && p.y <= b.y1 + 4;
}

/** A point held inside the cage, `pad` in from its walls. */
export function intoCage(p, pad = 0.6) {
  const c = DEN.cage;
  return { x: Math.min(c.x1 - pad, Math.max(c.x0 + 1 + pad, p.x)), y: p.y, z: Math.min(c.z1 - pad, Math.max(c.z0 + 1 + pad, p.z)) };
}

/** The lion on the north wall, top row first: m mane, d dark mane, g gold, k eye, w muzzle, n nose. */
export const LION = [
  "....mmmmmmm....",
  "..mmdmmmmmdmm..",
  ".mmmgggggggmmm.",
  ".mdggkgggkggdm.",
  "mmmgggggggggmmm",
  "mmdgggwnwgggdmm",
  ".mmggwwnwwggmm.",
  ".mmmgwwkwwgmmm.",
  "..mdmgggggmdm..",
  "...mmmmmmmmm...",
  ".....mmdmm.....",
];
const LION_BLOCKS = { m: "minecraft:orange_concrete", d: "minecraft:brown_concrete", g: "minecraft:yellow_concrete", k: "minecraft:black_concrete", w: "minecraft:white_concrete", n: "minecraft:brown_concrete" };

const ringOf = (x, z) => Math.max(Math.abs(x) - 18, z + 40, -62 - z); // 1 to 4: a row of seats; 5: the outer wall

/**
 * Every block of the den: a Map of "x,y,z" to the block's id (the hoops' own blocks are in denHoops, set after).
 * Air is left out: a den built over an older plan is cleared first.
 */
export function denCells() {
  const m = new Map();
  const put = (x, y, z, id) => m.set(`${x},${y},${z}`, id);
  const { box, court, cage, gate } = DEN;
  const midX = 0;
  const midZ = -51;
  for (let x = box.x0; x <= box.x1; x++) {
    for (let z = box.z0; z <= box.z1; z++) {
      if (z === box.z1 && Math.abs(x) <= 3) {
        // the tunnel's last columns are the clubhouse's (its doorway, up to its roof at y 5): the den's wall goes on over it
        for (let y = 6; y <= DEN.wallTop; y++) put(x, y, z, y === DEN.wallTop ? DARK : WOOD);
        continue;
      }
      const r = ringOf(x, z);
      const inCourt = x >= court.x0 && x <= court.x1 && z >= court.z0 && z <= court.z1;
      const onCage = (x === cage.x0 || x === cage.x1 || z === cage.z0 || z === cage.z1) && x >= cage.x0 && x <= cage.x1 && z >= cage.z0 && z <= cage.z1;
      const inside = x > cage.x0 && x < cage.x1 && z > cage.z0 && z < cage.z1;
      const aisle = Math.abs(x) <= 2 && z > cage.z1;
      // the floor
      let floor = WOOD;
      if (inCourt) {
        floor = COURT;
        const dMid = Math.hypot(x - midX, z - midZ);
        if (x === court.x0 || x === court.x1 || z === court.z0 || z === court.z1 || x === midX) floor = LINE;
        if (dMid < 1.5) floor = PAINT;
        else if (dMid >= 2.5 && dMid < 3.5) floor = LINE;
        for (const rim of Object.values(RIMS)) {
          const ax = (x - midX) * rim.side; // how far towards this hoop's end
          const az = Math.abs(z - midZ);
          const dRim = Math.hypot(x + 0.5 - rim.x, z + 0.5 - rim.z);
          if (ax >= 9 && ax <= 13 && az <= 2) floor = PAINT; // the key
          else if ((ax >= 8 && ax <= 13 && az === 3) || (ax === 8 && az <= 3)) floor = LINE;
          else if (ax > 0 && ax < 14 && dRim >= 6.5 && dRim < 7.5 && floor === COURT) floor = LINE; // the three point line
        }
      } else if (inside || onCage || r >= 5) floor = DARK;
      else if (aisle && x === 0) floor = PAINT; // the tunnel's orange line runs on to the gate
      put(x, -1, z, floor);
      // the low wall round the court and the unseen wall over it
      if (onCage) {
        const inGate = z === gate.z && x >= gate.x0 && x <= gate.x1;
        const corner = (x === cage.x0 || x === cage.x1) && (z === cage.z0 || z === cage.z1);
        if (!inGate) put(x, 0, z, corner || (x + z) % 4 === 0 ? PAINT : DARK);
        for (let y = inGate ? gate.high : 1; y < cage.top; y++) put(x, y, z, BARRIER);
      }
      if (inside || onCage) put(x, cage.top, z, BARRIER);
      // lamps nobody sees, low over the court
      if (inside && Math.abs(x) % 4 === 2 && (z - midZ) % 3 === 0) put(x, 5, z, LAMP);
      // the seats: each row a step higher, orange and gold by turns; an aisle from the tunnel to the gate
      if (r >= 1 && r <= DEN.rows && !aisle) {
        for (let y = 0; y < r; y++) put(x, y, z, y === r - 1 ? (r % 2 ? "minecraft:orange_terracotta" : "minecraft:yellow_terracotta") : WOOD);
      }
      // the outer wall, lamps in a band over the back row
      if (r === 5) {
        const top = z === box.z0 ? DEN.northTop : DEN.wallTop;
        for (let y = 0; y <= top; y++) {
          let id = WOOD;
          if (y === 0 || y === top) id = DARK;
          else if (y === 4 && (x + z) % 3 === 0) id = GLOW;
          put(x, y, z, id);
        }
      }
    }
  }
  // the scoreboards on the end walls, dark until a game lights them
  for (const b of Object.values(BOARDS)) {
    for (let c = 0; c < BOARD.width; c++) for (let row = 0; row < BOARD.height; row++) put(b.x, BOARD.top - row, b.z0 + c * b.step, BOARD_OFF);
  }
  // the lion on the north wall
  for (let row = 0; row < LION.length; row++) {
    for (let c = 0; c < LION[row].length; c++) {
      const id = LION_BLOCKS[LION[row][c]];
      if (id) put(c - 7, 15 - row, box.z0, id);
    }
  }
  // the hoops: a post and an arm behind the end line, a backboard of white glass
  for (const rim of Object.values(RIMS)) {
    const s = rim.side;
    for (let y = 0; y <= 4; y++) put(midX + 15 * s, y, midZ, "minecraft:polished_blackstone_wall");
    put(midX + 14 * s, 4, midZ, "minecraft:polished_blackstone_wall");
    for (let z = midZ - 1; z <= midZ + 1; z++) for (let y = 3; y <= 4; y++) put(midX + 13 * s, y, z, "minecraft:white_stained_glass_pane");
  }
  put(DEN.table.x, DEN.table.y, DEN.table.z, "minecraft:lectern");
  return m;
}

/** The den's plan in lists of at most `batch` blocks of one kind; the glass and the post, which join their neighbours, last. */
export function denBatches(batch = 2048) {
  const by = new Map();
  for (const [k, id] of denCells()) {
    const [x, y, z] = k.split(",").map(Number);
    if (!by.has(id)) by.set(id, []);
    by.get(id).push({ x, y, z });
  }
  const late = (id) => (/pane|wall$|lectern/.test(id) ? 1 : 0);
  const out = [];
  for (const id of [...by.keys()].sort((a, b) => late(a) - late(b) || (a < b ? -1 : 1))) {
    const cells = by.get(id);
    for (let i = 0; i < cells.length; i += batch) out.push({ id, cells: cells.slice(i, i + batch) });
  }
  return out;
}

/** The boxes that empty the den before it is built over an older plan (each under 32768 blocks). */
export function denClears() {
  const b = DEN.box;
  const out = [];
  for (let y = b.y0; y <= b.y1; y += 8) out.push({ from: { x: b.x0, y, z: b.z0 }, to: { x: b.x1, y: Math.min(b.y1, y + 7), z: b.z1 - 1 } });
  return out;
}

/** The ring blocks to set once the den stands: where, and which way each faces (out over the court). */
export function denHoops() {
  return Object.values(RIMS).map((r) => ({ ...r.block, face: r.face }));
}

// ---------------------------------------------------------------------------------------------------------------
// The scoreboards: 31 lamps wide and 5 high on each end wall: the home score, the clock, the away score.

export const BOARD = { width: 31, height: 5, top: 9 };
/** Each board: its wall's column x, the column z of its leftmost lamp as its readers see it, and the step to the next. */
export const BOARDS = {
  east: { x: 23, z0: -66, step: 1 },
  west: { x: -23, z0: -36, step: -1 },
};
const BOARD_LIT = { h: "minecraft:shroomlight", a: "minecraft:sea_lantern", c: "minecraft:ochre_froglight", ".": BOARD_OFF };

// Digits three wide and five high, rows top first.
const FONT = ["111101101101111", "010110010010111", "111001111100111", "111001111001111", "101101111001001", "111100111001111", "111100111101111", "111001001001001", "111101111101111", "111101111001111"];

/** The clock's words for a number of ticks left: minutes and seconds, the seconds rounded up. */
export function clockOf(ticks) {
  const s = Math.max(0, Math.ceil(ticks / 20));
  return { min: Math.min(9, Math.floor(s / 60)), sec: s % 60 };
}

/**
 * A board's picture: five rows of 31 letters, "." dark, "h" the home score's lamps, "a" the away score's, "c" the
 * clock's. Scores above 99 show as 99.
 */
export function boardRows(home, away, ticks) {
  const rows = Array.from({ length: BOARD.height }, () => Array(BOARD.width).fill("."));
  const digit = (n, col, ch) => {
    const bits = FONT[n];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (bits[r * 3 + c] === "1") rows[r][col + c] = ch;
  };
  const two = (n, col, ch) => {
    const v = Math.max(0, Math.min(99, Math.floor(n)));
    if (v >= 10) digit(Math.floor(v / 10), col, ch);
    digit(v % 10, col + 4, ch);
  };
  two(home, 0, "h");
  two(away, 24, "a");
  if (ticks !== undefined) {
    const { min, sec } = clockOf(ticks);
    digit(min, 9, "c");
    rows[1][13] = rows[3][13] = "c";
    digit(Math.floor(sec / 10), 15, "c");
    digit(sec % 10, 19, "c");
  }
  return rows.map((r) => r.join(""));
}

/** The lamps to change to turn one picture into another, on both boards: lists of blocks by id. */
export function boardChanges(before, after) {
  const by = new Map();
  for (let r = 0; r < BOARD.height; r++) {
    for (let c = 0; c < BOARD.width; c++) {
      const ch = after[r][c];
      if (before && before[r][c] === ch) continue;
      const id = BOARD_LIT[ch] ?? BOARD_OFF;
      if (!by.has(id)) by.set(id, []);
      for (const b of Object.values(BOARDS)) by.get(id).push({ x: b.x, y: BOARD.top - r, z: b.z0 + c * b.step });
    }
  }
  return [...by].map(([id, cells]) => ({ id, cells }));
}

// ---------------------------------------------------------------------------------------------------------------
// The game: one on one, full court. The player shoots at the east hoop, the rival at the west.

/** The numbers of the game. Times are ticks. */
export const GAME = {
  length: 2400, // two minutes
  three: 7, // a shot from farther than this from the ring's middle is worth three
  pick: 1.15, // how near a loose ball is picked up
  reach: 2.4, // ... and how far off the floor at most
  again: 12, // a thrower can't pick their own ball up again sooner than this
  shield: 160, // after a basket the ball is the other one's: the scorer leaves it alone this long, or until they have had it
  hold: 200, // ten seconds with the ball and it goes to the other one
  holdWarn: 60, // ... the last three are ticked off aloud
  poke: 1.15, // a defender this near the one with the ball is reaching in
  block: 1.7, // a defender this near a shooter, in front of them and off the floor, may get a hand to the shot
  blockLow: 0.3, // ... never with their feet lower off the floor than this
  blockHigh: 1.1, // ... and at their best from this high: a release that beats the defender's jump beats the block
  blockBest: 0.75, // the chance at their best
  stealWait: 50, // between a player's tries to knock the ball out of the rival's hands: a miss costs time
  missed: 25, // a reach that misses leaves the player slowed this long
  away: 100, // a player this long out of the cage has walked off the game
  tip: 60, // the count before the ball is live
  firstWait: 160, // the ball is the player's first; left lying this long, it is anybody's
  rest: 60, // a ball this long still where nobody can reach it is put back in the middle
  dunkPoints: 2,
};

/** The rivals, easiest first. Speeds are blocks a tick (a player runs at 0.28). */
export const TIERS = [
  { id: "rookie", name: "Rookie", rival: "the Rookie", speed: 0.165, accel: 0.03, react: 12, steal: 64, quality: 0.42, range: [2.5, 5.5], windup: 15, jumps: 0.3, loses: 0.4, trophy: "minecraft:waxed_copper", medal: "bronze" },
  { id: "pro", name: "Pro", rival: "the Pro", speed: 0.205, accel: 0.04, react: 8, steal: 42, quality: 0.68, range: [3, 7], windup: 12, jumps: 0.6, loses: 0.28, trophy: "minecraft:iron_block", medal: "silver" },
  { id: "allstar", name: "All-Star", rival: "the All-Star", speed: 0.245, accel: 0.05, react: 5, steal: 30, quality: 0.88, range: [3.5, 8.5], windup: 10, jumps: 0.85, loses: 0.18, trophy: "minecraft:gold_block", medal: "gold" },
];

export const tierById = (id) => TIERS.find((t) => t.id === id);

/** The tiers a player may take on: each one beaten opens the next. `won` is the list of beaten tier ids. */
export function openTiers(won = []) {
  const out = [];
  for (const t of TIERS) {
    out.push(t);
    if (!won.includes(t.id)) break;
  }
  return out;
}

/** The best trophy a list of beaten tiers earns: the block for the plinth in the clubhouse, or undefined. */
export function trophyFor(won = []) {
  let best;
  for (const t of TIERS) if (won.includes(t.id)) best = t;
  return best;
}

/**
 * The chance a defender in a shooter's face gets a hand to the shot: none from the floor, more the higher their feet
 * are when the ball is let go. A shooter who lets go early in the defender's jump is past them.
 */
export function blockChance(height, k = GAME) {
  return Math.max(0, Math.min(1, (height - k.blockLow) / (k.blockHigh - k.blockLow))) * k.blockBest;
}

/** What a basket is worth from where the shot was let go. */
export function pointsFrom(from, rim, k = GAME) {
  return Math.hypot(from.x - rim.x, from.z - rim.z) > k.three ? 3 : 2;
}

/** Where things start: the ball in the middle, the player a step back from it, the rival at its own line. */
export const SPOTS = {
  ball: { x: 0.5, y: 0, z: -50.5 },
  rival: { x: 6.5, y: 0, z: -50.5, ry: 90 },
  bench: { x: 8.5, y: 0, z: -43.5 },
};

/** Who is ahead when the clock runs out: "home", "away", or "tie" (then the next basket wins). */
export function leader(home, away) {
  return home > away ? "home" : away > home ? "away" : "tie";
}
