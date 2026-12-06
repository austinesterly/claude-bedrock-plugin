// Dodgeball in the Sports dimension (0.1.409; pure): the Crucible at the end of the red tunnel, a glass court over a
// pool of lava (Don L.: "I invented Lava Dodgeball last week. It worked great for about four seconds."), its board,
// the rules of a game against a squad of three, and how a rival of that squad thinks. Austin, 6 Dec: "plenty of tunnels
// that lead to games like basketball, dodgeball ..." and "I want these sports to be clean, smooth, and the spaces you
// play to be unique and cool". Measured as the clubhouse is (sports/hubRules.js): from the middle of the hall's floor,
// y 0 where feet stand; a block's column x covers x to x + 1.
import { BOARD, boardRows } from "./basketballRules.js";

/** The Crucible's plan: raise it when the plan changes, and it is built again. */
export const PIT_V = 1;

export const DODGE_ITEM = "zoocraft:dodgeball";

const STONE = "minecraft:blackstone";
const BRICK = "minecraft:polished_blackstone_bricks";
const POLISH = "minecraft:polished_blackstone";
const GILD = "minecraft:gilded_blackstone";
const PILLAR = "minecraft:polished_basalt";
const GLASS = "minecraft:glass";
const LINE = "minecraft:white_stained_glass";
const MID = "minecraft:red_stained_glass";
const WINDOW = "minecraft:orange_stained_glass";
const LAVA = "minecraft:lava";
const BARRIER = "minecraft:barrier";
const GLOW = "minecraft:shroomlight";
const BOARD_OFF = "minecraft:black_concrete";

/** The Crucible's measures, in block columns unless said. */
export const PIT = {
  box: { x0: -70, x1: -35, z0: -18, z1: 18, y0: -3, y1: 15 }, // everything it is
  court: { x0: -65, x1: -40, z0: -7, z1: 7 }, // the glass floor (the lines are its outermost blocks)
  cage: { x0: -66, x1: -39, z0: -8, z1: 8, top: 9 }, // the low wall round the court, and the unseen wall over it
  gate: { x: -39, z0: -1, z1: 1, high: 3 }, // the way in through the low wall
  line: -52, // the middle of the red line (a point): the player's half is east of it, the squad's west
  strip: 1, // the red line reaches this far either side of its middle; each side may stand on its own half of it
  mid: { x: -52, z: 0.5 }, // the middle of the court
  wallTop: 14,
  roof: 15,
  rows: 3, // steps of seats along each side
  table: { x: -37, y: 0, z: 3 }, // the scorer's table: a lectern by the way in
  sign: { x: -37, y: 0, z: 4, turn: 12 },
};

/** The area of columns to load to build the Crucible or play in it. */
export function pitArea() {
  return { from: { x: PIT.box.x0 - 1, z: PIT.box.z0 - 1 }, to: { x: PIT.box.x1 + 1, z: PIT.box.z1 + 1 } };
}

/** Whether a point is inside the cage: where a ball or a player in a game belongs. */
export function inCourt(p, slack = 0) {
  const c = PIT.cage;
  return p.x > c.x0 + 1 - slack && p.x < c.x1 + slack && p.z > c.z0 + 1 - slack && p.z < c.z1 + slack;
}

/** Whether a point is anywhere in the Crucible. */
export function inPit(p) {
  const b = PIT.box;
  return p.x >= b.x0 && p.x <= b.x1 + 1 && p.z >= b.z0 && p.z <= b.z1 + 1 && p.y >= b.y0 - 2 && p.y <= b.y1 + 4;
}

/** A point held inside the cage, `pad` in from its walls. */
export function intoCourt(p, pad = 0.6) {
  const c = PIT.cage;
  return { x: Math.min(c.x1 - pad, Math.max(c.x0 + 1 + pad, p.x)), y: p.y, z: Math.min(c.z1 - pad, Math.max(c.z0 + 1 + pad, p.z)) };
}

/** Whose half a point is in: "home" (the player's, east) or "away" (the squad's). */
export const sideOf = (p) => (p.x >= PIT.line ? "home" : "away");

/** The flame on the west wall, top row first: r red, o orange, y yellow, w white hot. */
export const FLAME = [
  ".......r.......",
  "......rr.......",
  ".....rror..r...",
  "..r..rooor.rr..",
  "..rr.rooyorrr..",
  ".rrorrooyyorr..",
  ".rooroyyyyoor..",
  ".rooyyywwyyor..",
  "..royywwwyor...",
];
const FLAME_BLOCKS = { r: "minecraft:red_concrete", o: "minecraft:orange_concrete", y: "minecraft:yellow_concrete", w: "minecraft:ochre_froglight" };

/** The board on the west wall: its wall's column x, the column z of its leftmost lamp as its readers see it, the step to the next. */
export const PIT_BOARD = { x: -69, z0: 15, step: -1, top: 14 };
const BOARD_LIT = { h: "minecraft:shroomlight", a: "minecraft:sea_lantern", c: "minecraft:ochre_froglight", ".": BOARD_OFF };

const stepOf = (z) => (Math.abs(z) >= 15 ? 3 : Math.abs(z) >= 13 ? 2 : Math.abs(z) >= 11 ? 1 : 0); // a seat row's height
const windowAt = (x) => ((-x) % 5 + 5) % 5 === 3; // a window of lava in a side wall

/**
 * Every block of the Crucible: a Map of "x,y,z" to the block's id. Air is left out: built over an older plan it is
 * cleared first. Every lava block is shut in on all six sides by stone or glass, so none flows and none lights a fire.
 */
export function pitCells() {
  const m = new Map();
  const put = (x, y, z, id) => m.set(`${x},${y},${z}`, id);
  const { box, court, cage, gate } = PIT;
  for (let x = box.x0; x <= box.x1; x++) {
    for (let z = box.z0; z <= box.z1; z++) {
      const az = Math.abs(z);
      if (x === box.x1 && az <= 3) {
        // the tunnel's last columns are the clubhouse's (its doorway, up to its roof at y 5): the wall goes on over it
        for (let y = 6; y <= PIT.wallTop; y++) put(x, y, z, BRICK);
        put(x, PIT.roof, z, STONE);
        continue;
      }
      put(x, PIT.roof, z, (x + 52) % 6 === 0 && z % 6 === 0 ? GLOW : STONE);
      const inCourtCol = x >= court.x0 && x <= court.x1 && z >= court.z0 && z <= court.z1;
      const onCage = (x === cage.x0 || x === cage.x1 || z === cage.z0 || z === cage.z1) && x >= cage.x0 && x <= cage.x1 && z >= cage.z0 && z <= cage.z1;
      // the outer shell: the west wall two thick, the east one thick, the sides three (a face, the lava, a back)
      if (x === box.x0 || az === 18) {
        for (let y = -1; y < PIT.roof; y++) put(x, y, z, STONE);
        continue;
      }
      if (az === 17) {
        for (let y = -1; y < PIT.roof; y++) put(x, y, z, windowAt(x) && x > box.x0 + 1 && x < box.x1 && y >= 1 && y <= 8 ? LAVA : STONE);
        continue;
      }
      if (az === 16 || x === box.x0 + 1 || x === box.x1) {
        for (let y = -1; y < PIT.roof; y++) {
          let id = BRICK;
          if (y <= 0 || y === PIT.wallTop) id = POLISH;
          else if (az === 16 && windowAt(x) && x > box.x0 + 1 && x < box.x1 && y <= 8) id = WINDOW;
          else if (az === 16 && windowAt(x + 2) && y <= 9) id = PILLAR;
          else if (y === 9) id = GILD;
          put(x, y, z, id);
        }
        continue;
      }
      // the court: glass over lava over stone
      if (inCourtCol) {
        put(x, -3, z, STONE);
        put(x, -2, z, LAVA);
        let glass = GLASS;
        if (x === court.x0 || x === court.x1 || z === court.z0 || z === court.z1) glass = LINE;
        if (x === PIT.line - 1 || x === PIT.line) glass = MID;
        put(x, -1, z, glass);
        put(x, cage.top, z, BARRIER);
        continue;
      }
      if (onCage) {
        // the basin's rim, the low wall on it, the unseen wall over that
        for (let y = -3; y <= -1; y++) put(x, y, z, POLISH);
        const inGate = x === gate.x && z >= gate.z0 && z <= gate.z1;
        const corner = (x === cage.x0 || x === cage.x1) && (z === cage.z0 || z === cage.z1);
        if (!inGate) put(x, 0, z, corner || (x + z) % 3 === 0 ? GILD : POLISH);
        for (let y = inGate ? gate.high : 1; y < cage.top; y++) put(x, y, z, BARRIER);
        put(x, cage.top, z, BARRIER);
        continue;
      }
      // the floor round the court, and the seats along its sides
      put(x, -1, z, BRICK);
      const r = x >= cage.x0 && x <= cage.x1 ? stepOf(z) : 0;
      for (let y = 0; y < r; y++) put(x, y, z, y === r - 1 ? (r % 2 ? "minecraft:red_nether_brick" : "minecraft:nether_brick") : STONE);
    }
  }
  // the flame and the board on the west wall's face
  const wx = box.x0 + 1;
  for (let row = 0; row < FLAME.length; row++) {
    for (let c = 0; c < FLAME[row].length; c++) {
      const id = FLAME_BLOCKS[FLAME[row][c]];
      if (id) put(wx, 9 - row, 7 - c, id);
    }
  }
  for (let c = 0; c < BOARD.width; c++) for (let row = 0; row < BOARD.height; row++) put(PIT_BOARD.x, PIT_BOARD.top - row, PIT_BOARD.z0 + c * PIT_BOARD.step, BOARD_OFF);
  put(PIT.table.x, PIT.table.y, PIT.table.z, "minecraft:lectern");
  return m;
}

/**
 * The plan in lists of at most `batch` blocks of one kind: everything that shuts the lava in first, the lava after it,
 * the lectern last.
 */
export function pitBatches(batch = 2048) {
  const by = new Map();
  for (const [k, id] of pitCells()) {
    const [x, y, z] = k.split(",").map(Number);
    if (!by.has(id)) by.set(id, []);
    by.get(id).push({ x, y, z });
  }
  const late = (id) => (id === LAVA ? 1 : id === "minecraft:lectern" ? 2 : 0);
  const out = [];
  for (const id of [...by.keys()].sort((a, b) => late(a) - late(b) || (a < b ? -1 : 1))) {
    const cells = by.get(id);
    for (let i = 0; i < cells.length; i += batch) out.push({ id, cells: cells.slice(i, i + batch) });
  }
  return out;
}

/** The boxes that empty the Crucible before it is built over an older plan (each under 32768 blocks; top first, so no lava is ever left open above air). */
export function pitClears() {
  const b = PIT.box;
  const out = [];
  for (let y = b.y1; y >= b.y0; y -= 8) out.push({ from: { x: b.x0, y: Math.max(b.y0, y - 7), z: b.z0 }, to: { x: b.x1 - 1, y, z: b.z1 } });
  return out;
}

/** The board's picture: lives on the left, the clock, rivals still in on the right (basketballRules.boardRows). */
export const pitRows = (lives, rivals, ticks) => boardRows(lives, rivals, ticks);

/** The lamps to change to turn one picture into another: lists of blocks by id. */
export function pitBoardChanges(before, after) {
  const by = new Map();
  for (let r = 0; r < BOARD.height; r++) {
    for (let c = 0; c < BOARD.width; c++) {
      const ch = after[r][c];
      if (before && before[r][c] === ch) continue;
      const id = BOARD_LIT[ch] ?? BOARD_OFF;
      if (!by.has(id)) by.set(id, []);
      by.get(id).push({ x: PIT_BOARD.x, y: PIT_BOARD.top - r, z: PIT_BOARD.z0 + c * PIT_BOARD.step });
    }
  }
  return [...by].map(([id, cells]) => ({ id, cells }));
}

// ---------------------------------------------------------------------------------------------------------------
// The game: the player against a squad of three, each on their own half. A thrown ball that reaches someone before
// it touches anything puts a rival out, or costs the player a life.

/** The numbers of the game. Times are ticks, speeds blocks a tick. */
export const DODGE = {
  length: 3600, // three minutes
  lives: 3,
  squad: 3,
  balls: 5,
  pick: 1.3, // how near a ball lying still is picked up
  reach: 2.2, // ... and how far off the floor at most
  again: 8, // a thrower can't pick their own ball up again sooner than this
  throw: 0.8, // the speed of the player's throw
  loft: 0.05, // ... and the lift added to it so it carries
  hit: 0.5, // a ball this near the middle of a body (sideways) has hit it
  tall: 1.85, // ... if no higher than this over its feet
  duck: 1.45, // ... or this, for a player who is sneaking
  catchFor: 10, // a player who began to sneak no longer ago than this, empty handed and facing the ball, catches it
  catchCone: 75, // ... facing it within this many degrees
  cross: 0.3, // a player's feet this far past the middle of the red line are over it
  over: 12, // a player this long over the red line loses a life
  safe: 40, // after losing a life nothing can hit the player for this long
  tip: 60, // the count before the start
  away: 100, // a player this long out of the cage has walked off the game
};

/**
 * The squads, easiest first. speed and accel: how they run. react: ticks before one answers a ball coming at it;
 * notice: the chance it sees that ball at all. windup: ticks it stands still before a throw (the moment to hit it).
 * throw: its ball's speed; lead: how well it aims where a runner is going (1 is exactly); spread: how wild it is, as a
 * part of the distance. every: ticks between the squad's throws. catches: the chance it holds a ball it saw coming.
 * sway: how far it weaves. back: how far behind the red line it throws from. wary: it leaves a ball lying that is
 * within this of a player who has one in hand.
 */
export const SQUADS = [
  { id: "rookie", name: "Rookie", squad: "the Rookies", speed: 0.15, accel: 0.03, react: 8, notice: 0.5, windup: 26, throw: 0.5, lead: 0.3, spread: 0.07, every: 70, catches: 0, sway: 1.5, back: 1, wary: 0, trophy: "minecraft:waxed_copper", medal: "bronze" },
  { id: "pro", name: "Pro", squad: "the Pros", speed: 0.2, accel: 0.04, react: 5, notice: 0.75, windup: 20, throw: 0.62, lead: 0.7, spread: 0.045, every: 45, catches: 0.06, sway: 2.2, back: 2.5, wary: 3.5, trophy: "minecraft:iron_block", medal: "silver" },
  { id: "allstar", name: "All-Star", squad: "the All-Stars", speed: 0.24, accel: 0.055, react: 3, notice: 0.9, windup: 15, throw: 0.75, lead: 1, spread: 0.028, every: 28, catches: 0.14, sway: 3, back: 4, wary: 5, trophy: "minecraft:gold_block", medal: "gold" },
];
export const squadById = (id) => SQUADS.find((t) => t.id === id);

/** The squads a player may take on: each one beaten opens the next. */
export function openSquads(won = []) {
  const out = [];
  for (const t of SQUADS) {
    out.push(t);
    if (!won.includes(t.id)) break;
  }
  return out;
}

/** The best squad of a list of beaten ones (its trophy stands on the clubhouse's plinth), or undefined. */
export function bestSquad(won = []) {
  let best;
  for (const t of SQUADS) if (won.includes(t.id)) best = t;
  return best;
}

/**
 * Where things start: two balls at the player's end, two at the squad's, and one on the middle of the red line for
 * whoever dares; the player and the squad at their back lines.
 */
export const START = {
  balls: [
    { x: -43.5, y: 0, z: -2.5 },
    { x: -43.5, y: 0, z: 3.5 },
    { x: PIT.line, y: 0, z: 0.5 },
    { x: -61.5, y: 0, z: -2.5 },
    { x: -61.5, y: 0, z: 3.5 },
  ],
  player: { x: -41.5, y: 0, z: 0.5, ry: 90 },
  squad: [-3.5, 0.5, 4.5].map((z) => ({ x: -63.5, y: 0, z, ry: -90 })),
  lanes: [-4, 0.5, 5],
};

/** Where the squad may stand: its half, up to its own side of the red line (from there a ball on the middle is in reach). */
export const AWAY_BOX = { x0: PIT.cage.x0 + 1.6, x1: PIT.line - 0.7, z0: PIT.cage.z0 + 1.6, z1: PIT.cage.z1 - 0.6 };

/** Who is ahead when the clock runs out: lives against rivals still in. "tie": the next hit wins. */
export function ahead(lives, rivals) {
  return lives > rivals ? "home" : rivals > lives ? "away" : "tie";
}

/**
 * Whether a ball's move from `a` to `b` (its middle) passes through a body standing at `feet`: within `r` of its
 * middle sideways and between its feet and `tall` over them. The move is walked in short steps, so a fast ball is
 * not missed.
 */
export function strikes(a, b, feet, r = DODGE.hit, tall = DODGE.tall) {
  const far = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
  const n = Math.max(1, Math.ceil(far / 0.2));
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    const x = a.x + (b.x - a.x) * f;
    const y = a.y + (b.y - a.y) * f;
    const z = a.z + (b.z - a.z) * f;
    if (Math.hypot(x - feet.x, z - feet.z) <= r && y >= feet.y - 0.2 && y <= feet.y + tall) return true;
  }
  return false;
}

/**
 * Whether a ball flying as it is will come to a body standing still at `feet`, and when: the number of ticks, or
 * undefined. `g` is the ball's fall.
 */
export function threatIn(ball, feet, g, within = 30, r = 0.8) {
  for (let t = 1; t <= within; t++) {
    const x = ball.x + ball.vx * t;
    const z = ball.z + ball.vz * t;
    const y = ball.y + ball.vy * t - (g * t * (t - 1)) / 2;
    if (y < feet.y - 0.3) return undefined; // it has come down short
    if (Math.hypot(x - feet.x, z - feet.z) <= r && y <= feet.y + 2.1) return t;
  }
  return undefined;
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const held = (p, box) => ({ x: Math.min(box.x1, Math.max(box.x0, p.x)), z: Math.min(box.z1, Math.max(box.z0, p.z)) });

/** The poses a squad member's body holds (sports/athleteRules.js POSE, and the three added for a thrown game). */
export const DPOSE = { stand: 0, run: 1, cheer: 7, carry: 8, windup: 9, ready: 10 };

/**
 * What one of the squad wants this tick.
 *   s.now      the tick
 *   s.me       { x, y, z }                 its feet
 *   s.has      it holds a ball
 *   s.lane     the z it keeps to when it has nothing better to do, s.phase a number that sets its sway apart
 *   s.foe      { x, y, z, vx, vz, has }    the player, and whether they hold a ball
 *   s.balls    [{ id, x, y, z, vx, vy, vz, live, by }]   the balls in the air or on the floor
 *   s.mates    [{ x, z, going }]           the others still in: where, and the ball each is going for
 *   s.mayThrow it is this one's turn to throw: nobody of the squad is winding up, and it has held its ball longest
 *   s.box      where it may stand, s.g a ball's fall, s.pick and s.reach how near and how low a ball is picked up
 *   s.mem      what it remembers between ticks (returned, changed, as mem)
 * Returns { go, speed, accel, face, act, pose, mem }: act is "throw", { grab: id } or undefined.
 */
export function dodgerThink(s, tier, rand = Math.random) {
  const mem = { ...s.mem };
  const { me, foe, box } = s;
  const out = { go: undefined, speed: tier.speed, accel: undefined, face: foe, act: undefined, pose: s.has ? DPOSE.ready : DPOSE.stand, mem };
  mem.going = undefined;
  // --- committed to a throw: nothing moves it now (the moment to hit it)
  if (s.has && mem.wind !== undefined) {
    out.pose = DPOSE.windup;
    if (s.now >= mem.wind) {
      out.act = "throw";
      mem.wind = undefined;
      mem.next = s.now + 20;
    }
    return out;
  }
  mem.wind = undefined;
  // --- a ball coming at it: seen or not (once for each ball), and after a moment a step out of its way
  let threat;
  for (const b of s.balls) {
    if (!b.live || b.by !== "home") continue;
    const t = threatIn(b, me, s.g);
    if (t !== undefined && (!threat || t < threat.t)) threat = { b, t };
  }
  if (threat) {
    if (mem.threat?.id !== threat.b.id) {
      const noticed = rand() < tier.notice;
      // which way: off the ball's line on the side it already stands, unless the wall is there
      const cross = threat.b.vx * (me.z - threat.b.z) - threat.b.vz * (me.x - threat.b.x);
      const h = Math.hypot(threat.b.vx, threat.b.vz) || 1;
      let side = cross >= 0 ? 1 : -1;
      const step = (sd) => held({ x: me.x + (-threat.b.vz / h) * 2.2 * sd, z: me.z + (threat.b.vx / h) * 2.2 * sd }, box);
      if (dist(step(side), me) < 1.2) side = -side;
      mem.threat = { id: threat.b.id, noticed, at: s.now + tier.react, to: step(side) };
    }
    if (mem.threat.noticed && s.now >= mem.threat.at) {
      out.go = mem.threat.to;
      out.speed = tier.speed * 1.2;
      out.accel = tier.accel * 2.5; // a lunge
      out.pose = s.has ? DPOSE.carry : DPOSE.run;
      return out;
    }
  } else if (mem.threat && !s.balls.some((b) => b.id === mem.threat.id && b.live)) mem.threat = undefined;
  // never still, so never an easy mark: where it weaves when it has nothing better to do
  const sway = Math.sin((s.now + s.phase) / 23) * tier.sway;
  const deep = Math.cos((s.now + s.phase) / 37) * 1.5;
  // (a squad that is wary keeps to the back of its half while the player has a ball in hand)
  const weave = held({ x: (foe.has && tier.wary ? box.x0 + 2.5 : (box.x0 + box.x1) / 2) + deep, z: s.lane + sway }, box);
  // --- a ball in hand: when its turn comes, up to where it throws from, and the wind-up; until then it weaves
  if (s.has) {
    out.go = weave;
    out.pose = DPOSE.carry;
    if (s.mayThrow && s.now >= (mem.next ?? 0)) {
      const front = box.x1 - tier.back;
      out.go = held({ x: front, z: s.lane + (foe.z - s.lane) * 0.4 }, box);
      if (me.x >= front - 1.5) {
        mem.wind = s.now + tier.windup;
        out.go = undefined;
        out.pose = DPOSE.windup;
      }
    }
    return out;
  }
  // --- empty handed: the nearest ball lying on its half that no nearer mate is going for
  let best;
  for (const b of s.balls) {
    if (b.live || b.x > box.x1 + s.pick - 0.3) continue; // out of its reach, on the player's half
    if (foe.has && tier.wary && dist(foe, b) < tier.wary) continue; // under the player's nose, and they have a ball
    const d = dist(me, b);
    if (s.mates.some((m) => m.going === b.id && dist(m, b) <= d)) continue;
    if (!best || d < best.d) best = { b, d };
  }
  if (best) {
    mem.going = best.b.id;
    out.go = held(best.b, box);
    out.face = best.b;
    out.pose = DPOSE.run;
    if (best.d <= s.pick && best.b.y - me.y <= s.reach) out.act = { grab: best.b.id };
    return out;
  }
  // --- nothing to do
  out.go = weave;
  out.pose = dist(me, out.go) > 0.3 ? DPOSE.run : DPOSE.stand;
  return out;
}

/**
 * Where one of the squad aims: at the player's chest, ahead of them by how well this squad leads a runner, off by how
 * wild it throws. Returns the point and the number of ticks the ball is to be in the air (ballRules.lobIn).
 */
export function aimAt(from, foe, tier, rand = Math.random) {
  const d0 = dist(from, foe);
  const n = Math.max(6, Math.round(d0 / tier.throw));
  const r = tier.spread * d0 * Math.sqrt(-2 * Math.log(1 - rand() * 0.9999));
  const a = rand() * Math.PI * 2;
  return { to: { x: foe.x + foe.vx * n * tier.lead + r * Math.cos(a), y: foe.y + 1, z: foe.z + foe.vz * n * tier.lead + r * Math.sin(a) }, ticks: n };
}
