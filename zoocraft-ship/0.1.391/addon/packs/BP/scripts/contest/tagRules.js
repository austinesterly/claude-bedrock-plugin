// Stage 2 of the rabbits' contest: tag (0.1.383, Carrot's character pass; Austin, 25 Nov: "Stage 2 is a tag game, again
// parkour and obstacles are a huge part of this, and the player gets 2 minutes to catch as many rabbits as he can in
// the arena. He will need a certain number to qualify for the 3rd and final stage."). Rabbits are let loose on the
// parkour course, on the grass and up on the obstacles; they run from the player; touching one catches it, and
// another is let out far away, so there is always the same number to chase. No engine calls here.
import { FIELD } from "./realmRules.js";
import { courseHeights } from "./raceRules.js";

export const CONTEST_RABBIT = "zoocraft:contest_rabbit";
export const COATS = 6;

// Where rabbits are let out (feet positions, offsets from the stadium's origin): on open grass all over the field,
// and up on the lower parts of the course (the stairs, the landings, Carrot Top), never on the high hops and spires.
function spots() {
  const H = courseHeights();
  const h = (x, z) => H.get(`${x},${z}`) ?? 0;
  const out = [];
  const far = (x, z, d) => !out.some((o) => Math.hypot(o.x - x, o.z - z) < d);
  for (let z = -14; z <= 14; z++) {
    for (let x = -22; x <= 22; x++) {
      if (h(x, z) !== 0 || (Math.abs(x) <= 3 && z <= -7)) continue; // not on the king's dais or the podium
      if (far(x, z, 7)) out.push({ x, y: 0, z });
    }
  }
  const ground = out.length;
  for (let z = -14; z <= 14; z++) {
    for (let x = -22; x <= 22; x++) {
      const y = h(x, z);
      if (y < 2 || y > 5 || h(x + 1, z) !== y || h(x, z + 1) !== y) continue; // somewhere with room to stand
      if (!out.slice(ground).some((o) => Math.hypot(o.x - x, o.z - z) < 6)) out.push({ x, y, z });
    }
  }
  return out;
}
export const RABBIT_SPOTS = spots();

// 0.1.390 (Austin, 29 Nov: "make the NPCs hop around the obstacles as well"): the rabbits hop about the course, from
// the grass onto the stairs and the hills, from stone to stone, and down again. A perch is a cell to land on.
function perches() {
  const H = courseHeights();
  const out = [];
  for (let z = -14; z <= 14; z++) {
    for (let x = -22; x <= 22; x++) {
      if (Math.abs(x) <= 3 && z <= -7) continue; // not on the queen's dais or the podium
      out.push({ x, y: H.get(`${x},${z}`) ?? 0, z });
    }
  }
  return out;
}
export const PERCHES = perches();
const HEIGHT = new Map(PERCHES.map((p) => [`${p.x},${p.z}`, p.y]));

/**
 * Where a rabbit at `r` hops to: a perch within `k.range` blocks across and at least 2 away, on the course or off it
 * (never grass to grass: that it runs), at most `k.high` up from where it stands and no higher than `k.top`, and
 * no nearer the player `me` than it is now. `pick` (0 to 1) chooses among them. Undefined when there is none.
 */
export function rabbitHop(r, me, pick, k) {
  const here = HEIGHT.get(`${Math.floor(r.x)},${Math.floor(r.z)}`) ?? 0;
  const now = dist2(r, me);
  const all = PERCHES.filter((p) => {
    const d = Math.hypot(p.x + 0.5 - r.x, p.z + 0.5 - r.z);
    if (d < 2 || d > k.range || (p.y === 0 && here === 0) || p.y - here > k.high || p.y > k.top) return false;
    return dist2({ x: p.x + 0.5, z: p.z + 0.5 }, me) >= now;
  });
  if (!all.length) return undefined;
  const p = all[Math.min(all.length - 1, Math.floor(pick * all.length))];
  return { x: p.x + 0.5, y: p.y, z: p.z + 0.5 };
}

/** Whether a rabbit hops at this look: `roll` (0 to 1) against the chance, greater with the player near. */
export const hopsNow = (r, me, roll, k) => roll < (dist2(r, me) <= k.scare * k.scare ? k.near : k.chance);

// 0.1.391 (Austin, 29 Nov: "the rabbits constantly teleporting, it is very annoying, they teleport when they are
// close to the edge, or when they jump on something more than a block tall"): a rabbit is never moved by a teleport.
// It is given one push and jumps, in the game's own way of falling: each tick it moves by its speed, then its speed
// up loses 0.08 and is multiplied by 0.98, and its speed across is multiplied by 0.91.
/**
 * The push that carries a rabbit from `from` to `to` in one jump that rises at least `clear` blocks over the higher
 * of the two: { x, y, z, ticks } (ticks: how long it is in the air), or undefined when no jump does it.
 */
export function jumpVelocity(from, to, clear = 1) {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const dy = to.y - from.y;
  const flight = (vy, ticks) => {
    let y = 0;
    let top = 0;
    for (let i = 0; i < ticks; i++) {
      y += vy;
      top = Math.max(top, y);
      vy = (vy - 0.08) * 0.98;
    }
    return { y, top };
  };
  for (let ticks = 8; ticks <= 40; ticks++) {
    const a = flight(0, ticks).y;
    const b = flight(1, ticks).y;
    const vy = (dy - a) / (b - a); // where it is after `ticks` grows evenly with the push up
    if (vy <= 0 || flight(vy, ticks).top < Math.max(dy, 0) + clear) continue;
    const k = 0.09 / (1 - 0.91 ** ticks);
    return { x: dx * k, y: vy, z: dz * k, ticks };
  }
  return undefined;
}

/** Where a rabbit that has got off the field at `r` hops back to: the nearest grass two blocks inside the white line. */
export const backOnField = (r) => ({ x: Math.max(-(FIELD.halfX - 2), Math.min(FIELD.halfX - 2, r.x - 0.5)) + 0.5, y: 0, z: Math.max(-(FIELD.halfZ - 2), Math.min(FIELD.halfZ - 2, r.z - 0.5)) + 0.5 });

const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;

/**
 * The spots to let `n` rabbits out at: the ones farthest from `from` (the player) that have no rabbit of `rabbits`
 * (positions) within `clear` blocks. Always the same for the same positions.
 */
export function freeSpots(from, rabbits, n, clear = 3) {
  return RABBIT_SPOTS.map((s, i) => ({ s, i, d: dist2({ x: s.x + 0.5, z: s.z + 0.5 }, from) }))
    .filter(({ s }) => !rabbits.some((r) => dist2({ x: s.x + 0.5, z: s.z + 0.5 }, r) < clear * clear))
    .sort((a, b) => b.d - a.d || a.i - b.i)
    .slice(0, n)
    .map(({ s }) => s);
}

/** Whether a rabbit at `r` is caught by a player at `p` (feet positions). */
export function caught(p, r, reach) {
  return dist2(p, r) <= reach * reach && Math.abs(p.y - r.y) <= 2.2;
}

/** Whether a rabbit has got off the field (onto the stands, or under it). */
export const strayed = (r) => Math.abs(r.x - 0.5) > FIELD.halfX + 0.4 || Math.abs(r.z - 0.5) > FIELD.halfZ + 0.4 || r.y < -0.5;

/**
 * One look at the game: `game` { caught, warned }, `ticks` since the horn, `k` { seconds, need, warnAt }.
 * Returns { done: "won" | "lost" | undefined, warn, left }.
 */
export function tagStep(game, ticks, k) {
  const left = Math.max(0, Math.ceil(k.seconds - ticks / 20));
  if (ticks >= k.seconds * 20) return { done: game.caught >= k.need ? "won" : "lost", warn: undefined, left: 0 };
  return { done: undefined, warn: k.warnAt.find((s) => left <= s && !game.warned.includes(s)), left };
}
