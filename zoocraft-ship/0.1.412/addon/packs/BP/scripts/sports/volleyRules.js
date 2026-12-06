// Volleyball in the Sports dimension (0.1.412; pure): the Cove at the end of the yellow tunnel, a beach under a sun
// going down into the sea, and the rules of a game of two against two. Austin, 6 Dec: "plenty of tunnels that lead to
// games like ... volleyball ..." and "I want these sports to be clean, smooth, and the spaces you play to be unique
// and cool". Everything is measured as the clubhouse is (sports/hubRules.js): from the middle of the hall's floor,
// y 0 where feet stand. A block's column x covers x to x + 1, so the court's middle is at x 0.5.
//
// Nobody holds this ball. A body that the ball comes within reach of plays it, and what it was doing decides how:
// on the sand it passes (the first touch up to the net for a partner, the second set high beside the net, the third
// over), in the air it attacks: the hardest ball that still clears the net from where it was met. So the whole game
// is being where the ball comes down, jumping to meet it, and looking where it should go.
import { BALL, BALLS, arcTo, lobIn } from "./ballRules.js";
import { BOARD, boardRows } from "./basketballRules.js";

/** The cove's plan: raise it when the plan changes, and the cove is built again. */
export const COVE_V = 1;

const SAND = "minecraft:sand";
const STONE = "minecraft:sandstone";
const WOOD = "minecraft:stripped_oak_wood";
const DARK = "minecraft:stripped_spruce_wood";
const LINE = "minecraft:white_concrete";
const PAINT = "minecraft:yellow_concrete";
const WATER = "minecraft:water";
const BARS = "minecraft:iron_bars";
const FENCE = "minecraft:oak_fence";
const BARRIER = "minecraft:barrier";
const LAMP = "minecraft:light_block_15";
const SUN = "minecraft:ochre_froglight";
const GLOW = "minecraft:sea_lantern";
const BOARD_OFF = "minecraft:black_concrete";
const TRUNK = "minecraft:jungle_log";
const FROND = "minecraft:jungle_leaves";
const LANTERN = "minecraft:lantern";

/** The cove's measures, in block columns unless said. */
export const COVE = {
  box: { x0: -23, x1: 23, z0: 35, z1: 67, y0: -2, y1: 16 }, // everything the cove is
  court: { x0: -5, x1: 5, z0: 42, z1: 60 }, // the lines are its outermost blocks
  net: { z: 51, x0: -5, x1: 5, high: 2, post: 6 }, // bars two high from line to line, a post beyond each end
  cage: { x0: -10, x1: 10, z0: 38, z1: 63, top: 10 }, // the fence round the sand, and the unseen wall over it
  gate: { x0: -1, x1: 1, z: 38, high: 3 }, // the way in through the fence
  cliff: 19, // the cliffs stand from this far to either side
  sea: 64, // the water begins here, behind the far side's end of the sand
  wallTop: 10,
  sunTop: 16,
  marks: { home: { x: 0, z: 40 }, away: { x: 0, z: 62 } }, // where a serve is made from: a yellow block in the sand
  table: { x: 3, y: 0, z: 37 }, // the scorer's table: a lectern on the boardwalk
  sign: { x: 4, y: 0, z: 37, turn: 8 },
};

/** The area of columns to load to build the cove or play in it. */
export function coveArea() {
  return { from: { x: COVE.box.x0 - 1, z: COVE.box.z0 - 1 }, to: { x: COVE.box.x1 + 1, z: COVE.box.z1 + 1 } };
}

/** Whether a point is anywhere in the cove. */
export function inCove(p) {
  const b = COVE.box;
  return p.x >= b.x0 && p.x <= b.x1 + 1 && p.z >= b.z0 && p.z <= b.z1 + 1 && (p.y === undefined || (p.y >= b.y0 - 2 && p.y <= b.y1 + 4));
}

/** Whether a point is on the sand inside the fence: where a ball or a player in a game belongs. */
export function inCage(p, slack = 0) {
  const c = COVE.cage;
  return p.x > c.x0 + 1 - slack && p.x < c.x1 + slack && p.z > c.z0 + 1 - slack && p.z < c.z1 + slack;
}

/** The scoreboards, set in the cliffs' faces either side: as the Lions' Den's are. */
export const COVE_BOARDS = { east: { x: 19, z0: 36, step: 1 }, west: { x: -19, z0: 66, step: -1 } };
const BOARD_LIT = { h: "minecraft:shroomlight", a: "minecraft:sea_lantern", c: "minecraft:ochre_froglight", ".": BOARD_OFF };

const noise = (x, z) => {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

// The cliffs' bands, from the sand up.
const BANDS = ["minecraft:red_terracotta", "minecraft:red_terracotta", "minecraft:orange_terracotta", "minecraft:orange_terracotta", "minecraft:white_terracotta", "minecraft:orange_terracotta", "minecraft:orange_terracotta", "minecraft:yellow_terracotta", "minecraft:red_terracotta", "minecraft:red_terracotta", "minecraft:hardened_clay", "minecraft:hardened_clay", "minecraft:hardened_clay"];
const cliffTop = (x, z) => COVE.wallTop + Math.floor(noise(x, z) * 3);

// The sky painted on the south wall, from the sea up: each band three rows, its top row broken into the next.
const SKY = ["minecraft:yellow_concrete", "minecraft:orange_concrete", "minecraft:pink_concrete", "minecraft:magenta_concrete", "minecraft:purple_concrete", "minecraft:blue_concrete"];
const skyAt = (x, y) => {
  const band = Math.min(SKY.length - 1, Math.floor(y / 3));
  const upper = Math.min(SKY.length - 1, band + 1);
  return y % 3 === 2 && (x & 1) === 0 ? SKY[upper] : SKY[band];
};
/** The sun on the south wall: half a disc on the sea's line, and the ring of sky it lights. */
export const SUN_R = 6.5;

// Where the water begins at a column x: straight behind the sand, and curving in toward the cliffs.
const shore = (x) => COVE.sea - Math.max(0, Math.floor((Math.abs(x) - COVE.cage.x1) * 0.5));

/** The palms: where each trunk stands, and which way its top leans. */
export const PALMS = [
  { x: -16, z: 40, lean: [1, 0] },
  { x: 16, z: 41, lean: [-1, 0] },
  { x: -15, z: 50, lean: [0, 1] },
  { x: 17, z: 51, lean: [0, -1] },
  { x: -17, z: 57, lean: [1, 0] },
  { x: 15, z: 58, lean: [-1, 0] },
];
/** The umbrellas, each over a pair of towels. */
export const SHADES = [
  { x: -13, z: 44, cloth: "red" },
  { x: 13, z: 46, cloth: "light_blue" },
  { x: -13, z: 54, cloth: "lime" },
  { x: 13, z: 55, cloth: "orange" },
];
/** The lanterns on their posts round the sand. */
export const TORCHES = [-1, 1].flatMap((s) => [40, 46, 52, 58].map((z) => ({ x: 11 * s, z })));

/**
 * Every block of the cove: a Map of "x,y,z" to the block's id. Air is left out: a cove built over an older plan is
 * cleared first.
 */
export function coveCells() {
  const m = new Map();
  const put = (x, y, z, id) => m.set(`${x},${y},${z}`, id);
  const { box, court, cage, gate, net } = COVE;
  for (let x = box.x0; x <= box.x1; x++) {
    for (let z = box.z0; z <= box.z1; z++) {
      const ax = Math.abs(x);
      if (z === box.z0 && ax <= 3) {
        // the tunnel's last columns are the clubhouse's (its doorway, up to its roof at y 5): the cove's wall goes on over it
        for (let y = 6; y <= COVE.wallTop; y++) put(x, y, z, y === COVE.wallTop ? DARK : WOOD);
        continue;
      }
      // the cliffs either side: a face, and a cap over what is behind it
      if (ax >= COVE.cliff) {
        const top = cliffTop(x, z);
        if (ax === COVE.cliff) for (let y = box.y0; y <= top; y++) put(x, y, z, y < 0 ? STONE : BANDS[Math.min(BANDS.length - 1, y)]);
        else for (let y = top - 1; y <= top; y++) put(x, y, z, BANDS[Math.min(BANDS.length - 1, y)]);
        continue;
      }
      // the clubhouse's side: a wall of its wood
      if (z === box.z0) {
        for (let y = box.y0; y <= COVE.wallTop; y++) put(x, y, z, y <= 0 || y === COVE.wallTop ? DARK : y === 4 && x % 3 === 0 ? SUN : WOOD);
        continue;
      }
      // the far side: the sky going down, and the sun in it
      if (z === box.z1) {
        for (let y = box.y0; y <= COVE.sunTop; y++) {
          let id = y < 0 ? STONE : skyAt(x, y);
          const r = Math.hypot(x, y);
          if (y >= 0 && r <= SUN_R) id = SUN;
          else if (y >= 0 && r <= SUN_R + 1.2) id = SKY[0];
          put(x, y, z, id);
        }
        continue;
      }
      // the ground: a boardwalk by the door, the sea behind the far end, sand between, all on a bed of sandstone
      const wet = z >= shore(x);
      put(x, -2, z, wet && ax <= 1 ? GLOW : STONE); // the sun's road on the water
      let floor = SAND;
      if (wet) floor = WATER;
      else if (z <= box.z0 + 2) floor = ax === 0 ? PAINT : WOOD;
      else if (x === 0 && z < cage.z0) floor = PAINT; // the tunnel's yellow line runs on to the gate
      const inCourt = x >= court.x0 && x <= court.x1 && z >= court.z0 && z <= court.z1;
      if (inCourt && (x === court.x0 || x === court.x1 || z === court.z0 || z === court.z1)) floor = LINE;
      for (const mark of Object.values(COVE.marks)) if (x === mark.x && z === mark.z) floor = PAINT;
      put(x, -1, z, floor);
      // the fence round the sand and the unseen wall over it
      const onCage = (x === cage.x0 || x === cage.x1 || z === cage.z0 || z === cage.z1) && x >= cage.x0 && x <= cage.x1 && z >= cage.z0 && z <= cage.z1;
      const inside = x > cage.x0 && x < cage.x1 && z > cage.z0 && z < cage.z1;
      if (onCage) {
        const inGate = z === gate.z && x >= gate.x0 && x <= gate.x1;
        if (!inGate) put(x, 0, z, FENCE);
        for (let y = inGate ? gate.high : 1; y < cage.top; y++) put(x, y, z, BARRIER);
      }
      if (inside || onCage) put(x, cage.top, z, BARRIER);
      // lamps nobody sees, low over the sand
      if (inside && ax % 4 === 2 && (z - net.z) % 3 === 0) put(x, 5, z, LAMP);
      // the net, its posts, and the unseen wall from each post to the fence: nobody and no ball goes round it
      if (z === net.z && inside) {
        if (x >= net.x0 && x <= net.x1) for (let y = 0; y < net.high; y++) put(x, y, z, BARS);
        else if (ax === net.post) for (let y = 0; y <= net.high; y++) put(x, y, z, DARK);
        else for (let y = 0; y < cage.top; y++) put(x, y, z, BARRIER);
        if (ax === net.post) for (let y = net.high + 1; y < cage.top; y++) put(x, y, z, BARRIER);
      }
    }
  }
  // the palms: a trunk that leans at its top, and fronds within reach of it
  for (const p of PALMS) {
    for (let y = 0; y <= 3; y++) put(p.x, y, p.z, TRUNK);
    const tx = p.x + p.lean[0];
    const tz = p.z + p.lean[1];
    for (let y = 4; y <= 5; y++) put(tx, y, tz, TRUNK);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      for (let r = 1; r <= 3; r++) put(tx + dx * r, r === 3 ? 5 : 6, tz + dz * r, FROND);
    }
    for (const [dx, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) put(tx + dx, 6, tz + dz, FROND);
    put(tx, 6, tz, FROND);
  }
  // the umbrellas and their towels
  for (const s of SHADES) {
    for (let y = 0; y <= 2; y++) put(s.x, y, s.z, FENCE);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) put(s.x + dx, 3, s.z + dz, (dx + dz) % 2 === 0 ? `minecraft:${s.cloth}_wool` : "minecraft:white_wool");
    put(s.x + 1, 0, s.z, `minecraft:${s.cloth}_carpet`);
    put(s.x + 1, 0, s.z + 1, `minecraft:${s.cloth}_carpet`);
    put(s.x - 1, 0, s.z, "minecraft:white_carpet");
    put(s.x - 1, 0, s.z + 1, "minecraft:white_carpet");
  }
  // lanterns on posts
  for (const t of TORCHES) {
    put(t.x, 0, t.z, FENCE);
    put(t.x, 1, t.z, FENCE);
    put(t.x, 2, t.z, LANTERN);
  }
  // the scoreboards in the cliffs' faces, dark until a game lights them
  for (const b of Object.values(COVE_BOARDS)) {
    for (let c = 0; c < BOARD.width; c++) for (let row = 0; row < BOARD.height; row++) put(b.x, BOARD.top - row, b.z0 + c * b.step, BOARD_OFF);
  }
  put(COVE.table.x, COVE.table.y, COVE.table.z, "minecraft:lectern");
  return m;
}

// What is set after the rest: sand on its bed, water in its basin, leaves by their trunks, then whatever joins or
// stands on its neighbours, and the lanterns on their posts last.
const lateOf = (id) => (id === LANTERN ? 5 : /carpet|lectern/.test(id) ? 4 : /fence|bars/.test(id) ? 3 : id === WATER || id === FROND ? 2 : id === SAND ? 1 : 0);

/** The cove's plan in lists of at most `batch` blocks of one kind, in the order they must be set. */
export function coveBatches(batch = 2048) {
  const by = new Map();
  for (const [k, id] of coveCells()) {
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

/** The boxes that empty the cove before it is built over an older plan, from the top down (each under 32768 blocks). */
export function coveClears() {
  const b = COVE.box;
  const out = [];
  for (let y = b.y1; y >= b.y0; y -= 8) out.push({ from: { x: b.x0, y: Math.max(b.y0, y - 7), z: b.z0 + 1 }, to: { x: b.x1, y, z: b.z1 } });
  return out;
}

/** The board's picture: the player's points on the left, the other side's on the right, and a lamp by whoever serves. */
export function coveRows(home, away, serving) {
  const rows = boardRows(home, away).map((r) => r.split(""));
  if (serving) {
    const col = serving === "home" ? 10 : 20;
    for (const r of [1, 2, 3]) rows[r][col] = "c";
    rows[2][col + (serving === "home" ? 1 : -1)] = "c";
  }
  return rows.map((r) => r.join(""));
}

/** The lamps to change to turn one picture into another, on both boards: lists of blocks by id. */
export function coveBoardChanges(before, after) {
  const by = new Map();
  for (let r = 0; r < BOARD.height; r++) {
    for (let c = 0; c < BOARD.width; c++) {
      const ch = after[r][c];
      if (before && before[r][c] === ch) continue;
      const id = BOARD_LIT[ch] ?? BOARD_OFF;
      if (!by.has(id)) by.set(id, []);
      for (const b of Object.values(COVE_BOARDS)) by.get(id).push({ x: b.x, y: BOARD.top - r, z: b.z0 + c * b.step });
    }
  }
  return [...by].map(([id, cells]) => ({ id, cells }));
}

// ---------------------------------------------------------------------------------------------------------------
// The court. The net stands in the plane z = NET.z; "home" is the player's side (nearer the door), "away" the other.

/** The net as the ball meets it: its plane, how high its top is, and from where to where it hangs (points). */
export const NET = { z: COVE.net.z + 0.5, top: COVE.net.high, x0: COVE.net.x0, x1: COVE.net.x1 + 1 };
/** The lines: from where to where across (points), and how deep a side is from the net to the outside of its end line. */
export const LINES = { x0: COVE.court.x0, x1: COVE.court.x1 + 1, deep: COVE.court.z1 + 1 - NET.z };
export const MIDX = (LINES.x0 + LINES.x1) / 2;
const SIGN = { home: -1, away: 1 }; // which way from the net a side's own sand lies

export const other = (side) => (side === "home" ? "away" : "home");
/** Whose side of the net a point is on. */
export const sideAt = (z) => (z < NET.z ? "home" : "away");
/** How far a point is from the net, into `side`'s own sand (less than nothing: across the net). */
export const depthOf = (side, z) => (z - NET.z) * SIGN[side];
/** The point `u` across from the middle and `w` back from the net on a side. */
export const spot = (side, u, w) => ({ x: MIDX + u, z: NET.z + SIGN[side] * w });

/** The volleyball as a ball (ballRules.js): light, and dead on the sand and in the net. */
export const VBALL = { ...BALL, ...BALLS.volleyball };

/** Whether a ball that comes down at a point is in a side's court (the lines are in). */
export function inCourt(p, side, r = VBALL.radius) {
  const w = depthOf(side, p.z);
  return p.x >= LINES.x0 - r && p.x <= LINES.x1 + r && w >= 0 && w <= LINES.deep + r;
}

/** Who wins the point when the ball comes down at a point, `last` being the side that touched it last. */
export function pointFor(p, last) {
  if (inCourt(p, "home")) return "away";
  if (inCourt(p, "away")) return "home";
  return other(last);
}

/** The numbers of the game. Speeds are blocks a tick, times ticks, heights blocks over the sand. */
export const VB = {
  need: 7, // points to win, two ahead
  cap: 10, // ... or the first to this many
  reach: 1.25, // how near a player's middle the ball must pass to be played
  reachAi: 1.1, // ... an athlete's
  low: 0.1, // from this far over a body's feet
  high: 2.5, // ... to this far, standing
  highAir: 2.7, // ... or this far, off the sand
  air: 0.35, // feet this far off the sand make a touch an attack
  setW: 2.2, // a first touch goes to this far from the net
  setHigh: 2.2, // ... coming down to this height: a standing reach
  bumpTop: 5.6, // the top of a first touch's arc
  hitW: 1.5, // a set comes down this far from the net
  hitHigh: 3.7, // ... to this height: a jumper's reach
  setTop: 6.3, // the top of a set's arc
  lob: 0.36, // the fastest a third touch from the sand crosses
  spike: 0.62, // the fastest a player's attack goes
  serve: 0.5, // ... a serve from the sand
  jumpServe: 0.7, // ... and one hit in the air
  clear: 0.3, // how far over the net's top a ball is sent
  deep: 8, // a level look sends the ball this far past the net
  short: 2.2, // ... and a look well down, this far
  pitchShort: 40, // degrees down that count as well down
  wide: 1.2, // the most a look to one side moves the ball, for each block it goes forward
  grace: 0.6, // an aim this little outside the lines is brought just inside them
  aimErr: 0.25, // the scatter of a player's attack
  bumpErr: 0.25, // the scatter of a player's pass, met in the middle
  bumpOff: 1.3, // ... and more, met at the edge of their reach
  bumpFast: 1.6, // ... and more for each 1 of speed over 0.55 the ball came at
  markW: 11, // a serve is made this far behind the net
  toss: 0.45, // the speed a serve's toss goes up at
  tossNear: 1.0, // walking this near the ball at its mark tosses it
  jumpLead: 6, // an athlete jumps this many ticks before the ball is at a jumper's reach
  tell: 10, // an athlete about to hit looks at the spot it has chosen from this many ticks before
  fresh: 8, // a ball a partner has just touched cannot be touched for this long: it has to get clear of them first
  jump: 0.42, // the speed a jump starts with
  dead: 50, // between a point and the next serve
  baseW: 5.6, // where a side waits for the ball: this far back
  baseU: 2.7, // ... and this far either side of the middle
  frontW: 2.6, // with the other side about to hit, one waits this far from the net
  backW: 6.8, // ... and the other this far
  frontBack: 4.4, // the player's partner takes the front when the player is farther back than this
  dive: 1.6, // a side's first touch is reached for this far: a dive
  keepU: 9, // nobody goes farther to the side than this
  keepW: 11.4, // ... or farther back
};

/**
 * A ball's way from where it is: its place after each move, nothing in its way but the sand and the net.
 *   pts[i]   where it is after i moves (pts[0] is now), with the move that took it there as vy
 *   ticks    the moves until it is down, land where on the sand, side whose sand
 *   net      true when it meets the net (or the unseen wall beside it): it drops at the net's foot
 *   cross    the move it crosses the net on, when it does
 */
export function flightOf(c, v, k = VBALL, max = 200) {
  const pts = [{ x: c.x, y: c.y, z: c.z, vy: v.y }];
  let p = { x: c.x, y: c.y, z: c.z };
  let vy = v.y;
  let cross;
  for (let n = 1; n <= max; n++) {
    const q = { x: p.x + v.x, y: p.y + vy, z: p.z + v.z };
    if ((p.z - NET.z) * (q.z - NET.z) < 0) {
      const f = (NET.z - p.z) / (q.z - p.z);
      const x = p.x + v.x * f;
      const y = p.y + vy * f;
      const hung = x > NET.x0 - k.radius && x < NET.x1 + k.radius;
      if (!hung || y - k.radius < NET.top) {
        const land = { x, z: NET.z + Math.sign(p.z - NET.z) * 0.5 };
        pts.push({ x, y, z: land.z, vy });
        return { pts, ticks: n + Math.ceil(Math.sqrt((2 * Math.max(0, y)) / k.g)), land, side: sideAt(land.z), net: true, cross: undefined };
      }
      cross = n;
    }
    if (q.y - k.radius <= 0) {
      const f = vy < 0 ? Math.min(1, Math.max(0, (p.y - k.radius) / -vy)) : 0;
      const land = { x: p.x + v.x * f, z: p.z + v.z * f };
      pts.push({ x: land.x, y: k.radius, z: land.z, vy });
      return { pts, ticks: n, land, side: sideAt(land.z), net: false, cross };
    }
    pts.push({ ...q, vy });
    p = q;
    vy -= k.g;
  }
  return { pts, ticks: max, land: { x: p.x, z: p.z }, side: sideAt(p.z), net: false, cross };
}

/** Where a ball on its way comes down to a height: the first move after which it is falling and no higher. */
export function dropAt(f, h) {
  for (let n = 1; n < f.pts.length; n++) {
    const p = f.pts[n];
    if (p.vy < 0 && p.y <= h) return { n, x: p.x, y: p.y, z: p.z };
  }
  const p = f.pts[f.pts.length - 1];
  return { n: f.pts.length - 1, x: p.x, y: p.y, z: p.z };
}

/**
 * The hardest ball from `from` to `to` across the net that goes no faster than `vmax` (over the sand, if it has to
 * be lifted) and clears the net's top: its first move and its time in the air. Met high and near the net that is a
 * ball hit down; met low or far back it has to be lifted.
 */
export function overNet(from, to, vmax, k = VBALL, clear = VB.clear) {
  const d = Math.hypot(to.x - from.x, to.z - from.z);
  const f = (NET.z - from.z) / (to.z - from.z || 1e-9);
  let n = Math.max(3, Math.ceil(d / vmax));
  for (; n < 150; n++) {
    const v = lobIn(from, to, n, k);
    if (v.y <= 0 && Math.hypot(v.x, v.y, v.z) > vmax) continue; // hit down, it is the ball's whole speed that is held
    if (!(f > 0 && f < 1)) return { v, ticks: n };
    const y = (m) => from.y + v.y * m - (k.g * m * (m - 1)) / 2;
    const t = f * n;
    if (Math.min(y(Math.floor(t)), y(Math.ceil(t))) >= NET.top + k.radius + clear) return { v, ticks: n };
  }
  return { v: lobIn(from, to, n, k), ticks: n };
}

/** A point moved a random way by `err` at most. */
export function scatter(p, err, rand = Math.random) {
  if (!(err > 0)) return { ...p };
  const r = err * Math.sqrt(rand());
  const a = rand() * Math.PI * 2;
  return { ...p, x: p.x + r * Math.cos(a), z: p.z + r * Math.sin(a) };
}

/**
 * Where a look sends the ball on the other side's sand. `dir` is the look (a unit vector, as the game gives it),
 * `from` where the ball is met. Looking level sends it deep and looking down drops it short; looking to one side
 * sends it that way. A look that does not face the net at all sends it straight across.
 */
export function aimOf(side, from, dir, k = VB) {
  const fwd = -SIGN[side]; // the way across the net, along z
  const flat = Math.hypot(dir.x, dir.z) || 1;
  const down = (Math.asin(Math.max(-1, Math.min(1, -dir.y))) * 180) / Math.PI;
  const t = Math.max(0, Math.min(1, down / k.pitchShort));
  const w = k.deep + (k.short - k.deep) * t;
  const z = NET.z + fwd * w;
  const ahead = (dir.z / flat) * fwd;
  let slope = ahead > 0.15 ? dir.x / flat / ahead : 0;
  slope = Math.max(-k.wide, Math.min(k.wide, slope));
  let x = from.x + slope * Math.abs(z - from.z);
  if (x < LINES.x0 && x > LINES.x0 - k.grace) x = LINES.x0 + 0.3;
  if (x > LINES.x1 && x < LINES.x1 + k.grace) x = LINES.x1 - 0.3;
  return { x, z };
}

/** What a touch is: `n` touches the side has had already, `air` whether the body is off the sand. */
export function touchKind(n, air, serve = false) {
  if (serve) return air ? "jumpserve" : "serve";
  if (air) return "attack";
  return ["bump", "set", "lob"][Math.min(2, n)];
}

/** How far a player's pass or set may stray: met `off` from their middle, the ball having come at `speed`. */
export function passErr(off, speed, k = VB) {
  const o = Math.max(0, Math.min(1.3, off / k.reach));
  return k.bumpErr + k.bumpOff * o * o + k.bumpFast * Math.max(0, speed - 0.55);
}

/**
 * The ball's first move after a touch.
 *   kind     "bump" | "set" | "lob" | "attack" | "serve" | "jumpserve" | "shank"
 *   side     whose touch
 *   from     the ball's middle
 *   o.to     for a ball sent over: where on the other side's sand; o.vmax the fastest it may go
 *   o.u      for a set: how far across the one who will hit it stands
 *   o.err    how far it may stray; o.came the move the ball came with (a shank)
 * Returns { v, to, ticks }.
 */
export function hitOf(kind, side, from, o = {}, rand = Math.random, k = VB) {
  if (kind === "shank") {
    const c = o.came ?? { x: 0, z: 0 };
    return { v: { x: c.x * 0.25 + (rand() - 0.5) * 0.3, y: 0.4, z: c.z * 0.25 + (rand() - 0.5) * 0.3 }, to: undefined, ticks: 0 };
  }
  if (kind === "bump") {
    const to = { ...scatter(spot(side, 0, k.setW), o.err, rand), y: k.setHigh };
    to.z = NET.z + SIGN[side] * Math.max(0.9, depthOf(side, to.z)); // never into the net
    const a = arcTo(from, to, Math.max(0.6, k.bumpTop - Math.max(from.y, to.y)), VBALL);
    return { v: a.v, to, ticks: a.ticks };
  }
  if (kind === "set") {
    const u = Math.max(-4, Math.min(4, o.u ?? 0));
    const to = { ...scatter(spot(side, u, k.hitW), o.err, rand), y: k.hitHigh };
    to.z = NET.z + SIGN[side] * Math.max(0.8, depthOf(side, to.z));
    const a = arcTo(from, to, Math.max(0.6, k.setTop - Math.max(from.y, to.y)), VBALL);
    return { v: a.v, to, ticks: a.ticks };
  }
  const vmax = o.vmax ?? (kind === "lob" ? k.lob : kind === "serve" ? k.serve : kind === "jumpserve" ? k.jumpServe : k.spike);
  const to = { ...scatter(o.to ?? spot(other(side), 0, 5), o.err, rand), y: VBALL.radius };
  const a = overNet(from, to, vmax);
  return { v: a.v, to, ticks: a.ticks };
}

/**
 * Whether a ball that moved from `prev` to `cur` this tick passed within a body's reach: `body` is { x, z, up }
 * (its feet's height over the sand), `reach` how far to the side, `high` how far over its feet. Returns how far
 * from the body's middle it passed, or undefined.
 */
export function reaches(body, prev, cur, reach, high, k = VB) {
  let best;
  for (let i = 0; i <= 4; i++) {
    const f = i / 4;
    const y = prev.y + (cur.y - prev.y) * f - body.up;
    if (y < k.low || y > high) continue;
    const d = Math.hypot(prev.x + (cur.x - prev.x) * f - body.x, prev.z + (cur.z - prev.z) * f - body.z);
    if (d <= reach && (best === undefined || d < best)) best = d;
  }
  return best;
}

/**
 * Who plays the ball this tick, if anybody.
 *   s.phase    "toss" (a serve's toss is in the air: only the server may meet it, and only as it comes down) | "live"
 *   s.now      the tick
 *   s.ball     { prev, c, v, side, touches, last, hitAt, hitBy }: last the id of whoever touched it last on the side it
 *              is on, hitAt the tick of the last touch and hitBy the side that made it
 *   s.bodies   [{ id, side, x, z, up, ground, human }]
 *   s.server   the id of the server, for a toss
 * Returns { id, kind, off } or undefined.
 */
export function contactOf(s, k = VB) {
  const b = s.ball;
  if (s.phase !== "live" && s.phase !== "toss") return undefined;
  if (s.phase === "toss" && !(b.v.y < 0)) return undefined;
  let got;
  for (const m of s.bodies) {
    if (s.phase === "toss" ? m.id !== s.server : m.side !== b.side || m.id === b.last || b.touches >= 3) continue;
    if (s.phase === "live" && b.hitBy === m.side && s.now - b.hitAt < k.fresh) continue;
    const air = !m.ground && m.up >= k.air;
    const first = s.phase === "live" && b.touches === 0;
    const off = reaches(m, b.prev, b.c, first ? k.dive : m.human ? k.reach : k.reachAi, air ? k.highAir : k.high, k);
    if (off === undefined) continue;
    if (!got || off < got.off) got = { id: m.id, kind: touchKind(b.touches, air, s.phase === "toss"), off, air };
  }
  return got;
}

/** What a rally knows of the ball after a touch by body `m`: a serve leaves its own side nothing more to do. */
export function afterTouch(b, m, now, serve = false) {
  return { touches: serve ? 3 : b.touches + 1, last: m.id, lastSide: m.side, hitBy: m.side, hitAt: now };
}

/** Whether the game is won: "home" | "away" | undefined. */
export function wonBy(home, away, k = VB) {
  if ((home >= k.need && home - away >= 2) || home >= k.cap) return "home";
  if ((away >= k.need && away - home >= 2) || away >= k.cap) return "away";
  return undefined;
}

// ---------------------------------------------------------------------------------------------------------------
// The athletes: the two across the net, and the player's partner.

/**
 * The sides, easiest first. speed and accel: how they run (a player sprints at 0.28). react: ticks before they read a
 * ball that has just been hit. pass, set: how far their first and second touches stray. dig: a ball coming faster
 * than this may be shanked. spike: the fastest they hit. spray: how far their attacks stray. margin: how far inside
 * the lines they aim. wander: how little they look for open sand (0: always the emptiest spot). lob: how often the
 * third touch is played from the sand. serve: the speed of theirs.
 */
export const SQUADS = [
  { id: "rookie", name: "Rookies", squad: "the Rookies", speed: 0.17, accel: 0.03, react: 12, pass: 1.5, set: 1.2, dig: 0.42, spike: 0.42, spray: 2.2, margin: 1.8, wander: 7, lob: 0.6, serve: 0.42, trophy: "minecraft:waxed_copper", medal: "bronze" },
  { id: "pro", name: "Pros", squad: "the Pros", speed: 0.21, accel: 0.045, react: 8, pass: 0.9, set: 0.7, dig: 0.58, spike: 0.5, spray: 1.6, margin: 1.4, wander: 3.5, lob: 0.25, serve: 0.48, trophy: "minecraft:iron_block", medal: "silver" },
  { id: "allstar", name: "All-Stars", squad: "the All-Stars", speed: 0.245, accel: 0.06, react: 4, pass: 0.5, set: 0.4, dig: 0.76, spike: 0.58, spray: 1.2, margin: 1.0, wander: 2.5, lob: 0.06, serve: 0.56, trophy: "minecraft:gold_block", medal: "gold" },
];
/** The player's partner: steady, and no star. */
export const MATE = { id: "mate", speed: 0.21, accel: 0.045, react: 7, pass: 0.7, set: 0.5, dig: 0.62, spike: 0.5, spray: 1.4, margin: 1.5, wander: 3, lob: 0.15, serve: 0.48 };

export const squadById = (id) => SQUADS.find((t) => t.id === id);

/** The sides a player may take on: each one beaten opens the next. `won` is the list of beaten ids. */
export function openSquads(won = []) {
  const out = [];
  for (const t of SQUADS) {
    out.push(t);
    if (!won.includes(t.id)) break;
  }
  return out;
}

/** The best side beaten: its trophy stands on the plinth in the clubhouse. */
export function bestSquad(won = []) {
  let best;
  for (const t of SQUADS) if (won.includes(t.id)) best = t;
  return best;
}

/** The poses an athlete holds here (the entity's zoocraft:pose). */
export const VPOSE = { stand: 0, run: 1, reach: 5, cheer: 7, ready: 11 }; // 11: down low, both arms out in front

/** The chance an athlete's first touch on a ball that came at `speed` is a shank. */
export function shankChance(speed, tier) {
  return Math.max(0, Math.min(0.9, (speed - tier.dig) / 0.5));
}

/**
 * Where an athlete sends the ball on the other side's sand: the spot farthest from both of those who stand there,
 * as well as it looks for one. `foes` are their places.
 */
export function aimSpot(side, foes, tier, rand = Math.random) {
  const to = other(side);
  const half = (LINES.x1 - LINES.x0) / 2 - tier.margin;
  let best;
  let bestScore = -Infinity;
  for (let i = 0; i < 5; i++) {
    for (const w of [2.2, 4.4, 6.6, LINES.deep - tier.margin]) {
      const p = spot(to, -half + (half * 2 * i) / 4, w);
      const open = Math.min(...foes.map((f) => Math.hypot(f.x - p.x, f.z - p.z)), 9);
      const score = open + (rand() - 0.5) * tier.wander;
      if (score > bestScore) {
        bestScore = score;
        best = p;
      }
    }
  }
  return best;
}

/** Where whoever passed the ball waits to hit the set that comes back: to one side, a run-up from the net. */
export function approach(side, x, k = VB) {
  const u = x - MIDX;
  return spot(side, Math.max(2.2, Math.min(3.6, Math.abs(u))) * (u < 0 ? -1 : 1), k.hitW + 1.8);
}

/** A point kept on a side's own sand, off the net. */
export function keepOn(side, p, k = VB) {
  const w = Math.max(0.7, Math.min(k.keepW, depthOf(side, p.z)));
  return { x: Math.max(MIDX - k.keepU, Math.min(MIDX + k.keepU, p.x)), z: NET.z + SIGN[side] * w };
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/**
 * What every athlete wants this tick.
 *   s.now      the tick
 *   s.phase    "serve" (the ball lies at the server's mark) | "toss" | "live" | "dead"
 *   s.server   the id of whoever serves
 *   s.ball     { c, v, side, touches, last, hitAt }: hitAt the tick it was last touched
 *   s.flight   flightOf the ball as it goes now (toss and live)
 *   s.bodies   [{ id, side, x, z, up, ground, human, tier }]: tier the athlete's numbers (none for the player)
 *   s.mem      what they remember between ticks (returned, changed, as mem)
 * Returns { orders: { id: { go, speed, face, look, jump, pose } }, taker: { home, away }, mem }: face a point to turn
 * to (when standing; with look, running too), taker the id of whoever is to play the ball on each side (the player's
 * too: their partner leaves that ball to them). mem.aim is the spot a hitter about to go up has chosen.
 */
export function volleyPlan(s, rand = Math.random, k = VB) {
  const mem = { base: {}, held: {}, lobs: {}, ...s.mem };
  mem.base = { ...mem.base };
  mem.held = { ...mem.held };
  mem.lobs = { ...mem.lobs };
  const orders = {};
  const taker = { home: undefined, away: undefined };
  const b = s.ball;
  const f = s.flight;
  for (const side of ["home", "away"]) {
    const mine = s.bodies.filter((m) => m.side === side);
    const human = mine.find((m) => m.human);
    // where each waits: a half of the sand apiece; the player's partner takes the half the player is not in
    const base = (m) => {
      let u = mine.indexOf(m) === 0 ? -k.baseU : k.baseU;
      if (human) {
        const hu = human.x - MIDX;
        if (Math.abs(hu) > 0.8 || mem.base[m.id] === undefined) mem.base[m.id] = hu > 0 ? -1 : 1;
        u = mem.base[m.id] * k.baseU;
      }
      return spot(side, u, k.baseW);
    };
    const coming = f && (s.phase === "live" || s.phase === "toss") && f.side === side;
    let n = 0;
    let can = [];
    if (s.phase === "live" && coming) {
      n = b.side === side ? b.touches : 0;
      can = n >= 3 ? [] : mine.filter((m) => !(b.side === side && m.id === b.last));
    }
    // who plays it: the only one who may, or whoever is nearer to where it comes down
    let who;
    if (can.length === 1) who = can[0];
    else if (can.length > 1) {
      const at = dropAt(f, k.setHigh);
      const key = `${side}:${b.hitAt}`;
      if (mem.held.key === key) who = can.find((m) => m.id === mem.held.id);
      if (!who) {
        const [m0, m1] = can;
        const d0 = dist(m0, at) + (m0.human ? -0.5 : 0);
        const d1 = dist(m1, at) + (m1.human ? -0.5 : 0);
        who = d0 <= d1 ? m0 : m1;
        // a ball the player cannot get to in time is their partner's, if the partner can
        if (who.human) {
          const mate = who === m0 ? m1 : m0;
          if (dist(who, at) - k.reach > at.n * 0.3 && dist(mate, at) - k.reachAi <= at.n * mate.tier.speed) who = mate;
        }
        mem.held = { key, id: who.id };
      }
    }
    taker[side] = who?.id;
    for (const m of mine) {
      if (m.human) continue;
      const t = m.tier;
      const o = { go: base(m), speed: t.speed * 0.85, face: b.c, jump: false, pose: VPOSE.stand };
      orders[m.id] = o;
      if (s.phase === "serve" || s.phase === "toss") {
        if (m.id === s.server) {
          o.go = { x: b.c.x, z: b.c.z + SIGN[side] * 0.25 };
          o.speed = t.speed * 0.8;
          o.face = spot(other(side), 0, 5);
          o.look = true;
        } else if (side !== sideOfBody(s, s.server)) o.pose = VPOSE.ready;
        continue;
      }
      if (s.phase !== "live") continue;
      // a ball just hit is not read at once: until it is, they go on as they were
      const lag = b.hitBy === side ? Math.ceil(t.react / 2) : t.react;
      if (s.now - b.hitAt < lag && mem[`o${m.id}`]) {
        orders[m.id] = { ...mem[`o${m.id}`], jump: false };
        continue;
      }
      if (!coming) {
        if (b.side !== side && b.touches >= 1) {
          // the other side is about to hit: one up by the net in front of the ball, one back behind them
          const mate = mine.find((x) => x !== m);
          const front = mate?.human ? depthOf(side, mate.z) > k.frontBack : mine.indexOf(m) === 0;
          const bu = b.c.x - MIDX;
          o.go = front ? spot(side, Math.max(-4, Math.min(4, bu * 0.7)), k.frontW) : spot(side, Math.max(-2.5, Math.min(2.5, -bu * 0.35)), k.backW);
          o.speed = t.speed;
          o.pose = VPOSE.ready;
        }
      } else if (who === m) {
        o.speed = t.speed;
        if (n >= 2) {
          // the third touch: up to meet it by the net, or from the sand
          const key = `${m.id}:${b.hitAt}`;
          if (mem.lobs.key !== key) mem.lobs = { key, lob: rand() < t.lob };
          const high = dropAt(f, k.hitHigh);
          const far = dist(m, high);
          const late = far - 0.5 > high.n * t.speed;
          if (!mem.lobs.lob && !late) {
            o.go = { x: high.x, z: high.z };
            o.jump = m.ground && high.n <= k.jumpLead && far <= 0.9;
            o.pose = VPOSE.reach;
            // about to go up, it has chosen its spot, and it looks there: that is what the other side reads
            if (o.jump || !m.ground || high.n <= k.tell) {
              if (mem.aim?.key !== key) mem.aim = { key, id: m.id, side, at: b.hitAt, to: scatter(aimSpot(side, s.bodies.filter((x) => x.side !== side), t, rand), t.spray, rand) };
              o.face = mem.aim.to;
              o.look = true;
            }
          } else {
            const low = dropAt(f, k.setHigh);
            o.go = { x: low.x, z: low.z };
            o.pose = VPOSE.ready;
          }
        } else {
          const low = dropAt(f, k.setHigh);
          o.go = { x: low.x, z: low.z };
          o.pose = n === 0 ? VPOSE.ready : VPOSE.reach;
        }
        o.go = keepOn(side, o.go);
      } else if (n === 0) {
        o.go = spot(side, 0, k.setW); // the partner's pass will come here
        o.speed = t.speed;
      } else if (n === 1) {
        // passed it: in to hit the set that comes back
        o.go = approach(side, m.x);
        o.speed = t.speed;
      } else o.go = spot(side, 0, 6);
      if (!m.ground) o.pose = VPOSE.reach;
      mem[`o${m.id}`] = { go: o.go, speed: o.speed, face: o.face, look: o.look, pose: o.pose };
    }
  }
  return { orders, taker, mem };
}

function sideOfBody(s, id) {
  return s.bodies.find((m) => m.id === id)?.side;
}

/**
 * The ball an athlete plays when it touches it: `m` the athlete, `kind` the touch, `s` as volleyPlan's. Returns what
 * hitOf does, and the kind it turned out to be (a first touch on a ball too fast for it is a shank).
 */
export function athleteHit(s, m, kind, rand = Math.random, k = VB) {
  const b = s.ball;
  const t = m.tier;
  const speed = Math.hypot(b.v.x, b.v.y, b.v.z);
  const mates = s.bodies.filter((x) => x.side === m.side && x.id !== m.id);
  const foes = s.bodies.filter((x) => x.side !== m.side);
  if (kind === "bump") {
    if (rand() < shankChance(speed, t)) return { kind: "shank", ...hitOf("shank", m.side, b.c, { came: b.v }, rand) };
    return { kind, ...hitOf("bump", m.side, b.c, { err: t.pass + k.bumpFast * Math.max(0, speed - 0.55) * 0.5 }, rand) };
  }
  if (kind === "set") return { kind, ...hitOf("set", m.side, b.c, { u: (mates[0]?.x ?? MIDX) - MIDX, err: t.set }, rand) };
  const told = s.mem?.aim && s.mem.aim.id === m.id && s.mem.aim.at === b.hitAt ? s.mem.aim.to : undefined;
  if (kind === "attack" && told) return { kind, ...hitOf("attack", m.side, b.c, { to: told, err: 0, vmax: t.spike }, rand) };
  const to = aimSpot(m.side, foes, t, rand);
  if (kind === "lob") return { kind, ...hitOf("lob", m.side, b.c, { to, err: t.spray * 0.7 }, rand) };
  if (kind === "serve" || kind === "jumpserve") return { kind, ...hitOf(kind, m.side, b.c, { to: aimSpot(m.side, foes, { ...t, margin: Math.max(t.margin, 2) }, rand), err: t.spray * 0.8, vmax: t.serve }, rand) };
  return { kind, ...hitOf("attack", m.side, b.c, { to, err: t.spray, vmax: t.spike }, rand) };
}

/**
 * The ball the player plays when it touches them: `p` the player's body, `dir` their look, `off` how far from their
 * middle the ball passed. A pass and a set go where they should, as truly as the ball was met; a ball sent over goes
 * where the player looks.
 */
export function playerHit(s, p, kind, dir, off, rand = Math.random, k = VB) {
  const b = s.ball;
  const speed = Math.hypot(b.v.x, b.v.y, b.v.z);
  const mate = s.bodies.find((x) => x.side === p.side && x.id !== p.id);
  if (kind === "bump") return { kind, ...hitOf("bump", p.side, b.c, { err: passErr(off, speed) }, rand) };
  if (kind === "set") return { kind, ...hitOf("set", p.side, b.c, { u: (mate?.x ?? MIDX) - MIDX, err: passErr(off, speed) * 0.8 }, rand) };
  return { kind, ...hitOf(kind, p.side, b.c, { to: aimOf(p.side, b.c, dir), err: k.aimErr }, rand) };
}
