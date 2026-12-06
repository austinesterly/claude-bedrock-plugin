// Capture the flag in the Sports dimension (0.1.411; pure): the Vale at the end of the purple tunnel, a wooded valley
// with a fort at each end and a shining brook across its middle, its board, the rules of a game against a band of
// three, how that band and the player's own keeper think, and how they find their way round the trees. Austin, 6 Dec:
// "plenty of tunnels that lead to games like basketball, dodgeball, kickball, capture the flag ..." and "I want these
// sports to be clean, smooth, and the spaces you play to be unique and cool". Measured as the clubhouse is
// (sports/hubRules.js): from the middle of the hall's floor, y 0 where feet stand; a block's column x covers x to x + 1.
import { GAMES, TUNNEL, along } from "./hubRules.js";
import { BOARD, boardRows } from "./basketballRules.js";

/** The Vale's plan: raise it when the plan changes, and it is built again. */
export const VALE_V = 1;

const STONE = "minecraft:stone";
const MOSSY = "minecraft:mossy_cobblestone";
const COBBLE = "minecraft:cobblestone";
const ANDESITE = "minecraft:andesite";
const GRASS = "minecraft:grass_block";
const MOSS = "minecraft:moss_block";
const PATH = "minecraft:coarse_dirt";
const PODZOL = "minecraft:podzol";
const BROOK = "minecraft:light_blue_stained_glass";
const GLOW = "minecraft:sea_lantern";
const PALE = "minecraft:stripped_spruce_log";
const HAY = "minecraft:hay_block";
const BOARD_OFF = "minecraft:black_concrete";
const LAMP = "minecraft:light_block_15";

/**
 * The Vale's measures, in block columns unless said. The valley runs from the tunnel's corner to the far one: `a` is
 * how far a column is along that way (z - x), `c` how far to the side (x + z). Both grow by two for each block walked
 * straight along or straight across.
 */
export const VALE = {
  box: { x0: -78, x1: -27, z0: 27, z1: 78, y0: -3, y1: 13 }, // everything it is (its four corners are cut off)
  near: 62, // the wall across the tunnel's corner is the columns this far along and one less; inside is further
  far: 148, // the wall across the far corner is the columns this far along and one more; inside is nearer
  side: 41, // the walls across the two side corners are the columns this far to the side and one more
  mid: 105, // the brook: the columns this far along, one less and one more
  wallTop: 8,
  home: { x: -38, z: 38 }, // the column the player's flag stands on
  away: { x: -67, z: 67 }, // and the band's
  fort: { in: 5.0, out: 6.0, high: 3 }, // a fort's palisade: a ring this far from its flag
  table: { x: -29, y: 0, z: 37 }, // the scorer's table: a lectern by the way in
  sign: { x: -29, y: 0, z: 38, turn: 4 },
};

const tunnel = GAMES.find((g) => g.id === "flag");
const wrap = (n, m) => ((n % m) + m) % m;
const dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);

/** How far along the valley a point is, and how far to the side. */
export const ac = (p) => ({ a: p.z - p.x, c: p.x + p.z });
/** The point that far along and that far to the side. */
export const pt = (a, c) => ({ x: (c - a) / 2, z: (c + a) / 2 });
/** The other half's twin of a point or a column: the valley is the same either side of the brook. */
export const twin = (p) => ({ x: p.z - VALE.mid, z: p.x + VALE.mid });
/** The middle of each flag's stand (points). */
export const STAND = { home: { x: VALE.home.x + 0.5, z: VALE.home.z + 0.5 }, away: { x: VALE.away.x + 0.5, z: VALE.away.z + 0.5 } };

/** Whose ground a point is on: the player's ("home"), the band's ("away"), or the brook between ("mid"), where nobody is tagged. */
export function sideOf(p) {
  const a = p.z - p.x;
  return a < VALE.mid - 1.5 ? "home" : a > VALE.mid + 1.5 ? "away" : "mid";
}

/** Whether a column is inside the Vale's walls. */
export function insideVale(x, z) {
  const b = VALE.box;
  const a = z - x;
  return x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && a > VALE.near && a < VALE.far && Math.abs(x + z) < VALE.side;
}

// Whether a column is part of the walls: outside, but within a wall's thickness of the inside.
function wallAt(x, z) {
  const b = VALE.box;
  if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1 || insideVale(x, z)) return false;
  const a = z - x;
  return a >= VALE.near - 1 && a <= VALE.far + 1 && Math.abs(x + z) <= VALE.side + 1;
}

/** The area of columns to load to build the Vale or play in it. */
export function valeArea() {
  return { from: { x: VALE.box.x0 - 1, z: VALE.box.z0 - 1 }, to: { x: VALE.box.x1 + 1, z: VALE.box.z1 + 1 } };
}

/** Whether a point is in the Vale (inside its walls, or in them). */
export function inVale(p) {
  const b = VALE.box;
  return p.x > b.x0 && p.x < b.x1 + 1 && p.z > b.z0 && p.z < b.z1 + 1 && p.z - p.x > VALE.near - 1 && (p.y === undefined || (p.y >= b.y0 - 2 && p.y <= b.y1 + 30));
}

/** The board on the north wall: its wall's column z, the column x of its leftmost lamp as its readers see it, the step to the next. */
export const VALE_BOARD = { z: 27, x0: -67, step: 1, top: 8 };
const BOARD_LIT = { h: "minecraft:shroomlight", a: "minecraft:sea_lantern", c: "minecraft:ochre_froglight", ".": BOARD_OFF };

// The things that stand in the player's half, by how far along and how far to the side (the band's half is its twin).
const TREES = [[88, -16], [90, 14], [96, -30], [98, 30], [100, -6], [93, 9], [86, -26], [86, 26], [101, 19], [99, -19]];
const ROCKS = [[94, -12], [95, 21], [102, -28]];
// low walls of hay to jump: each the columns from one side to the other, two rows thick so no corner is open
const BALES = [
  { a: 97, c0: -15, c1: -9 },
  { a: 91, c0: 18, c1: 25 },
  { a: 101, c0: 3, c1: 9 },
];

const col = (a, c) => ({ x: (c - a) / 2, z: (c + a) / 2 });
const noise = (x, z) => wrap(Math.imul(x * 73856093, 1) ^ Math.imul(z * 19349663, 1) ^ ((x * z) | 0), 97);

/** A column as its half sees it: the player's half as it is, the band's half as its twin; `away` says which. */
function canon(x, z) {
  if (z - x > VALE.mid) return { ...twin({ x, z }), away: true };
  return { x, z, away: false };
}

// What stands on a column of the player's half (not its ground): undefined, or { kind, ... }.
function thingOn(x, z) {
  const a = z - x;
  const c = x + z;
  if (x === VALE.home.x && z === VALE.home.z) return { kind: "stand" };
  const r = Math.hypot(x - VALE.home.x, z - VALE.home.z);
  if (r >= VALE.fort.in && r < VALE.fort.out) {
    // the palisade, with four ways through: front (to the brook), back (to the tunnel) and either side
    const deg = (Math.atan2(c, a - (VALE.home.z - VALE.home.x)) * 180) / Math.PI; // 0 is straight at the brook
    const off = (d) => Math.abs(wrap(deg - d + 180, 360) - 180);
    const gap = off(0) < 25 || off(180) < 25 || off(90) < 21 || off(-90) < 21;
    if (!gap) {
      const post = off(0) < 34 || off(180) < 34 || off(90) < 31 || off(-90) < 31;
      return { kind: "pale", post };
    }
  }
  for (const [ta, tc] of TREES) if (a === ta && c === tc) return { kind: "trunk" };
  for (const [ra, rc] of ROCKS) {
    const o = col(ra, rc);
    const d = Math.abs(x - o.x) + Math.abs(z - o.z);
    if (d === 0) return { kind: "rock", high: 2 };
    if (d === 1) return { kind: "rock", high: 1 };
  }
  for (const b of BALES) if ((a === b.a || a === b.a + 1) && c >= b.c0 && c <= b.c1) return { kind: "bale" };
  return undefined;
}

// What a column of the player's half has for ground.
function groundOn(x, z, away) {
  const a = z - x;
  const c = x + z;
  const r = Math.hypot(x - VALE.home.x, z - VALE.home.z);
  if (r < VALE.fort.in) {
    if (r >= 2.5 && r < 3.5) return "minecraft:white_concrete"; // the ring a flag is brought home inside
    return away ? "minecraft:yellow_concrete" : "minecraft:purple_concrete";
  }
  for (const [ta, tc] of TREES) {
    const o = col(ta, tc);
    if (Math.hypot(x - o.x, z - o.z) <= 1.5) return PODZOL;
  }
  if (Math.abs(c - 4 * Math.sin((a - 63) / 7)) <= 1.3) return PATH; // the path from the fort to the brook
  return noise(x, z) % 6 === 0 ? MOSS : GRASS;
}

/**
 * Every block of the Vale: a Map of "x,y,z" to the block's id. Air is left out: built over an older plan it is
 * cleared first. The tunnel's own last columns (sports/hubRules.js) are left to the clubhouse.
 */
export function valeCells() {
  const m = new Map();
  const put = (x, y, z, id) => m.set(`${x},${y},${z}`, id);
  const { box } = VALE;
  const top = VALE.wallTop;
  for (let x = box.x0; x <= box.x1; x++) {
    for (let z = box.z0; z <= box.z1; z++) {
      const a = z - x;
      if (wallAt(x, z)) {
        // the valley's sides: rock, mossy low down, turf on top. The tunnel's end and its doorway are the clubhouse's
        const t = along(tunnel, x, z);
        const own = a <= VALE.near && (t.inside || t.wall);
        for (let y = own ? TUNNEL.high + 1 : -1; y <= top; y++) {
          const n = noise(x + y * 7, z - y * 3);
          let id = y === top ? GRASS : n % 5 === 0 ? ANDESITE : y <= 2 && n % 3 === 0 ? MOSSY : n % 7 === 0 ? COBBLE : STONE;
          if (own && y === TUNNEL.high + 1) id = "minecraft:purple_concrete";
          put(x, y, z, id);
        }
        continue;
      }
      if (!insideVale(x, z)) continue;
      if (Math.abs(a - VALE.mid) <= 1) {
        // the brook: glass to walk on, light under it
        put(x, -1, z, BROOK);
        put(x, -2, z, GLOW);
        continue;
      }
      const k = canon(x, z);
      put(x, -1, z, groundOn(k.x, k.z, k.away));
      const thing = thingOn(k.x, k.z);
      if (thing?.kind === "stand") put(x, 0, z, "minecraft:chiseled_stone_bricks");
      else if (thing?.kind === "pale") {
        for (let y = 0; y < VALE.fort.high; y++) put(x, y, z, PALE);
        if (thing.post) put(x, VALE.fort.high, z, k.away ? "minecraft:yellow_wool" : "minecraft:purple_wool");
      } else if (thing?.kind === "trunk") {
        const log = k.away ? "minecraft:birch_log" : "minecraft:oak_log";
        const leaf = k.away ? "minecraft:birch_leaves" : "minecraft:oak_leaves";
        for (let y = 0; y <= 5; y++) put(x, y, z, log);
        for (let dx = -2; dx <= 2; dx++) {
          for (let dz = -2; dz <= 2; dz++) {
            for (let y = 4; y <= 7; y++) {
              const wide = y <= 5 ? 2 : y === 6 ? 1 : 0;
              const far = Math.abs(dx) + Math.abs(dz);
              if (Math.abs(dx) > wide || Math.abs(dz) > wide || (wide === 2 && far === 4) || (dx === 0 && dz === 0 && y <= 5)) continue;
              if (y === 7 && far > 0) continue;
              if (!m.has(`${x + dx},${y},${z + dz}`)) put(x + dx, y, z + dz, leaf);
            }
          }
        }
      } else if (thing?.kind === "rock") {
        for (let y = 0; y < thing.high; y++) put(x, y, z, noise(k.x, k.z + y) % 2 ? MOSSY : COBBLE);
      } else if (thing?.kind === "bale") put(x, 0, z, HAY);
      // lamps nobody sees, so the Vale is never dark
      if (!thing && wrap(x, 5) === 2 && wrap(z, 5) === 2) put(x, 3, z, LAMP);
    }
  }
  // the board, in the north wall
  for (let c = 0; c < BOARD.width; c++) for (let row = 0; row < BOARD.height; row++) put(VALE_BOARD.x0 + c * VALE_BOARD.step, VALE_BOARD.top - row, VALE_BOARD.z, BOARD_OFF);
  put(VALE.table.x, VALE.table.y, VALE.table.z, "minecraft:lectern");
  // turf dies under anything solid (and the plan must stay what the world keeps): earth there from the start
  for (const [k, id] of m) {
    if (id !== GRASS) continue;
    const [x, y, z] = k.split(",").map(Number);
    const over = m.get(`${x},${y + 1},${z}`);
    if (over && !SEE_THROUGH.has(over)) m.set(k, "minecraft:dirt");
  }
  return m;
}

const SEE_THROUGH = new Set([LAMP, "minecraft:lectern", "minecraft:oak_leaves", "minecraft:birch_leaves", BROOK]);
const LATE = { "minecraft:oak_leaves": 2, "minecraft:birch_leaves": 2, [LAMP]: 2, "minecraft:lectern": 3 };

/** The plan in lists of at most `batch` blocks of one kind: the leaves after their trunks, the lectern last. */
export function valeBatches(batch = 2048) {
  const by = new Map();
  for (const [k, id] of valeCells()) {
    const [x, y, z] = k.split(",").map(Number);
    if (!by.has(id)) by.set(id, []);
    by.get(id).push({ x, y, z });
  }
  const out = [];
  for (const id of [...by.keys()].sort((p, q) => (LATE[p] ?? 0) - (LATE[q] ?? 0) || (p < q ? -1 : 1))) {
    const cells = by.get(id);
    for (let i = 0; i < cells.length; i += batch) out.push({ id, cells: cells.slice(i, i + batch) });
  }
  return out;
}

/**
 * The boxes that empty the Vale before it is built over an older plan (each under 32768 blocks; top first): all of
 * it but the corner the tunnel ends in.
 */
export function valeClears() {
  const b = VALE.box;
  const edge = -33; // the tunnel's columns are all east of this, and north of its twin
  const parts = [
    { x0: b.x0, x1: edge - 1, z0: b.z0, z1: b.z1 },
    { x0: edge, x1: b.x1, z0: -edge + 1, z1: b.z1 },
  ];
  // and the few columns of the Vale's own inside that corner
  for (let x = edge; x <= b.x1; x++) {
    const z0 = Math.max(b.z0, x + VALE.near + 1);
    if (z0 <= -edge) parts.push({ x0: x, x1: x, z0, z1: -edge });
  }
  const out = [];
  for (let y = b.y1; y >= b.y0; y -= 4) for (const p of parts) out.push({ from: { x: p.x0, y: Math.max(b.y0, y - 3), z: p.z0 }, to: { x: p.x1, y, z: p.z1 } });
  return out;
}

/** The board's picture: the player's captures on the left, the clock, the band's on the right. */
export const valeRows = (home, away, ticks) => boardRows(home, away, ticks);

/** The lamps to change to turn one picture into another: lists of blocks by id. */
export function valeBoardChanges(before, after) {
  const by = new Map();
  for (let r = 0; r < BOARD.height; r++) {
    for (let c = 0; c < BOARD.width; c++) {
      const ch = after[r][c];
      if (before && before[r][c] === ch) continue;
      const id = BOARD_LIT[ch] ?? BOARD_OFF;
      if (!by.has(id)) by.set(id, []);
      by.get(id).push({ x: VALE_BOARD.x0 + c * VALE_BOARD.step, y: VALE_BOARD.top - r, z: VALE_BOARD.z });
    }
  }
  return [...by].map(([id, cells]) => ({ id, cells }));
}

// ---------------------------------------------------------------------------------------------------------------
// Finding the way: the band and the keeper cannot jump, so they walk round whatever stands on the ground.

let gridMade;
/** The Vale's floor as a grid of columns: `free[i]` is 1 where feet can stand and a body can pass. */
export function valeGrid() {
  if (gridMade) return gridMade;
  const b = VALE.box;
  const w = b.x1 - b.x0 + 1;
  const h = b.z1 - b.z0 + 1;
  const free = new Uint8Array(w * h);
  const cells = valeCells();
  const solid = (x, y, z) => {
    const id = cells.get(`${x},${y},${z}`);
    return id !== undefined && id !== LAMP;
  };
  for (let x = b.x0; x <= b.x1; x++) for (let z = b.z0; z <= b.z1; z++) free[(z - b.z0) * w + (x - b.x0)] = insideVale(x, z) && solid(x, -1, z) && !solid(x, 0, z) && !solid(x, 1, z) ? 1 : 0;
  gridMade = { x0: b.x0, z0: b.z0, w, h, free };
  return gridMade;
}

/** Whether the column a point is in can be stood on. */
export function freeAt(grid, x, z) {
  const i = Math.floor(x) - grid.x0;
  const j = Math.floor(z) - grid.z0;
  return i >= 0 && j >= 0 && i < grid.w && j < grid.h && grid.free[j * grid.w + i] === 1;
}

/** Whether a body `pad` wide each side can walk straight from one point to another. */
export function clearWay(grid, from, to, pad = 0.36) {
  const d = dist(from, to);
  const n = Math.max(1, Math.ceil(d / 0.3));
  for (let s = 0; s <= n; s++) {
    const x = from.x + ((to.x - from.x) * s) / n;
    const z = from.z + ((to.z - from.z) * s) / n;
    if (!freeAt(grid, x - pad, z - pad) || !freeAt(grid, x + pad, z - pad) || !freeAt(grid, x - pad, z + pad) || !freeAt(grid, x + pad, z + pad)) return false;
  }
  return true;
}

const STEPS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

/**
 * Where to walk now to get from `from` to `to`: `to` itself when the way is clear (`last` true), else the furthest
 * point of the shortest way round that can be walked straight to. A `to` that cannot be stood on (a flag's stand) is
 * come at from beside it.
 */
export function route(grid, from, to) {
  if (clearWay(grid, from, to)) return { x: to.x, z: to.z, last: true };
  const { w, h, free } = grid;
  const idx = (i, j) => j * w + i;
  const ok = (i, j) => i >= 0 && j >= 0 && i < w && j < h && free[idx(i, j)] === 1;
  const ti = Math.floor(to.x) - grid.x0;
  const tj = Math.floor(to.z) - grid.z0;
  let si = Math.floor(from.x) - grid.x0;
  let sj = Math.floor(from.z) - grid.z0;
  if (!ok(si, sj)) {
    // pushed into something's column: start from the nearest column beside it
    let best;
    for (const [di, dj] of STEPS) {
      if (!ok(si + di, sj + dj)) continue;
      const d = Math.hypot(si + di + 0.5 + grid.x0 - from.x, sj + dj + 0.5 + grid.z0 - from.z);
      if (!best || d < best.d) best = { i: si + di, j: sj + dj, d };
    }
    if (!best) return { x: to.x, z: to.z, last: true };
    si = best.i;
    sj = best.j;
  }
  const far = new Int16Array(w * h).fill(-1);
  const queue = [];
  if (ok(ti, tj)) {
    far[idx(ti, tj)] = 0;
    queue.push(ti, tj);
  } else {
    for (const [di, dj] of STEPS) {
      if (!ok(ti + di, tj + dj)) continue;
      far[idx(ti + di, tj + dj)] = 0;
      queue.push(ti + di, tj + dj);
    }
  }
  let found = far[idx(si, sj)] === 0;
  for (let q = 0; q < queue.length && !found; q += 2) {
    const i = queue[q];
    const j = queue[q + 1];
    const d = far[idx(i, j)];
    for (const [di, dj] of STEPS) {
      const ni = i + di;
      const nj = j + dj;
      if (!ok(ni, nj) || far[idx(ni, nj)] !== -1) continue;
      if (di !== 0 && dj !== 0 && (!ok(i + di, j) || !ok(i, j + dj))) continue; // no squeezing past a corner
      far[idx(ni, nj)] = d + 1;
      queue.push(ni, nj);
      if (ni === si && nj === sj) found = true;
    }
  }
  if (!found) return { x: to.x, z: to.z, last: true };
  // walk it from here, and aim at the furthest point of it in plain sight
  let i = si;
  let j = sj;
  let aim;
  for (let n = 0; n < 60 && far[idx(i, j)] > 0; n++) {
    const d = far[idx(i, j)];
    let next;
    for (const [di, dj] of STEPS) {
      const ni = i + di;
      const nj = j + dj;
      if (!ok(ni, nj) || far[idx(ni, nj)] !== d - 1) continue;
      if (di !== 0 && dj !== 0 && (!ok(i + di, j) || !ok(i, j + dj))) continue;
      next = [ni, nj];
      break;
    }
    if (!next) break;
    [i, j] = next;
    const p = { x: i + 0.5 + grid.x0, z: j + 0.5 + grid.z0 };
    if (aim && !clearWay(grid, from, p)) break;
    aim = p;
  }
  if (!aim) return { x: to.x, z: to.z, last: true };
  return { x: aim.x, z: aim.z, last: false };
}

// ---------------------------------------------------------------------------------------------------------------
// The game: the player and a keeper against a band of three. Take their flag home; keep them from yours.

/** The numbers of the game. Times are ticks, speeds blocks a tick, distances blocks. */
export const CTF = {
  need: 3, // captures to win
  clock: 6000, // five minutes
  extra: 2400, // level at the end: this much longer, and the next capture wins
  tag: 1.4, // a lunge that passes this near has tagged
  touch: 1.3, // the player tags by touch: this near one of the band on the player's ground
  grab: 1.9, // this near a flag on its stand, it is taken
  score: 3.2, // this near your own stand with their flag, it is captured
  back: 3.2, // someone tagged is back in the game this near their own stand
  count: 60, // the count before play starts
  // the player's own keeper: how it runs, how near the flag someone comes before it minds them, where it waits, and
  // how it lunges (see BANDS; wild: how far off true, in radians either way, a lunge may go)
  keeper: { speed: 0.17, accel: 0.04, range: 17, go: 6, post: 86, from: 5, tell: 8, dash: 0.34, dashT: 12, recover: 50, lead: 0.8, wild: 0.5 },
  guardRing: 7.4, // how far from its flag the guard keeps, between it and whoever comes
  roverLine: 115, // how far along the rover waits, on its own side of the brook
  lanes: [-24, 0, 24], // the ways a runner comes: how far to the side it crosses the brook
  laneIn: 100, // ... and how far along it has come when it turns for the flag
  watch: 96, // a player this far along is coming: the guard squares up
};

/**
 * The bands, easiest first. speed, accel: how they run (a player sprints at 0.28, and at 0.24 with a flag): none of
 * them outruns a player, so they tag by the LUNGE. Whoever guards, once the one it may tag is within `from` blocks,
 * crouches for `tell` ticks facing the line it has chosen, then goes straight down that line for `dashT` ticks at
 * `dash` a tick, and then stands `recover` ticks out of breath. The line is set as it crouches: at where the other
 * will be if they run on as they are (`lead`: 0 where they are now, 1 just where they would be). So a change of
 * course once it crouches and the lunge goes by, and the way is open while it gets its breath. react: how many ticks old their idea of where
 * the player is. rest: a runner's wait between tries. dodge: how far (blocks) a runner swerves round a defender in
 * its way, and whether it steps out of a lunge at all. roam: how far from itself the rover will leave the brook for
 * a player without the flag. raid: whether the rover comes for the flag too while the
 * player stays home (after this many ticks).
 */
export const BANDS = [
  { id: "rookie", name: "Rookie", squad: "the Rookies", speed: 0.17, accel: 0.03, react: 14, from: 5, tell: 14, dash: 0.3, dashT: 12, recover: 60, lead: 0.3, roam: 8, rest: 260, dodge: 2, raid: 0, trophy: "minecraft:waxed_copper", medal: "bronze" },
  { id: "pro", name: "Pro", squad: "the Pros", speed: 0.2, accel: 0.04, react: 8, from: 6, tell: 9, dash: 0.37, dashT: 12, recover: 40, lead: 0.85, roam: 14, rest: 160, dodge: 3, raid: 0, trophy: "minecraft:iron_block", medal: "silver" },
  { id: "allstar", name: "All-Star", squad: "the All-Stars", speed: 0.23, accel: 0.055, react: 4, from: 6, tell: 7, dash: 0.4, dashT: 12, recover: 26, lead: 1, roam: 60, rest: 90, dodge: 4, raid: 200, trophy: "minecraft:gold_block", medal: "gold" },
];
export const bandById = (id) => BANDS.find((t) => t.id === id);
/** The bands a player may play: the first, and each one after a band they have beaten. */
export function openBands(won = []) {
  return BANDS.filter((t, i) => i === 0 || won.includes(BANDS[i - 1].id));
}
/** The best band beaten, or undefined. */
export function bestBand(won = []) {
  return [...BANDS].reverse().find((t) => won.includes(t.id));
}

/** The band's three, by what each does. */
export const ROLES = ["guard", "rover", "runner"];
/** Where each of the band starts, and the keeper. */
export const POSTS = { guard: pt(126, 0), rover: pt(CTF.roverLine, 0), runner: pt(114, 12), keeper: pt(CTF.keeper.post, 0), player: pt(80, 0) };
/** The poses used here (the athlete's zoocraft:pose): standing, running, cheering, and hands up when tagged. */
export const FPOSE = { stand: 0, run: 1, reach: 5, cheer: 7, ready: 10 };

const unit = (from, to) => {
  const d = dist(from, to);
  return d > 1e-6 ? { x: (to.x - from.x) / d, z: (to.z - from.z) / d } : { x: 0, z: 0 };
};
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** A point kept on the band's own side of the brook: the guard and the rover do not cross it after anybody. */
export function ownSide(p) {
  const k = ac(p);
  return k.a >= VALE.mid + 2.5 ? p : pt(VALE.mid + 2.5, k.c);
}

/** A point kept on the player's side of it: the keeper does not cross either. */
export function homeSide(p) {
  const k = ac(p);
  return k.a <= VALE.mid - 2.5 ? p : pt(VALE.mid - 2.5, k.c);
}

/**
 * The lunge of one who guards. `l` is its own note ({} at first), `prey` whoever it may tag now ({ x, z, vx, vz }, or
 * undefined), `cfg` its numbers (from, tell, dash, dashT, recover, lead), `base` what it does otherwise, `keep` its
 * side of the brook. Returns its order (state "tell", "dash" or "rest" while lunging) and the note.
 */
export function lungeOf(me, l0, prey, cfg, now, base, keep = (p) => p, rand = Math.random) {
  let l = l0 ?? {};
  if (l.phase === "tell") {
    if (now < l.until) return { order: { go: undefined, speed: 0, state: "tell", face: l.dir }, l };
    l = { phase: "dash", until: now + cfg.dashT, since: now, dir: l.dir };
  }
  if (l.phase === "dash") {
    if (now < l.until) return { order: { go: keep({ x: me.x + l.dir.x * 3, z: me.z + l.dir.z * 3 }), speed: cfg.dash, accel: cfg.dash, state: "dash" }, l };
    l = { phase: "rest", until: now + cfg.recover, since: now };
  }
  if (l.phase === "rest") {
    if (now < l.until) return { order: { go: undefined, speed: 0, state: "rest" }, l };
    l = {};
  }
  if (prey && dist(me, prey) <= cfg.from) {
    // its line is set as it crouches: where they will be when it gets there, as far as it reads them
    let at = prey;
    for (let i = 0; i < 3; i++) {
      const t = (cfg.tell + Math.min(cfg.dashT, dist(me, at) / cfg.dash)) * cfg.lead;
      at = { x: prey.x + (prey.vx ?? 0) * t, z: prey.z + (prey.vz ?? 0) * t };
    }
    let dir = unit(me, at);
    if (!dir.x && !dir.z) dir = unit(me, prey);
    if (!dir.x && !dir.z) return { order: base, l };
    if (cfg.wild) {
      // not always true
      const turn = (rand() * 2 - 1) * cfg.wild;
      dir = { x: dir.x * Math.cos(turn) - dir.z * Math.sin(turn), z: dir.x * Math.sin(turn) + dir.z * Math.cos(turn) };
    }
    l = { phase: "tell", until: now + cfg.tell, since: now, dir };
    return { order: { go: undefined, speed: 0, state: "tell", face: dir }, l };
  }
  return { order: base, l };
}

/** Where someone running at `v` will be in `ticks` (no further than `max` blocks on). */
function ahead(p, v, ticks, max = 8) {
  const d = Math.hypot(v.x, v.z) * ticks;
  const f = d > max ? max / d : 1;
  return { x: p.x + v.x * ticks * f, z: p.z + v.z * ticks * f };
}

// One of the band going for the player's flag: `mem` is its own notes.
function raider(me, mem, s, tier, rand) {
  const m = { ...mem };
  if (!m.phase) Object.assign(m, { phase: "rest", until: s.now + (m.first ?? tier.rest) });
  if (m.phase === "rest") {
    if (s.now < m.until) return { order: { go: pt(CTF.roverLine + 4, m.lane ?? 12), speed: tier.speed * 0.6 }, mem: m };
    m.phase = "go";
    m.lane = CTF.lanes[Math.floor(rand() * CTF.lanes.length)] + Math.round((rand() - 0.5) * 8);
  }
  const at = ac(me);
  if (m.phase === "go") {
    if (me.has) m.phase = "back";
    else if (!s.flags.home) {
      // someone else has it: nothing to take
      m.phase = "rest";
      m.until = s.now + tier.rest;
      return { order: { go: pt(CTF.roverLine + 4, m.lane), speed: tier.speed }, mem: m };
    }
  }
  // on the player's ground: out of the keeper's lunge, and round whoever is in the way
  const evade = (go) => {
    if (tier.dodge <= 0 || sideOf(me) === "away") return go;
    const kl = s.kl;
    if (kl && (kl.phase === "tell" || kl.phase === "dash") && s.now - kl.since >= tier.react && dist(me, s.keeper) < 8) {
      // a step across its line, to the side the way on lies
      const line = kl.dir ?? unit(s.keeper, me);
      const to = unit(me, go);
      const side = -line.z * to.x + line.x * to.z >= 0 ? 1 : -1;
      return { x: me.x - line.z * side * 4 + line.x, z: me.z + line.x * side * 4 + line.z };
    }
    for (const foe of [s.player.out ? undefined : s.player, s.keeper]) {
      if (!foe) continue;
      const d = dist(me, foe);
      if (d > 6.5 || d < 0.01) continue;
      const to = unit(me, go);
      const tf = unit(me, foe);
      if (to.x * tf.x + to.z * tf.z < 0.3) continue; // not in the way
      const left = to.x * tf.z - to.z * tf.x > 0 ? -1 : 1; // the side they are not on
      return { x: me.x + to.x * 3 - to.z * left * tier.dodge, z: me.z + to.z * 3 + to.x * left * tier.dodge };
    }
    return go;
  };
  if (m.phase === "go") {
    const go = at.a > CTF.laneIn + 1 ? pt(CTF.laneIn, m.lane) : STAND.home;
    return { order: { go: evade(go), speed: tier.speed }, mem: m };
  }
  // back: home with the flag, by the side the player is not on
  if (!me.has) {
    m.phase = "rest";
    m.until = s.now + tier.rest;
    return { order: { go: pt(CTF.roverLine + 4, m.lane ?? 12), speed: tier.speed }, mem: m };
  }
  if (m.exit === undefined) m.exit = ac(s.player).c > at.c ? -1 : 1;
  const exit = pt(VALE.mid, clamp(at.c + m.exit * 14, -34, 34));
  const go = at.a < VALE.mid - 2 && tier.dodge > 0 && !s.player.out && dist(me, s.player) < 12 ? exit : STAND.away;
  return { order: { go: evade(go), speed: tier.speed }, mem: m };
}

/**
 * What the band and the keeper do this tick.
 *   s.now      the tick
 *   s.men      [{ x, z, vx, vz, out, has }] the guard, the rover, the runner (out: tagged, on the way home; has: carries the player's flag)
 *   s.keeper   { x, z }
 *   s.player   { x, z, vx, vz, out, has }
 *   s.seen     { x, z } where the band thinks the player is (a little old)
 *   s.flags    { home, away } whether each flag is on its stand
 *   s.mem      what was returned last time
 * Returns orders [{ go, speed }] for the three, `keeper` the same, and `mem`.
 */
export function flagPlan(s, tier, rand = Math.random) {
  const mem = { guard: {}, rover: {}, runner: {}, lunge: [{}, {}], keeper: {}, homeFor: 0, ...s.mem };
  s = { ...s, kl: mem.keeper }; // the keeper's lunge as the band saw it last
  const p = s.player;
  const seen = s.seen ?? p;
  const v = { x: p.vx ?? 0, z: p.vz ?? 0 };
  const lead = (me, k = 1) => ahead(seen, v, Math.min(tier.lead * k, dist(me, seen) / tier.speed));
  const pSide = sideOf(p);
  mem.homeFor = pSide === "home" ? mem.homeFor + 1 : 0;
  const orders = [];
  // whom the band may tag: the player on the band's ground (nobody lunges at someone standing in the brook)
  const prey = !p.out && pSide === "away" ? { x: p.x, z: p.z, vx: v.x, vz: v.z } : undefined;
  const lunges = [...mem.lunge];
  const guards = (n, me, base) => {
    const r = me.out ? { order: base, l: {} } : lungeOf(me, lunges[n], prey && sideOf(me) !== "home" ? prey : undefined, tier, s.now, base, ownSide, rand);
    lunges[n] = r.l;
    orders.push(r.order);
  };

  // --- the guard
  {
    const me = s.men[0];
    let go;
    if (me.out) go = STAND.away;
    else if (p.out) go = POSTS.guard;
    else if (p.has && pSide !== "home") go = ownSide(lead(me, 1.5));
    else if (sideOf(seen) === "home" && ac(seen).a < CTF.watch) go = POSTS.guard;
    else if (dist(seen, STAND.away) < VALE.fort.out + 0.5) go = ownSide(lead(me));
    else {
      const u = unit(STAND.away, seen);
      go = { x: STAND.away.x + u.x * CTF.guardRing, z: STAND.away.z + u.z * CTF.guardRing };
    }
    guards(0, me, { go, speed: tier.speed });
  }

  // --- the rover: the brook's watch, and with the best band a second raider while the player stays home
  {
    const me = s.men[1];
    let raid = mem.rover.raid === true;
    if (!raid && tier.raid && !me.out && mem.homeFor >= tier.raid && s.flags.home && !p.has) {
      raid = true;
      mem.rover = { raid: true, phase: "go", lane: CTF.lanes[Math.floor(rand() * CTF.lanes.length)] };
    }
    if (raid && (me.out || (!me.has && (pSide === "away" || p.has || mem.rover.phase === "rest")))) {
      raid = false;
      mem.rover = {};
    }
    if (raid) {
      const r = raider(me, mem.rover, s, tier, rand);
      mem.rover = { ...r.mem, raid: true };
      lunges[1] = {};
      orders.push(r.order);
    } else {
      let go;
      if (me.out) go = STAND.away;
      else if (!p.out && pSide !== "home" && (p.has || (sideOf(seen) === "away" && dist(me, seen) <= tier.roam))) go = ownSide(lead(me, p.has ? 1.5 : 1));
      else go = pt(CTF.roverLine, clamp(ac(seen).c, -32, 32));
      guards(1, me, { go, speed: tier.speed });
    }
  }

  // --- the runner
  {
    const me = s.men[2];
    if (me.out) {
      mem.runner = {};
      orders.push({ go: STAND.away, speed: tier.speed });
    } else {
      const r = raider(me, mem.runner, s, tier, rand);
      mem.runner = r.mem;
      orders.push(r.order);
    }
  }

  // --- the player's keeper: whoever of the band is on the player's ground, the one with the flag first
  let keeper;
  {
    const me = s.keeper;
    const k = CTF.keeper;
    let foe;
    for (const m of s.men) {
      if (m.out || sideOf(m) !== "home") continue;
      if (!foe || (m.has && !foe.has) || (m.has === foe.has && dist(m, STAND.home) < dist(foe, STAND.home))) foe = m;
    }
    let go = POSTS.keeper;
    if (foe && (foe.has || dist(foe, STAND.home) <= k.range)) {
      if (foe.has || dist(me, foe) <= k.go) go = { x: foe.x, z: foe.z };
      else {
        const u = unit(STAND.home, foe);
        go = { x: STAND.home.x + u.x * CTF.guardRing, z: STAND.home.z + u.z * CTF.guardRing };
      }
    }
    const r = lungeOf(me, mem.keeper, foe && sideOf(foe) === "home" ? foe : undefined, k, s.now, { go, speed: k.speed }, homeSide, rand);
    mem.keeper = r.l;
    keeper = r.order;
  }
  mem.lunge = lunges;
  return { orders, keeper, mem };
}

/**
 * Who is tagged this tick. The band tags the player only by a lunge: `player` is true when the guard or the rover, in
 * its rush (s.mem: what flagPlan returned last, by which they moved to where they are), has the player on the band's
 * ground. One merely standing or walking by tags nobody, so every tag is one that was shown first. `men` are the
 * band's own tagged on the player's ground, each { n, by }: by the player's touch, or by the keeper's rush.
 */
export function tagsOf(s) {
  const p = s.player;
  const out = { player: false, men: [] };
  const pSide = sideOf(p);
  const rush = (l) => l?.phase === "dash";
  s.men.forEach((m, n) => {
    if (m.out) return;
    const side = sideOf(m);
    if (!p.out && pSide === "away" && side !== "home" && n < 2 && rush(s.mem?.lunge?.[n]) && dist(m, p) <= CTF.tag) out.player = true;
    else if (!p.out && side === "home" && pSide !== "away" && dist(m, p) <= CTF.touch) out.men.push({ n, by: "player" });
    else if (side === "home" && rush(s.mem?.keeper) && dist(m, s.keeper) <= CTF.tag) out.men.push({ n, by: "keeper" });
  });
  return out;
}

/** Who leads: "home", "away" or undefined when level. */
export const ahead2 = (home, away) => (home > away ? "home" : away > home ? "away" : undefined);
