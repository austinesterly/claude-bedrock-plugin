// The Sports dimension's clubhouse (0.1.407; Austin, 6 Dec: "Let's have Donnell unlock a dimension for Sports, there
// will be a main hub and then plenty of tunnels that lead to games like basketball, dodgeball, kickball, capture the
// flag, volleyball, soccer, hockey, football, etc. He tells you that he had a dream of a place where sports were loved
// and valued, it was a place built with a stripped oak wood and lit with a flint and steel, the portal should be
// brown."). The plan of the hub: a round hall of stripped oak under a glass dome, the way home on a dais in its
// middle, and eight tunnels out of it, one to each game, each with its own colour run along the floor from the ring
// in the middle of the hall to the game's door. Everything is measured from the middle of the hall's floor: y 0 is
// where a player's feet are. No engine calls here.

export const SPORTS = "zoocraft:sports";
export const SPORTS_PORTAL = "zoocraft:sports_portal";
export const SPORTS_FRAME = new Set(["minecraft:stripped_oak_wood", "minecraft:stripped_oak_log"]);
export const LIGHTERS = new Set(["minecraft:flint_and_steel", "minecraft:fire_charge"]);
export const SPORTS_BACK = "zoocraft:sports_back";
/** What Don L.'s friendship record holds once he has told his dream. */
export const DREAM = "sports_dream";
/** The hub's plan: raise it when the plan changes, and the hall is built again. */
export const HUB_V = 9; // 2 (0.1.408): the basketball tunnel is open; 3 (0.1.409): the dodgeball tunnel

const WOOD = "minecraft:stripped_oak_wood";
const DARK = "minecraft:stripped_spruce_wood";
const LINE = "minecraft:smooth_quartz";
const GLOW = "minecraft:ochre_froglight";
const GLASS = "minecraft:glass";

/**
 * The games, clockwise from north: `dir` is the way its tunnel leaves the hall, `color` its colour, `open` whether its
 * hall is built yet (a tunnel to one that isn't ends at a barred gate).
 */
export const GAMES = [
  { id: "basketball", name: "Basketball", dir: [0, -1], color: "orange", open: true }, // 0.1.408: the Lions' Den (sports/basketballRules.js)
  { id: "soccer", name: "Soccer", dir: [1, -1], color: "lime", open: true }, // 0.1.413: the Emerald (sports/soccerRules.js)
  { id: "hockey", name: "Hockey", dir: [1, 0], color: "light_blue", open: true },
  { id: "football", name: "Football", dir: [1, 1], color: "brown", open: true }, // 0.1.415: the Lantern Bowl (sports/footballRules.js)
  { id: "volleyball", name: "Volleyball", dir: [0, 1], color: "yellow", open: true }, // 0.1.412: the Cove (sports/volleyRules.js)
  { id: "flag", name: "Capture the Flag", dir: [-1, 1], color: "purple", open: true }, // 0.1.411: the Vale (sports/flagRules.js)
  { id: "dodgeball", name: "Dodgeball", dir: [-1, 0], color: "red", open: true }, // 0.1.409: the Crucible (sports/dodgeballRules.js)
  { id: "kickball", name: "Kickball", dir: [-1, -1], color: "cyan", open: true },
];

/** The hall: floor out to R, a wall two thick round it up to WALL_TOP, the dome over that. */
export const HALL = { r: 16.5, wall: 18.5, top: 8, domeHigh: 10, ring: 8 };
/** A tunnel: how far along its way it ends (a straight one; a slanted one counts both x and z, so twice as far), and its height. */
export const TUNNEL = { end: 34, endSlant: 60, high: 5 };

const concrete = (g) => `minecraft:${g.color}_concrete`;
const slanted = (g) => g.dir[0] !== 0 && g.dir[1] !== 0;

/**
 * Where a block column stands by a game's tunnel: `a` how far along its way, `p` how far to the side, `inside` in the
 * walkway, `wall` in its side wall. A slanted tunnel is seven columns wide corner to corner (about five blocks).
 */
export function along(g, x, z) {
  const [dx, dz] = g.dir;
  const a = x * dx + z * dz;
  const p = -x * dz + z * dx;
  const half = slanted(g) ? 3 : 2;
  return { a, p, inside: Math.abs(p) <= half, wall: Math.abs(p) === half + 1, end: slanted(g) ? TUNNEL.endSlant : TUNNEL.end };
}

/** How far a column is from the middle of the hall. */
export const out = (x, z) => Math.hypot(x, z);

/** Whether a column's line of colour runs through it (the middle of a tunnel's floor). */
function onLine(g, t) {
  return slanted(g) ? t.p === 0 || t.p === 1 : t.p === 0;
}

/** The way home: an upright frame of stripped oak on the dais, five wide and five high, the brown portal inside it. */
export function returnPortal() {
  const frame = [];
  const inside = [];
  for (let x = -2; x <= 2; x++) {
    for (let y = 0; y <= 4; y++) {
      if (Math.abs(x) === 2 || y === 0 || y === 4) frame.push({ x, y, z: 0 });
      else inside.push({ x, y, z: 0 });
    }
  }
  return { axis: "x", frame, inside };
}

/** Where a traveller arrives: on the dais in front of the way home, facing the basketball tunnel. */
export const SPOTS = { arrive: { x: 0.5, y: 1, z: -1.5, ry: 180 } };

/** The box of columns the hall and its tunnels stand in. */
export function hubArea() {
  return { from: { x: -40, z: -40 }, to: { x: 40, z: 40 } };
}

/**
 * Every block of the hall and its tunnels: a Map of "x,y,z" to the block's id. Air inside is left out (the dimension
 * is empty to begin with).
 */
export function hubCells() {
  const m = new Map();
  const put = (x, y, z, id) => m.set(`${x},${y},${z}`, id);
  const clear = (x, y, z) => m.delete(`${x},${y},${z}`);
  const lim = 40;
  // the hall's floor, wall and dome
  for (let x = -lim; x <= lim; x++) {
    for (let z = -lim; z <= lim; z++) {
      const d = out(x, z);
      if (d <= HALL.r) {
        let id = WOOD;
        if (d > HALL.r - 1) id = DARK;
        else if (d > HALL.ring - 0.5 && d <= HALL.ring + 0.5) id = LINE;
        else if (d > HALL.ring + 0.5) {
          for (const g of GAMES) {
            const t = along(g, x, z);
            if (t.a > 0 && onLine(g, t)) id = concrete(g);
          }
        }
        put(x, -1, z, id);
        // the dais: a low step of slabs round a platform
        if (d <= 3.5) put(x, 0, z, LINE);
        else if (d <= 4.5) put(x, 0, z, "minecraft:smooth_quartz_slab");
      } else if (d <= HALL.wall) {
        put(x, -1, z, DARK);
        for (let y = 0; y <= HALL.top; y++) {
          let id = WOOD;
          if (y === 0 || y === HALL.top) id = DARK;
          else if (y === HALL.top - 1 && d <= HALL.r + 1 && (x + z) % 2 === 0) id = GLOW;
          put(x, y, z, id);
        }
      }
      // the dome: a shell of glass on ribs of oak, a lamp at its crown
      for (let y = HALL.top + 1; y <= HALL.top + HALL.domeHigh + 1; y++) {
        const h = y - (HALL.top + 1);
        const outer = (d / HALL.wall) ** 2 + (h / HALL.domeHigh) ** 2 <= 1;
        const inner = (d / (HALL.wall - 1.3)) ** 2 + (h / (HALL.domeHigh - 1.3)) ** 2 <= 1;
        if (!outer || inner) continue;
        let id = GLASS;
        if (d <= 2.5) id = GLOW;
        else {
          for (const g of GAMES) {
            const len = Math.hypot(g.dir[0], g.dir[1]);
            const t = along(g, x, z);
            if (t.a > 0 && Math.abs(t.p) / len <= 0.6) id = WOOD;
          }
        }
        put(x, y, z, id);
      }
    }
  }
  // the way home's frame stands in the dais
  for (const c of returnPortal().frame) put(c.x, c.y, c.z, WOOD);
  for (const c of returnPortal().inside) clear(c.x, c.y, c.z);
  // four lamps on the dais
  for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) {
    put(x, 0, z, LINE);
    put(x, 1, z, "minecraft:lantern");
  }
  // a plinth for each game's trophy
  for (const s of hubSigns()) put(s.plinth.x, s.plinth.y, s.plinth.z, "minecraft:chiseled_quartz_block");
  // the tunnels
  for (const g of GAMES) {
    const step = slanted(g) ? 2 : 1;
    for (let x = -lim; x <= lim; x++) {
      for (let z = -lim; z <= lim; z++) {
        const t = along(g, x, z);
        const d = out(x, z);
        if (t.a <= 0 || d <= HALL.r || !(t.inside || t.wall)) continue;
        const inWall = d <= HALL.wall;
        if (t.a > t.end + step) continue;
        const cap = t.a > t.end; // the last columns: the far wall
        if (inWall) {
          // the mouth in the hall's wall: the walkway cut out, its sides and the band over it in the game's colour
          for (let y = 0; y <= HALL.top - 2; y++) {
            if (t.inside && y < TUNNEL.high) clear(x, y, z);
            else if (y < TUNNEL.high) put(x, y, z, DARK);
            else if (y <= TUNNEL.high + 1) put(x, y, z, concrete(g));
          }
          put(x, -1, z, onLine(g, t) ? concrete(g) : WOOD);
          continue;
        }
        const door = cap && g.open && t.inside; // an open game's far wall is a doorway into its hall
        const walk = t.inside && (!cap || door);
        put(x, -1, z, walk && onLine(g, t) ? concrete(g) : walk ? WOOD : DARK);
        put(x, TUNNEL.high, z, t.inside && !cap && t.p === 0 && t.a % (3 * step) === 0 ? GLOW : door ? concrete(g) : WOOD);
        for (let y = 0; y < TUNNEL.high; y++) {
          if (door) continue;
          if (cap) put(x, y, z, t.inside ? (y === 0 || y === TUNNEL.high - 1 ? DARK : concrete(g)) : DARK);
          else if (t.wall) put(x, y, z, y === 0 ? DARK : y === 2 ? concrete(g) : WOOD);
          else if (!g.open && t.a > t.end - step) put(x, y, z, "minecraft:iron_bars"); // the gate of a game not open yet
        }
      }
    }
  }
  return m;
}

/**
 * The blocks to take away when the hall is built over an older plan of itself (the plan lists no air): the barred
 * gate and the far wall of each tunnel whose game has opened.
 */
export function hubClears() {
  const cells = [];
  const lim = 40;
  for (const g of GAMES) {
    if (!g.open) continue;
    const step = slanted(g) ? 2 : 1;
    for (let x = -lim; x <= lim; x++) {
      for (let z = -lim; z <= lim; z++) {
        const t = along(g, x, z);
        if (!t.inside || t.a <= t.end - step || t.a > t.end + step) continue;
        for (let y = 0; y < TUNNEL.high; y++) cells.push({ x, y, z });
      }
    }
  }
  return cells;
}

/** The plan in lists of at most `batch` blocks of one kind, the ones that hang on others (lanterns) last. */
export function hubBatches(batch = 2048) {
  const by = new Map();
  for (const [k, id] of hubCells()) {
    const [x, y, z] = k.split(",").map(Number);
    if (!by.has(id)) by.set(id, []);
    by.get(id).push({ x, y, z });
  }
  const late = (id) => (id === "minecraft:lantern" ? 1 : 0);
  const out2 = [];
  for (const id of [...by.keys()].sort((a, b) => late(a) - late(b) || (a < b ? -1 : 1))) {
    const cells = by.get(id);
    for (let i = 0; i < cells.length; i += batch) out2.push({ id, cells: cells.slice(i, i + batch) });
  }
  return out2;
}

/**
 * A sign by each tunnel's mouth, on its left, names the game; a plinth in the ring round the dais, on the game's side
 * of it, is where its trophy will stand. `turn` is the way the sign faces (0 south, 4 west, 8 north, 12 east): towards
 * the middle.
 */
export function hubSigns() {
  return GAMES.map((g, i) => {
    const len = Math.hypot(g.dir[0], g.dir[1]);
    const u = [g.dir[0] / len, g.dir[1] / len];
    const spot = (a, p) => ({ x: Math.round(a * u[0] - p * u[1]), z: Math.round(a * u[1] + p * u[0]) });
    return { game: g.id, sign: { ...spot(14.5, -4), y: 0 }, plinth: { ...spot(6, 0), y: 0 }, turn: (i * 2) % 16, text: g.open ? g.name : `${g.name}\nOpening soon` };
  });
}

/** Whether a player has heard the dream: Don L.'s friendship record says so. */
export const dreamKnown = (bond) => bond?.rewards?.[DREAM] !== undefined;
