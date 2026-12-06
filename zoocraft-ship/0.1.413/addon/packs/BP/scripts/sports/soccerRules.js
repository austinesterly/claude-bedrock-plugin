// Soccer in the Sports dimension (0.1.413; pure): the Emerald at the end of the lime tunnel, a stadium with a striped
// pitch inside boards, and the rules of a game of four against four. Austin, 6 Dec: "plenty of tunnels that lead to
// games like ... soccer ..." and "I want these sports to be clean, smooth, and the spaces you play to be unique and
// cool". Everything is measured as the clubhouse is (sports/hubRules.js): from the middle of the hall's floor, y 0
// where feet stand.
//
// The ball is never held. Whoever reaches a free ball has it at their feet, and it runs ahead of them the way they
// face. On the ground a player dribbles; in the air (a jump) they kick, where they look. The others take the ball off
// a player only by a tackle that shows itself first: a crouch, then a rush down a line set at the crouch.
import { BALL, BALLS, lobIn } from "./ballRules.js";
import { BOARD, boardRows } from "./basketballRules.js";
import { GAMES, TUNNEL, along } from "./hubRules.js";
import { lungeOf } from "./flagRules.js";

/** The stadium's plan: raise it when the plan changes, and the stadium is built again. */
export const EMERALD_V = 1;

const STONE = "minecraft:stone_bricks";
const FLOOR = "minecraft:smooth_stone";
const BED = "minecraft:dirt";
const TURF = "minecraft:moss_block";
const MOWN = "minecraft:green_concrete_powder";
const LINE = "minecraft:white_concrete";
const LIME = "minecraft:lime_concrete";
const GREEN = "minecraft:green_concrete";
const GEM = "minecraft:emerald_block";
const BARS = "minecraft:iron_bars";
const NET_TOP = "minecraft:white_stained_glass";
const BARRIER = "minecraft:barrier";
const LAMP = "minecraft:light_block_15";
const GLOW = "minecraft:sea_lantern";
const BOARD_OFF = "minecraft:black_concrete";

/** The stadium's measures, in block columns unless said. */
export const EMERALD = {
  box: { x0: 27, x1: 78, z0: -78, z1: -27, y0: -2, y1: 17 }, // everything it is (its corner by the tunnel is cut off)
  cut: 62, // the wall across the cut corner is the columns this far along the tunnel's way and one less
  pitch: { x0: 39, x1: 73, z0: -63, z1: -41 }, // the turf; the lines are its outermost blocks, the boards stand just outside
  goal: { z0: -55, z1: -49, high: 3, deep: 2 }, // each goal's mouth: a gap in the boards at either end
  area: { deep: 5, z0: -58, z1: -46 }, // the box marked in front of each goal
  top: 10, // the unseen roof over the pitch
  wallTop: 11,
  tiers: 7, // rows of seats either side
  gate: { x0: 40, x1: 42, z: -40, high: 3 }, // the way in over the boards
  table: { x: 40, y: 0, z: -37 }, // the scorer's table: a lectern beside the way from the tunnel to the gate
  sign: { x: 41, y: 0, z: -37, turn: 8 },
};

const tunnel = GAMES.find((g) => g.id === "soccer");
const wrap = (n, m) => ((n % m) + m) % m;

/** The area of columns to load to build the stadium or play in it. */
export function emeraldArea() {
  return { from: { x: EMERALD.box.x0 - 1, z: EMERALD.box.z0 - 1 }, to: { x: EMERALD.box.x1 + 1, z: EMERALD.box.z1 + 1 } };
}

/** Whether a point is anywhere in the stadium. */
export function inEmerald(p) {
  const b = EMERALD.box;
  return p.x >= b.x0 && p.x <= b.x1 + 1 && p.z >= b.z0 && p.z <= b.z1 + 1 && p.x - p.z >= EMERALD.cut - 2 && (p.y === undefined || (p.y >= b.y0 - 2 && p.y <= b.y1 + 4));
}

/** The scoreboards: one over the far goal, one behind the near one. */
export const EMERALD_BOARDS = { east: { x: 78, z0: -67, step: 1 }, west: { x: 27, z0: -37, step: -1 } };
const BOARD_LIT = { h: "minecraft:shroomlight", a: "minecraft:sea_lantern", c: "minecraft:ochre_froglight", ".": BOARD_OFF };

/** The floodlights: a mast on the wall at each corner, and one over the way in. */
export const MASTS = [
  { x: 78, z: -78 },
  { x: 78, z: -27 },
  { x: 27, z: -78 },
  { x: 31, z: -31 },
];

// The seats' colours: broad slanting bands, the same either side.
const seat = (n, row) => [LIME, LIME, "minecraft:white_concrete", GREEN, GREEN, "minecraft:white_concrete"][wrap(n + row * 2, 6)];
// The boards round the pitch.
const boardAt = (n) => [LIME, LIME, LIME, "minecraft:white_concrete", GREEN, GREEN, GREEN, "minecraft:white_concrete"][wrap(n, 8)];

/**
 * Every block of the stadium: a Map of "x,y,z" to the block's id. Air is left out: a stadium built over an older plan
 * is cleared first.
 */
export function emeraldCells() {
  const m = new Map();
  const put = (x, y, z, id) => m.set(`${x},${y},${z}`, id);
  const { box, pitch, goal, area, gate, tiers } = EMERALD;
  const top = EMERALD.wallTop;
  const bx0 = pitch.x0 - 1; // the boards' columns
  const bx1 = pitch.x1 + 1;
  const bz0 = pitch.z0 - 1;
  const bz1 = pitch.z1 + 1;
  const midX = (pitch.x0 + pitch.x1) / 2;
  const midZ = (pitch.z0 + pitch.z1) / 2;
  for (let x = box.x0; x <= box.x1; x++) {
    for (let z = box.z0; z <= box.z1; z++) {
      const a = x - z; // how far along the tunnel's way
      if (a < EMERALD.cut - 1) continue; // the cut corner: outside
      const t = along(tunnel, x, z);
      if (a <= EMERALD.cut) {
        // the wall across the cut corner; the tunnel's end and its doorway (up to its roof) are the clubhouse's
        const own = t.inside || t.wall;
        for (let y = own ? TUNNEL.high + 1 : -1; y <= top; y++) put(x, y, z, y === top ? GEM : own && y === TUNNEL.high + 1 ? LIME : STONE);
        continue;
      }
      const edge = x === box.x0 || x === box.x1 || z === box.z0 || z === box.z1;
      if (edge) {
        // the outer wall: stone, a course of emerald on top
        for (let y = -1; y <= top; y++) put(x, y, z, y === top ? GEM : STONE);
        continue;
      }
      const inPitch = x >= pitch.x0 && x <= pitch.x1 && z >= pitch.z0 && z <= pitch.z1;
      const onBoards = (x === bx0 || x === bx1 || z === bz0 || z === bz1) && x >= bx0 && x <= bx1 && z >= bz0 && z <= bz1;
      const inMouth = z >= goal.z0 && z <= goal.z1;
      if (inPitch) {
        // the turf: mown in bands five wide, on a bed of earth; the lines are part of it
        const fx = x - pitch.x0;
        let id = Math.floor(fx / 5) % 2 === 0 ? TURF : MOWN;
        const onEdge = x === pitch.x0 || x === pitch.x1 || z === pitch.z0 || z === pitch.z1;
        const r = Math.hypot(x - midX, z - midZ);
        const deep = Math.min(x - pitch.x0, pitch.x1 - x);
        const onArea = z >= area.z0 && z <= area.z1 && deep <= area.deep && (deep === area.deep || z === area.z0 || z === area.z1);
        if (onEdge || x === midX || (r >= 3.5 && r < 4.5) || r < 0.5 || onArea) id = LINE;
        put(x, -2, z, BED);
        put(x, -1, z, id);
        if (wrap(fx, 6) === 2 && wrap(z - pitch.z0, 6) === 2) put(x, 6, z, LAMP);
        put(x, EMERALD.top, z, BARRIER);
        continue;
      }
      if (onBoards) {
        put(x, -1, z, FLOOR);
        put(x, EMERALD.top, z, BARRIER);
        const end = x === bx0 || x === bx1;
        if (end && inMouth) {
          // a goal's mouth: open to the bar, shut over it
          put(x, goal.high, z, LINE);
          for (let y = goal.high + 1; y < EMERALD.top; y++) put(x, y, z, BARRIER);
          continue;
        }
        if (end && (z === goal.z0 - 1 || z === goal.z1 + 1)) {
          // a post, and the bar's end on it
          for (let y = 0; y <= goal.high; y++) put(x, y, z, LINE);
          for (let y = goal.high + 1; y < EMERALD.top; y++) put(x, y, z, BARRIER);
          continue;
        }
        const inGate = z === gate.z && x >= gate.x0 && x <= gate.x1;
        const gatePost = z === gate.z && (x === gate.x0 - 1 || x === gate.x1 + 1);
        put(x, 0, z, boardAt(end ? z - bz0 : x - bx0));
        for (let y = 1; y < EMERALD.top; y++) {
          if (inGate && y <= gate.high) continue; // the way in: over the board
          put(x, y, z, gatePost && y <= gate.high ? LIME : BARRIER);
        }
        continue;
      }
      // a goal's net behind its mouth: bars at the back and the sides, glass over it
      const behindW = x < bx0 && x >= bx0 - goal.deep - 1;
      const behindE = x > bx1 && x <= bx1 + goal.deep + 1;
      if ((behindW || behindE) && z >= goal.z0 - 1 && z <= goal.z1 + 1) {
        const depth = behindW ? bx0 - x : x - bx1;
        const side = z === goal.z0 - 1 || z === goal.z1 + 1;
        put(x, -1, z, FLOOR);
        if (depth === goal.deep + 1 || side) {
          for (let y = 0; y < goal.high; y++) put(x, y, z, BARS);
          put(x, goal.high, z, NET_TOP);
        } else {
          put(x, -1, z, LIME);
          put(x, goal.high, z, NET_TOP);
        }
        continue;
      }
      // the stands along either side: a walk by the boards, rows of seats going up, a walk along the top
      const north = z < bz0 && x >= bx0 - 3;
      const south = z > bz1 && x >= gate.x1 + 2;
      if (north || south) {
        const row = north ? bz0 - z - 1 : z - bz1 - 1; // 0: the walk by the boards
        if (row <= 0) {
          put(x, -1, z, FLOOR);
        } else if (row <= tiers) {
          for (let y = -1; y < row - 1; y++) put(x, y, z, STONE);
          put(x, row - 1, z, seat(x, row));
        } else {
          // the walk along the top: a floor on the last row's level, hollow under it
          put(x, tiers - 1, z, FLOOR);
        }
        // a stand's end is shut: nothing is seen or walked under its top
        if (((south && x === gate.x1 + 2) || (north && x === bx0 - 3)) && row > tiers) for (let y = -1; y < tiers - 1; y++) put(x, y, z, STONE);
        continue;
      }
      // the terrace behind the near goal: rows going up to the wall
      if (x <= box.x0 + 5 && z < bz1 - 1) {
        const row = box.x0 + 6 - x; // 1 at the front
        for (let y = -1; y < row - 1; y++) put(x, y, z, STONE);
        put(x, row - 1, z, seat(z, row));
        continue;
      }
      // everywhere else: paving, with the tunnel's line of lime running on to the gate
      put(x, -1, z, FLOOR);
      if (wrap(x, 5) === 2 && wrap(z, 5) === 2) put(x, 5, z, LAMP);
    }
  }
  // the line of lime from the tunnel's mouth to the gate
  for (let i = 0; i <= 8; i++) {
    const x = 32 + i;
    const z = -32 - i;
    if (m.get(`${x},-1,${z}`) === FLOOR) put(x, -1, z, LIME);
    if (m.get(`${x + 1},-1,${z}`) === FLOOR) put(x + 1, -1, z, LIME);
  }
  // the scoreboards, dark until a game lights them
  for (const b of Object.values(EMERALD_BOARDS)) {
    for (let c = 0; c < BOARD.width; c++) for (let row = 0; row < BOARD.height; row++) put(b.x, BOARD.top - row, b.z0 + c * b.step, BOARD_OFF);
  }
  // the floodlights: a thin mast on the wall, a bank of lamps on it that reaches in towards the pitch
  for (const mast of MASTS) {
    for (let y = top + 1; y <= top + 4; y++) put(mast.x, y, mast.z, BARS);
    const sx = mast.x < midX ? 1 : -1;
    const sz = mast.z < midZ ? 1 : -1;
    for (let y = top + 5; y <= top + 6; y++) for (const [dx, dz] of [[0, 0], [sx, 0], [0, sz]]) put(mast.x + dx, y, mast.z + dz, GLOW);
  }
  put(EMERALD.table.x, EMERALD.table.y, EMERALD.table.z, "minecraft:lectern");
  return m;
}

// What is set after the rest: the mown bands (a powder) on their bed, then bars (they join their neighbours), then the
// lectern.
const lateOf = (id) => (id === "minecraft:lectern" ? 3 : id === BARS ? 2 : id === MOWN ? 1 : 0);

/** The stadium's plan in lists of at most `batch` blocks of one kind, in the order they must be set. */
export function emeraldBatches(batch = 2048) {
  const by = new Map();
  for (const [k, id] of emeraldCells()) {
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
 * The boxes that empty the stadium before it is built over an older plan (each under 32768 blocks; top first, so no
 * powder is left hanging): all of it but the corner the tunnel ends in.
 */
export function emeraldClears() {
  const b = EMERALD.box;
  const edge = 33; // the tunnel's columns are all west and south of this
  const parts = [
    { x0: edge + 1, x1: b.x1, z0: b.z0, z1: b.z1 },
    { x0: b.x0, x1: edge, z0: b.z0, z1: -edge - 1 },
  ];
  // and the few columns of the stadium's own inside that corner
  for (let x = b.x0; x <= edge; x++) {
    const z1 = Math.min(b.z1, x - (EMERALD.cut + 1));
    if (z1 >= -edge) parts.push({ x0: x, x1: x, z0: -edge, z1 });
  }
  const out = [];
  for (let y = b.y1; y >= b.y0; y -= 4) for (const p of parts) out.push({ from: { x: p.x0, y: Math.max(b.y0, y - 3), z: p.z0 }, to: { x: p.x1, y, z: p.z1 } });
  return out;
}

/** The board's picture: the player's goals on the left, the other side's on the right, the seconds left between. */
export function emeraldRows(home, away, ticks) {
  return boardRows(home, away, ticks);
}

/** The lamps to change to turn one picture into another, on both boards: lists of blocks by id. */
export function emeraldBoardChanges(before, after) {
  const by = new Map();
  for (let r = 0; r < BOARD.height; r++) {
    for (let c = 0; c < BOARD.width; c++) {
      const ch = after[r][c];
      if (before && before[r][c] === ch) continue;
      const id = BOARD_LIT[ch] ?? BOARD_OFF;
      if (!by.has(id)) by.set(id, []);
      for (const b of Object.values(EMERALD_BOARDS)) by.get(id).push({ x: b.x, y: BOARD.top - r, z: b.z0 + c * b.step });
    }
  }
  return [...by].map(([id, cells]) => ({ id, cells }));
}

// ---------------------------------------------------------------------------------------------------------------
// The pitch. "home" is the player's side: it keeps the near goal (by the way in) and attacks the far one.

/** The middle of the pitch (a point), and half its length and half its width from line to line (outsides). */
export const MID = { x: (EMERALD.pitch.x0 + EMERALD.pitch.x1 + 1) / 2, z: (EMERALD.pitch.z0 + EMERALD.pitch.z1 + 1) / 2 };
export const HALF = { long: (EMERALD.pitch.x1 + 1 - EMERALD.pitch.x0) / 2, wide: (EMERALD.pitch.z1 + 1 - EMERALD.pitch.z0) / 2 };
/** A goal's mouth: half its width, and its height. */
export const GOAL = { half: (EMERALD.goal.z1 + 1 - EMERALD.goal.z0) / 2, high: EMERALD.goal.high };
const DIR = { home: 1, away: -1 }; // the way a side attacks, along x

export const other = (side) => (side === "home" ? "away" : "home");
/** The point `f` blocks from the middle towards the goal a side attacks (less than nothing: towards its own) and `w` across. */
export const spot = (side, f, w) => ({ x: MID.x + DIR[side] * f, z: MID.z + w });
/** A point as a side sees it: how far towards the goal it attacks, how far across. */
export const fw = (side, p) => ({ f: (p.x - MID.x) * DIR[side], w: p.z - MID.z });
/** The middle of the goal a side attacks, and of the one it keeps. */
export const goalOf = (side) => spot(side, HALF.long, 0);
export const ownGoal = (side) => spot(side, -HALF.long, 0);

/** The soccer ball as a ball (ballRules.js): it runs on the turf, and comes off the boards. */
export const SBALL = { ...BALL, ...BALLS.soccer };

/** The numbers of the game. Speeds are blocks a tick, times ticks. */
export const SOC = {
  need: 3, // goals that win
  time: 20 * 60 * 4, // ... or the most when this is up
  extra: 20 * 60 * 2, // level then: this much longer, and the next goal wins
  reach: 1.0, // how near a player's middle a free ball must come to be theirs (and another's ball, to be taken)
  reachAi: 0.85, // ... an athlete's
  reachKeeper: 1.0, // ... a keeper's
  steal: 0.8, // a player takes another's ball by getting this near it ...
  front: 0.25, // ... from this far in front of its owner's middle at least: a body between is a shield
  high: 1.3, // ... and no higher over their feet than this
  highKeeper: 2.5,
  air: 0.2, // feet this far off the turf make a touch a kick
  lead: 0.8, // a ball at somebody's feet runs this far ahead of them
  spring: 0.45, // ... and is pulled there by this much of what it is short, each tick
  carryMax: 0.7, // ... no faster than this
  fresh: 8, // whoever kicked a ball cannot have it again for this long
  settle: 8, // a ball just won cannot be taken by a touch for this long
  tackle: 0.95, // a rush that passes this near the ball takes it
  kick: 0.85, // the speed of a player's kick, looking level
  soft: 0.4, // ... looking well down
  pitchSoft: 40, // degrees down that count as well down
  loftMax: 35, // a look higher than this lofts the ball no more
  cone: 10, // a kick within this many degrees of a partner goes to their feet
  passNear: 3, // ... one this far off at least
  passFar: 24, // ... and this far at most
  passEnd: 0.28, // the speed a pass arrives with
  slow: 0, // the slowness a player carries the ball with (the effect's strength: 0 is the first)
  dead: 70, // between a goal and the kick-off
  wait: 200, // a kick-off nobody takes is taken by a partner after this long
  apart: 5, // at a kick-off the other side keeps this far from the ball
  hold: 26, // a keeper keeps a ball it has saved this long before it sends it out
  stuck: 160, // an athlete that has had the ball this long does something with it
  box: 5.5, // a keeper's box: this far out from its line, and this far either side of the middle
  keepW: 10.9, // nobody runs nearer the side boards than this from the middle
  keepF: 16.9, // ... or the end boards
};

/** Whether a ball's middle is in a goal: the side that has SCORED, or undefined. */
export function goalAt(c, k = SBALL) {
  if (Math.abs(c.z - MID.z) >= GOAL.half || c.y - k.radius >= GOAL.high) return undefined;
  if (c.x < MID.x - HALF.long - k.radius) return "away";
  if (c.x > MID.x + HALF.long + k.radius) return "home";
  return undefined;
}

/** Whether a ball's middle is on the pitch or in a goal: anywhere else it has got out, and is put back. */
export function onPitch(c, slack = 1.2) {
  if (goalAt(c)) return true;
  return Math.abs(c.x - MID.x) <= HALF.long + slack && Math.abs(c.z - MID.z) <= HALF.wide + slack && c.y < EMERALD.top + 1 && c.y > -1;
}

/** The move that turns back a ball going out by the way in (the gap over the boards there): undefined when it is not. */
export function gateTurn(c, v, k = SBALL) {
  const g = EMERALD.gate;
  if (c.z + k.radius <= g.z || v.z <= 0 || c.x < g.x0 - 0.5 || c.x > g.x1 + 1.5) return undefined;
  return { x: v.x, y: v.y, z: -v.z * k.wall };
}

/** A point kept on the pitch, off the boards. */
export function keepIn(p) {
  return { x: Math.max(MID.x - SOC.keepF, Math.min(MID.x + SOC.keepF, p.x)), z: Math.max(MID.z - SOC.keepW, Math.min(MID.z + SOC.keepW, p.z)) };
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const unit = (from, to) => {
  const d = dist(from, to);
  return d > 1e-6 ? { x: (to.x - from.x) / d, z: (to.z - from.z) / d } : { x: 0, z: 0 };
};
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const turned = (d, a) => ({ x: d.x * Math.cos(a) - d.z * Math.sin(a), z: d.x * Math.sin(a) + d.z * Math.cos(a) });

/**
 * One tick of a free ball as the athletes reckon it: by the turf, the boards and the goals' mouths. `down` is whether
 * it is rolling. Returns { c, v, down }. Good enough to run to; the game's own ball decides what really happens.
 */
export function ballTick(c, v, down, k = SBALL) {
  const q = { x: c.x + v.x, y: down ? k.radius : c.y + v.y, z: c.z + v.z };
  const u = { x: v.x, y: v.y, z: v.z };
  const xl = MID.x - HALF.long + k.radius;
  const xh = MID.x + HALF.long - k.radius;
  const zl = MID.z - HALF.wide + k.radius;
  const zh = MID.z + HALF.wide - k.radius;
  const mouth = Math.abs(q.z - MID.z) < GOAL.half - k.radius && q.y - k.radius < GOAL.high;
  if ((q.x < xl || q.x > xh) && !mouth) {
    q.x = q.x < xl ? xl : xh;
    u.x = -u.x * k.wall;
  }
  if (q.z < zl || q.z > zh) {
    q.z = q.z < zl ? zl : zh;
    u.z = -u.z * k.wall;
  }
  let d = down;
  if (d) {
    u.x *= k.roll;
    u.z *= k.roll;
    u.y = 0;
  } else if (q.y - k.radius <= 0 && u.y < 0) {
    q.y = k.radius;
    if (-u.y <= k.settle) {
      d = true;
      u.y = 0;
    } else {
      u.y = -u.y * k.floor;
      u.x *= k.skid;
      u.z *= k.skid;
    }
  } else u.y -= k.g;
  return { c: q, v: u, down: d };
}

/** A free ball's way over the next `n` ticks: where its middle is after each (pts[0] is now). */
export function ballPath(c, v, n = 40, k = SBALL) {
  const pts = [{ x: c.x, y: c.y, z: c.z }];
  let s = { c, v, down: c.y - k.radius <= 0.02 && Math.abs(v.y) <= k.settle };
  for (let i = 1; i <= n; i++) {
    s = ballTick(s.c, s.v, s.down, k);
    pts.push(s.c);
  }
  return pts;
}

/**
 * The first tick a body could be at a free ball: `m` is { x, z }, `speed` what it runs at, `reach` how near it has to
 * get, `lag` ticks before it starts. Returns { t, at } (t past the path's end: it cannot).
 */
export function meet(m, path, speed, reach = SOC.reachAi, lag = 0, high = SOC.high) {
  for (let t = 0; t < path.length; t++) {
    const p = path[t];
    if (p.y > high) continue;
    if (dist(m, p) <= speed * Math.max(0, t - lag) + reach) return { t, at: p };
  }
  return { t: path.length + Math.ceil(dist(m, path[path.length - 1]) / Math.max(0.05, speed)), at: path[path.length - 1] };
}

/** The speed to kick a ball along the turf so that it gets `d` blocks away still going at `end`. */
export function passSpeed(d, end = SOC.passEnd, k = SBALL) {
  return d * (1 - k.roll) + end;
}

/**
 * Where a ball at somebody's feet goes this tick: `m` is the body ({ x, z }), `dir` the way it faces (a unit vector
 * over the ground), `mv` its own move ({ x, z }), `c` the ball's middle. The ball is pulled to a point ahead of the
 * feet. Returns its move.
 */
export function carryMove(m, dir, mv, c, k = SOC) {
  const want = { x: m.x + dir.x * k.lead, z: m.z + dir.z * k.lead };
  let x = (mv?.x ?? 0) + (want.x - c.x) * k.spring;
  let z = (mv?.z ?? 0) + (want.z - c.z) * k.spring;
  const s = Math.hypot(x, z);
  if (s > k.carryMax) {
    x = (x / s) * k.carryMax;
    z = (z / s) * k.carryMax;
  }
  return { x, y: 0, z };
}

/** The way a look faces over the ground (a unit vector), or `back` when it looks straight up or down. */
export function flatOf(dir, back = { x: 0, z: 1 }) {
  const f = Math.hypot(dir.x, dir.z);
  return f > 0.05 ? { x: dir.x / f, z: dir.z / f } : back;
}

/**
 * A player's kick. `dir` is their look (a unit vector), `c` the ball, `mates` their own side's others ({ id, x, z,
 * vx, vz }). Level it is a drive along the turf; higher it is lofted; well down it is soft. A kick that looks close
 * by a partner goes to that partner's feet, weighted to get there. Returns { v, to } (to: the partner's id).
 */
export function kickOf(dir, c, mates = [], k = SOC) {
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
      // to feet: where they will be when it gets there
      let at = { x: best.m.x, z: best.m.z };
      let speed = k.kick;
      for (let i = 0; i < 2; i++) {
        const d = dist(c, at);
        speed = clamp(passSpeed(d), k.soft, k.kick);
        const t = Math.min(30, d / Math.max(0.2, speed * 0.8));
        at = { x: best.m.x + (best.m.vx ?? 0) * t, z: best.m.z + (best.m.vz ?? 0) * t };
      }
      const to = unit(c, at);
      return { v: { x: to.x * speed, y: 0, z: to.z * speed }, to: best.m.id };
    }
  }
  if (up <= 0) {
    const t = clamp(-up / k.pitchSoft, 0, 1);
    const speed = k.kick + (k.soft - k.kick) * t;
    return { v: { x: flat.x * speed, y: 0, z: flat.z * speed }, to: undefined };
  }
  const a = (Math.min(up, k.loftMax) * Math.PI) / 180;
  return { v: { x: flat.x * k.kick * Math.cos(a), y: k.kick * Math.sin(a), z: flat.z * k.kick * Math.cos(a) }, to: undefined };
}

/**
 * Who has the ball after this tick, if that changes.
 *   s.now      the tick
 *   s.ball     { c, v, owner, gotAt, kicker, kickAt }: owner the id of whoever has it at their feet, gotAt when they
 *              got it; kicker and kickAt who last kicked it and when
 *   s.bodies   [{ id, side, role, x, z, up, ground, human, tier, state, held }]: role "field" | "keeper"; state
 *              "dash" while in a tackle's rush; held: a keeper with the ball in its hands
 * Returns undefined, or { id, how }: how "control" (a free ball), "save" (a keeper's), "steal" (a player's touch on
 * another's ball), "tackle" (a rush), "smother" (a keeper on a ball brought too near), "deflect" (a ball too hard for
 * an athlete: it comes off them, and nobody has it).
 */
export function takerOf(s, k = SOC) {
  const b = s.ball;
  const owner = b.owner !== undefined ? s.bodies.find((m) => m.id === b.owner) : undefined;
  if (owner) {
    if (owner.held) return undefined; // in a keeper's hands
    let got;
    for (const m of s.bodies) {
      if (m.side === owner.side) continue;
      const d = dist(m, b.c);
      let how;
      if (!m.human && m.state === "dash" && d <= k.tackle) how = "tackle";
      else if (s.now - b.gotAt < k.settle) continue;
      else if (m.human && d <= k.steal && ahead(owner, b.c, m) >= k.front) how = "steal";
      else if (m.role === "keeper" && d <= k.reachKeeper && inBox(m.side, b.c)) how = "smother";
      if (how && (!got || d < got.d)) got = { id: m.id, how, d };
    }
    return got && { id: got.id, how: got.how };
  }
  let got;
  for (const m of s.bodies) {
    if (m.id === b.kicker && s.now - b.kickAt < k.fresh) continue;
    const keeper = m.role === "keeper";
    const reach = m.human ? k.reach : keeper ? k.reachKeeper : k.reachAi;
    const high = keeper ? k.highKeeper : k.high;
    const y = b.c.y - (m.up ?? 0);
    if (y > high || y < -0.3) continue;
    const d = dist(m, b.c);
    if (d <= reach && (!got || d < got.d)) got = { m, d };
  }
  if (!got) return undefined;
  const m = got.m;
  const speed = Math.hypot(b.v.x, b.v.y, b.v.z);
  if (m.role === "keeper") return { id: m.id, how: "save" };
  if (!m.human && speed > m.tier.control) return { id: m.id, how: "deflect" };
  return { id: m.id, how: "control" };
}

// How far in front of a ball's owner a body is: along the way from the owner's middle to the ball.
function ahead(owner, c, m) {
  const d = Math.hypot(c.x - owner.x, c.z - owner.z);
  if (d < 0.2) return 1; // the ball is under them: no shield
  return ((m.x - owner.x) * (c.x - owner.x) + (m.z - owner.z) * (c.z - owner.z)) / d;
}

/** Whether a point is in the box in front of the goal a side keeps. */
export function inBox(side, p, k = SOC) {
  const q = fw(side, p);
  return q.f <= -HALF.long + k.box && Math.abs(q.w) <= k.box;
}

/** The move of a ball that comes off an athlete it was too hard for: back the way it came, slower, a little up. */
export function deflectOf(v, rand = Math.random) {
  const a = (rand() - 0.5) * 1.6;
  const d = turned({ x: -v.x, z: -v.z }, a);
  return { x: d.x * 0.35, y: 0.12 + rand() * 0.1, z: d.z * 0.35 };
}

// ---------------------------------------------------------------------------------------------------------------
// The athletes: three and a keeper across the pitch, two partners and a keeper with the player.

/**
 * The sides, easiest first. speed and accel: how they run (a player sprints at 0.28, and with the ball a little
 * slower). think: ticks between one decision with the ball and the next. range: how near the goal they shoot from.
 * wind: ticks they stand over the ball before a shot (it shows). shot: its speed. spray: how far wide of where they
 * aim it may go. margin: how far inside the post they aim. pass: their hardest pass. passErr: how far off line one may
 * be (radians). want: how good a pass has to look before they make it. press: a rival this near the ball hurries
 * them. aware: how near a player's reach they turn the ball away from it. dodge: how often they step out of a tackle
 * they see coming. control: a ball faster than this comes off them. from, tell, dash, dashT, recover, lead, wild: their
 * tackle (flagRules.lungeOf). keeper: the one in goal.
 */
export const SIDES = [
  {
    id: "rookie", name: "Rookies", squad: "the Rookies", speed: 0.185, accel: 0.035, think: 13, range: 9, wind: 14, shot: 0.6, spray: 2.2, margin: 1.2, pass: 0.55, passErr: 0.16, want: 6, press: 2.2, aware: 2.2, dodge: 0.15, control: 0.5,
    from: 2.6, tell: 14, dash: 0.34, dashT: 9, recover: 55, lead: 0.3, wild: 0.2,
    keeper: { speed: 0.15, accel: 0.035, react: 11, dive: 0.23, from: 2.4, tell: 12, dash: 0.3, dashT: 8, recover: 45, lead: 0.3 },
    trophy: "minecraft:waxed_copper", medal: "bronze",
  },
  {
    id: "pro", name: "Pros", squad: "the Pros", speed: 0.225, accel: 0.045, think: 8, range: 10, wind: 10, shot: 0.77, spray: 1.2, margin: 0.9, pass: 0.68, passErr: 0.09, want: 4, press: 3.4, aware: 3.4, dodge: 0.55, control: 0.75,
    from: 3, tell: 9, dash: 0.46, dashT: 9, recover: 34, lead: 0.9, wild: 0.08,
    keeper: { speed: 0.2, accel: 0.05, react: 7, dive: 0.3, from: 2.8, tell: 9, dash: 0.38, dashT: 8, recover: 34, lead: 0.7 },
    trophy: "minecraft:iron_block", medal: "silver",
  },
  {
    id: "allstar", name: "All-Stars", squad: "the All-Stars", speed: 0.245, accel: 0.06, think: 6, range: 12, wind: 7, shot: 0.82, spray: 0.8, margin: 0.6, pass: 0.8, passErr: 0.04, want: 3.5, press: 3.8, aware: 3.8, dodge: 0.75, control: 0.95,
    from: 3.4, tell: 9, dash: 0.5, dashT: 9, recover: 30, lead: 1, wild: 0,
    keeper: { speed: 0.22, accel: 0.06, react: 6, dive: 0.32, from: 3.2, tell: 7, dash: 0.46, dashT: 8, recover: 26, lead: 1 },
    trophy: "minecraft:gold_block", medal: "gold",
  },
];
/** The player's partners and their keeper: steady, and no stars. */
export const MATES = {
  id: "mates", speed: 0.21, accel: 0.045, think: 9, range: 10, wind: 10, shot: 0.72, spray: 1.3, margin: 0.9, pass: 0.68, passErr: 0.08, want: 4, press: 3, aware: 3, dodge: 0.45, control: 0.75,
  from: 3, tell: 10, dash: 0.42, dashT: 9, recover: 38, lead: 0.75, wild: 0.08,
  keeper: { speed: 0.2, accel: 0.05, react: 7, dive: 0.32, from: 2.8, tell: 9, dash: 0.38, dashT: 8, recover: 34, lead: 0.7 },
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

/** The poses an athlete holds here (the entity's zoocraft:pose). */
export const SPOSE = { stand: 0, run: 1, guard: 4, reach: 5, cheer: 7, wind: 12, crouch: 13 };

/** Where everybody stands for a kick-off, as their own side sees it: [f, w]. The player's own place is the first field one. */
export const STARTS = {
  keeper: [-HALF.long + 0.9, 0],
  field: [[-7, 0], [-3.5, -5.5], [-3.5, 5.5]],
  taker: [-1.2, 0],
};

/** The place a body starts from: `n` its number among its side's field players (the keeper: "keeper"). */
export function startOf(side, n) {
  const [f, w] = n === "keeper" ? STARTS.keeper : STARTS.field[n % STARTS.field.length];
  return spot(side, f, w);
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

/** The places a side without the ball at its feet takes up round whoever has it: ahead, behind, and out wide. */
export function supportSpots(side, ballAt) {
  const q = fw(side, ballAt);
  const far = q.w >= 0 ? -1 : 1; // the other flank from the ball
  return [
    spot(side, clamp(q.f + 7, -HALF.long + 6, HALF.long - 4.5), far * 5.5),
    spot(side, clamp(q.f - 6.5, -HALF.long + 4, HALF.long - 9), q.w * 0.3),
    spot(side, clamp(q.f + 2.5, -HALF.long + 5, HALF.long - 6), -far * 7.5),
  ];
}

/**
 * What every athlete wants this tick.
 *   s.now      the tick
 *   s.phase    "kickoff" (the ball lies on the middle spot: s.taking is the side whose it is, s.since when it was
 *              laid) | "live" | "dead" (a goal: back to their places) | "over"
 *   s.ball     { c, v, owner, gotAt, kicker, kickAt, to, lastSide }: to the id a pass was meant for
 *   s.bodies   [{ id, side, role, n, x, z, vx, vz, up, ground, human, tier, held }]: n a field player's number
 *   s.mem      what they remember between ticks (returned, changed, as mem)
 * Returns { orders: { id: { go, speed, accel, face, look, jump, pose, state, kick } }, mem }: state "tell", "dash" or
 * "rest" while in a tackle, "wind" over the ball before a kick; kick { v, to, kind } is the ball's move, to be made now.
 */
export function soccerPlan(s, rand = Math.random, k = SOC) {
  const mem = { ...s.mem };
  mem.l = { ...mem.l };
  mem.c = { ...mem.c };
  mem.k = { ...mem.k };
  mem.press = { ...mem.press };
  const orders = {};
  const b = s.ball;
  const owner = b.owner !== undefined ? s.bodies.find((m) => m.id === b.owner) : undefined;
  const path = owner ? undefined : ballPath(b.c, b.v);
  const ballV = Math.hypot(b.v.x, b.v.z);
  for (const side of ["home", "away"]) {
    const mine = s.bodies.filter((m) => m.side === side);
    const foes = s.bodies.filter((m) => m.side !== side);
    const field = mine.filter((m) => m.role === "field");
    const ai = field.filter((m) => !m.human);
    const keeper = mine.find((m) => m.role === "keeper" && !m.human);
    const own = ownGoal(side);
    const q = fw(side, b.c);
    const stand = (m) => ({ go: startOf(side, m.role === "keeper" ? "keeper" : m.n), speed: (m.role === "keeper" ? m.tier.keeper.speed : m.tier.speed) * 0.85, face: b.c, pose: SPOSE.stand });
    if (s.phase !== "live") {
      for (const m of [...ai, ...(keeper ? [keeper] : [])]) {
        orders[m.id] = stand(m);
        mem.l[m.id] = {};
      }
      if (s.phase === "kickoff" && s.taking === side) {
        const human = field.find((m) => m.human);
        const taker = human && s.now - s.since < k.wait ? undefined : ai[0];
        if (taker) orders[taker.id] = { go: { x: b.c.x - DIR[side] * 0.3, z: b.c.z }, speed: taker.tier.speed * 0.9, face: b.c, pose: SPOSE.run };
      }
      continue;
    }
    // --- a tackle once begun is gone through with, whatever else happens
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
      orders[m.id] = { ...r.order, face: r.order.face ? { x: m.x + r.order.face.x * 3, z: m.z + r.order.face.z * 3 } : undefined, look: true, pose: r.order.state === "tell" ? SPOSE.crouch : r.order.state === "dash" ? SPOSE.run : SPOSE.stand };
      busy.add(m.id);
    }
    const free = ai.filter((m) => !busy.has(m.id));
    const prey = owner && !owner.held && owner.side !== side ? { x: b.c.x, z: b.c.z, vx: b.v.x, vz: b.v.z } : undefined;
    const lunge = (m, cfg, base, may) => {
      const r = lungeOf(m, mem.l[m.id], may ? prey : undefined, cfg, s.now, base, keepIn, rand);
      mem.l[m.id] = r.l;
      const o = r.order;
      if (o.state) return { ...o, face: o.face ? { x: m.x + o.face.x * 3, z: m.z + o.face.z * 3 } : undefined, look: true, pose: SPOSE.crouch };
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
      const human = field.find((m) => m.human && m.id !== b.owner);
      if (human) {
        // the player is somewhere: their partners take the places the player is not nearest
        let near = 0;
        for (let i = 1; i < 2; i++) if (dist(human, spots[i]) < dist(human, spots[near])) near = i;
        spots.splice(near, 1);
      }
      for (const [m, p] of slots(who, spots)) orders[m.id] = { go: keepIn(p), speed: m.tier.speed * 0.9, face: b.c, pose: SPOSE.stand };
    };
    const defend = (who, pressing) => {
      const rest = [...who];
      if (pressing && rest.length) {
        // one goes to the ball, and tackles when near enough; the same one, until another is much nearer
        let p = rest.find((m) => m.id === mem.press[side]);
        const nearest = rest.reduce((a, m) => (dist(m, b.c) < dist(a, b.c) ? m : a), rest[0]);
        if (!p || dist(p, b.c) > dist(nearest, b.c) + 2) p = nearest;
        mem.press[side] = p.id;
        rest.splice(rest.indexOf(p), 1);
        const to = unit(b.c, own);
        const base = { go: keepIn({ x: b.c.x + to.x * 1.3, z: b.c.z + to.z * 1.3 }), speed: p.tier.speed, face: b.c, pose: SPOSE.run };
        orders[p.id] = lunge(p, p.tier, base, true);
      }
      if (!rest.length) return;
      // one between the ball and the goal, the other goal-side of whoever is furthest up without the ball
      const out = unit(own, b.c);
      const d = Math.min(dist(own, b.c) * 0.5, 8);
      const cover = { x: own.x + out.x * d, z: own.z + out.z * d };
      const threat = foes.filter((m) => m.role === "field" && m.id !== b.owner).reduce((a, m) => (!a || dist(m, own) < dist(a, own) ? m : a), undefined);
      const tg = threat ? unit(threat, own) : undefined;
      const mark = threat ? { x: threat.x + tg.x * 1.6, z: threat.z + tg.z * 1.6 } : spot(side, -6, 0);
      const presser = s.bodies.find((m) => m.id === mem.press[side]);
      const second = !pressing || !presser || mem.l[presser.id]?.phase === "rest" || dist(presser, b.c) > 5;
      let first = true;
      for (const [m, p] of slots(rest, [cover, mark])) {
        const base = { go: keepIn(p), speed: m.tier.speed * 0.95, face: b.c, pose: SPOSE.stand };
        orders[m.id] = first && p === cover ? lunge(m, m.tier, base, second) : base;
        if (p === cover) first = false;
      }
    };
    if (owner && owner.side === side) {
      // --- the ball is ours
      mem.press[side] = undefined;
      const carrier = free.find((m) => m.id === owner.id);
      if (carrier) orders[carrier.id] = carry(carrier, side, s, mem, foes, field, rand, k);
      support(free.filter((m) => m.id !== owner.id));
    } else if (owner) {
      // --- it is theirs
      defend(free, !owner.held);
    } else {
      // --- it is nobody's: whoever can be at it first goes, and a pass's own receiver before anybody
      const times = field.map((m) => ({ m, ...meet(m, path, m.human ? 0.25 : m.tier.speed, m.human ? k.reach : k.reachAi, m.human ? 4 : 0) }));
      let best = times.reduce((a, x) => (!a || x.t < a.t ? x : a), undefined);
      const meant = times.find((x) => x.m.id === b.to && x.t < path.length);
      if (meant) best = meant;
      const aiBest = times.filter((x) => !x.m.human && !busy.has(x.m.id)).reduce((a, x) => (!a || x.t < a.t ? x : a), undefined);
      let chaser;
      if (aiBest) {
        const o = { go: keepIn(aiBest.at), speed: aiBest.m.tier.speed, face: b.c, pose: SPOSE.run };
        if (best?.m.human) {
          // the player's ball: a partner comes near and leaves it, until the player has plainly not gone for it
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
      if (b.lastSide === side) support(rest);
      else defend(rest, false);
    }
    if (keeper && !busy.has(keeper.id)) orders[keeper.id] = keep(keeper, side, s, mem, owner, path, foes, field, prey, lunge, rand, k);
    for (const m of ai) if (!orders[m.id]) orders[m.id] = stand(m);
    void q;
    void ballV;
  }
  return { orders, mem };
}

// An athlete with the ball at its feet: shoot, pass, or run with it.
function carry(m, side, s, mem, foes, field, rand, k) {
  const b = s.ball;
  const t = m.tier;
  let c = mem.c[m.id];
  if (!c || c.key !== b.gotAt) c = { key: b.gotAt, next: s.now + Math.ceil(t.think / 2) };
  else c = { ...c };
  mem.c[m.id] = c;
  const goal = goalOf(side);
  const q = fw(side, b.c);
  const gd = dist(b.c, goal);
  if (c.wind) {
    if (s.now < c.wind.until) return { go: undefined, speed: 0, face: c.wind.at, look: true, pose: SPOSE.wind, state: "wind" };
    const w = c.wind;
    c.wind = undefined;
    c.next = s.now + t.think;
    const dir = unit(b.c, w.at);
    return { go: undefined, speed: 0, face: w.at, look: true, pose: SPOSE.run, kick: { v: { x: dir.x * w.speed, y: w.up ?? 0, z: dir.z * w.speed }, to: w.to, kind: w.kind } };
  }
  const near = foes.reduce((a, f) => (!a || dist(f, b.c) < dist(a, b.c) ? f : a), undefined);
  const dNear = near ? dist(near, b.c) : 99;
  if (s.now >= c.next) {
    c.next = s.now + t.think;
    const pressed = dNear <= t.press;
    const stuck = s.now - b.gotAt > k.stuck;
    if ((gd <= t.range && q.f < HALF.long - 0.5) || (stuck && gd <= t.range * 1.7)) {
      // a shot: at the corner the keeper is further from, as truly as they can
      const gk = foes.find((f) => f.role === "keeper");
      const kw = gk ? fw(side, gk).w : 0;
      const corner = Math.abs(kw) < 0.3 ? (rand() < 0.5 ? -1 : 1) : kw > 0 ? -1 : 1;
      const w = clamp(corner * (GOAL.half - t.margin) + (rand() + rand() - 1) * t.spray, -GOAL.half - 2.5, GOAL.half + 2.5);
      c.wind = { until: s.now + t.wind, at: spot(side, HALF.long + 0.6, w), speed: t.shot, up: 0.03 + rand() * 0.1, kind: "shot" };
      return { go: undefined, speed: 0, face: c.wind.at, look: true, pose: SPOSE.wind, state: "wind" };
    }
    // a pass: to whoever is further up and free, with nobody in the way
    let best;
    for (const r of field) {
      if (r.id === m.id) continue;
      const d = dist(b.c, r);
      if (d < 3.5 || d > 20) continue;
      const adv = fw(side, r).f - q.f;
      if (!pressed && !stuck && adv < 2) continue;
      if (adv < -8) continue;
      const blocked = foes.some((f) => {
        const o = offLine(f, b.c, r);
        return o.t > 0.08 && o.t < 1.05 && o.d < 1.5;
      });
      if (blocked) continue;
      const open = foes.reduce((a, f) => Math.min(a, dist(f, r)), 99);
      const score = adv + (open >= 2.5 ? 2 : -2) + (pressed ? 4 : 0) + (stuck ? 4 : 0) + (r.human ? 1.5 : 0);
      if (!best || score > best.score) best = { r, d, score };
    }
    if (best && best.score >= t.want) {
      const r = best.r;
      const speed = clamp(passSpeed(best.d), 0.4, t.pass);
      const tt = Math.min(30, best.d / Math.max(0.2, speed * 0.8));
      const at = keepIn({ x: r.x + (r.vx ?? 0) * tt, z: r.z + (r.vz ?? 0) * tt });
      const dir = turned(unit(b.c, at), (rand() * 2 - 1) * t.passErr);
      c.wind = { until: s.now + 4, at: { x: b.c.x + dir.x * best.d, z: b.c.z + dir.z * best.d }, speed, to: r.id, kind: "pass" };
      return { go: undefined, speed: 0, face: c.wind.at, look: true, pose: SPOSE.run, state: "wind" };
    }
    if (stuck) {
      // nothing on: put it up the pitch
      c.wind = { until: s.now + 4, at: spot(side, HALF.long - 3, (rand() - 0.5) * 6), speed: t.pass, kind: "clear" };
      return { go: undefined, speed: 0, face: c.wind.at, look: true, pose: SPOSE.run, state: "wind" };
    }
  }
  // run with it: at the goal, round whoever stands in the way, out of a tackle it sees, away from a player's reach
  const target = spot(side, HALF.long - 2.5, clamp(q.w * 0.4, -2, 2));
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
  const human = foes.find((f) => f.human && dist(f, b.c) <= t.aware + k.reach);
  if (human) {
    const away = unit(human, m);
    const x = dir.x * 0.35 + away.x * 0.65;
    const z = dir.z * 0.35 + away.z * 0.65;
    const l = Math.hypot(x, z) || 1;
    dir = { x: x / l, z: z / l };
  }
  return { go: keepIn({ x: m.x + dir.x * 4, z: m.z + dir.z * 4 }), speed: t.speed * 0.9, pose: SPOSE.run };
}

// The one in goal.
function keep(m, side, s, mem, owner, path, foes, field, prey, lunge, rand, k) {
  const b = s.ball;
  const kt = m.tier.keeper;
  const line = -HALF.long + 0.9;
  const q = fw(side, b.c);
  const base = { go: spot(side, line, clamp(q.w * 0.3, -1.7, 1.7)), speed: kt.speed, accel: kt.accel, face: b.c, pose: q.f < 0 ? SPOSE.guard : SPOSE.stand };
  if (owner && owner.id === m.id) {
    // saved: held a moment, then out to whoever is free
    if (s.now - b.gotAt < k.hold) return { go: undefined, speed: 0, face: spot(side, 0, 0), look: true, pose: SPOSE.reach, state: "hold" };
    let best;
    for (const r of field) {
      const open = foes.reduce((a, f) => Math.min(a, dist(f, r)), 99);
      const score = Math.min(open, 6) + (r.human ? 2 : 0) + fw(side, r).f * 0.25 + rand() * 0.5;
      if (!best || score > best.score) best = { r, score };
    }
    const at = best ? { x: best.r.x, z: best.r.z } : spot(side, -4, 0);
    const d = dist(b.c, at);
    const n = Math.round(clamp(d / 0.45, 14, 40));
    return { go: undefined, speed: 0, face: at, look: true, pose: SPOSE.reach, kick: { v: lobIn(b.c, { ...at, y: SBALL.radius }, n, SBALL), to: best?.r.id, kind: "throw" } };
  }
  if (!owner) {
    // a ball on its way in: across to where it crosses the line, once it is seen
    let cross;
    for (let i = 1; i < path.length; i++) {
      const p = fw(side, path[i]);
      if (p.f <= line + 0.2) {
        if (Math.abs(p.w) <= GOAL.half + 1.5) cross = { i, w: p.w, y: path[i].y };
        break;
      }
    }
    if (cross) {
      const key = `${b.kickAt}`;
      let kk = mem.k[m.id];
      if (!kk || kk.key !== key) kk = { key, at: s.now + kt.react };
      mem.k[m.id] = kk;
      if (s.now >= kk.at) return { go: spot(side, line, clamp(cross.w, -GOAL.half + 0.2, GOAL.half - 0.2)), speed: kt.dive, accel: kt.dive, face: b.c, look: true, jump: m.ground && cross.y > 1.9 && cross.i <= 6, pose: SPOSE.reach };
      return base;
    }
    // a slow ball in its box that it can get to first
    if (inBox(side, b.c) && Math.hypot(b.v.x, b.v.z) < 0.4) {
      const mine = meet(m, path, kt.speed, k.reachKeeper, 0, k.highKeeper);
      const theirs = foes.reduce((a, f) => Math.min(a, meet(f, path, f.human ? 0.28 : f.tier.speed, k.reach).t), 999);
      if (mine.t <= theirs) return { go: keepIn(mine.at), speed: kt.speed * 1.1, accel: kt.accel, face: b.c, pose: SPOSE.run };
    }
    return base;
  }
  if (owner.side !== side && prey && (inBox(side, b.c) || dist(m, b.c) < kt.from + 1)) {
    // somebody bringing it close: out at them
    const out = unit(ownGoal(side), b.c);
    const d = Math.min(dist(ownGoal(side), b.c) * 0.4, 2.2);
    const g = ownGoal(side);
    return lunge(m, kt, { ...base, go: { x: g.x + out.x * d, z: g.z + out.z * d } }, inBox(side, b.c));
  }
  return base;
}
