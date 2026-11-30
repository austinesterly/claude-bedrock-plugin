// Silex (0.1.395; Austin's notes for Amanda, 29 Nov: "she has gone to a planet before to look for some new rocks ...
// she found a lot of tunnels, she said the rock was super hard, yet the tunnelss were still made ... it's called
// quartzite, and the planets entire core is made of it ... the only way there is a fire quartz portal (4X5) ... The
// dimension there is called Silex. In silex it is a small planet where there are big holes dug out in the ground").
// The planet is one round rock in its own empty dimension: a thin grey crust over a core of quartzite, rounded
// underneath, with big holes dug into it and tunnels between the holes' floors. Everything here is measured from the
// planet's middle (x, z) and its top (y 0 is the first air over flat ground). No engine calls here.

export const SILEX = "zoocraft:silex";
export const QUARTZITE = "zoocraft:quartzite";
export const FIRE_QUARTZ_BLOCK = "zoocraft:fire_quartz_block";
export const SILEX_PORTAL = "zoocraft:silex_portal";
export const SILEX_FRAME = new Set([FIRE_QUARTZ_BLOCK]);
export const LIGHTERS = new Set(["minecraft:flint_and_steel", "minecraft:fire_charge"]);
export const SILEX_BACK = "zoocraft:silex_back";
/** The planet's plan: raise it when the shape changes. */
export const PLANET_V = 1;
export const CRUST = "minecraft:tuff";
export const DUST = "minecraft:calcite";

/** The big holes: where each is and how wide its flat floor is. Their sides climb a block a block, so they can be walked out of. */
export const HOLES = [
  { x: 30, z: 6, flat: 4 },
  { x: -26, z: 20, flat: 3 },
  { x: -14, z: -32, flat: 5 },
  { x: 16, z: -30, flat: 2 },
  { x: 10, z: 34, flat: 3 },
  { x: -38, z: -8, flat: 2 },
];
/** The tunnels: pairs of holes joined floor to floor. */
export const TUNNELS = [[0, 3], [3, 2], [2, 5], [5, 1], [1, 4], [4, 0], [0, 2]];

function hash(x, z, s) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(s | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, z, s) {
  const x0 = Math.floor(x), z0 = Math.floor(z);
  const fx = x - x0, fz = z - z0;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = hash(x0, z0, s), b = hash(x0 + 1, z0, s), c = hash(x0, z0 + 1, s), d = hash(x0 + 1, z0 + 1, s);
  return (a + (b - a) * sx) * (1 - sz) + (c + (d - c) * sx) * sz; // 0..1
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** The first air over the ground at x z had nothing been dug: gentle bumps, sinking over the last blocks to the edge. */
export function groundAt(x, z, k) {
  const d = Math.hypot(x + 0.5, z + 0.5);
  const t = clamp((d - (k.r - k.rim)) / k.rim, 0, 1);
  return Math.round(2.2 * noise(x / 11, z / 11, 1) + 1.2 * noise(x / 5, z / 5, 2) - 1.7 - k.rimDrop * t * t);
}

/** The lowest block of the planet at x z (it is rounded underneath), or Infinity past the edge. */
export function bottomAt(x, z, k) {
  const d = Math.hypot(x + 0.5, z + 0.5);
  if (d >= k.r) return Infinity;
  return -Math.round(k.deep * Math.sqrt(1 - (d / k.r) * (d / k.r)));
}

/** How far the hole at x z has been dug: the first air there, or Infinity outside every hole. */
export function holeAt(x, z, k) {
  let best = Infinity;
  for (const h of HOLES) {
    const dd = Math.hypot(x - h.x, z - h.z);
    best = Math.min(best, -k.holeFloor + Math.max(0, Math.ceil(dd - h.flat)));
  }
  return best;
}

function nearSegment(x, z, a, b) {
  const vx = b.x - a.x, vz = b.z - a.z;
  const t = clamp(((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz), 0, 1);
  return Math.hypot(x - (a.x + vx * t), z - (a.z + vz * t));
}

/** Whether a tunnel passes through the column x z. */
export function tunnelAt(x, z, k) {
  return TUNNELS.some(([i, j]) => nearSegment(x, z, HOLES[i], HOLES[j]) <= k.tunnel);
}

/**
 * The column at x z, bottom up: undefined past the edge (or where the rock would be too thin), else { runs: [[y0,
 * y1, block]], top (the first air a walker stands in) }.
 */
export function column(x, z, k) {
  const g = groundAt(x, z, k);
  const b = bottomAt(x, z, k);
  if (!(b < g - 2)) return undefined;
  const top = Math.max(b + 2, Math.min(g, holeAt(x, z, k)));
  const blockAt = (y) => (y < g - k.crust ? QUARTZITE : y === g - 1 && noise(x / 6, z / 6, 3) > 0.62 ? DUST : CRUST);
  /** @type {[number, number, string][]} */
  const solid = [];
  const f = -k.holeFloor;
  const cut = tunnelAt(x, z, k) && f - 1 > b; // where a hole's side crosses it, the tunnel is open to the sky
  for (let y = b; y < top; y++) {
    if (cut && y >= f && y < f + k.tunnelHigh) continue;
    const id = blockAt(y);
    const last = solid[solid.length - 1];
    if (last && last[2] === id && last[1] === y - 1) last[1] = y;
    else solid.push([y, y, id]);
  }
  return { runs: solid, top };
}

/** The planet's chunks, the middle ones first: [[cx, cz]]. */
export function planetChunks(k) {
  const n = Math.ceil(k.r / 16);
  const out = [];
  for (let cx = -n; cx < n; cx++) for (let cz = -n; cz < n; cz++) out.push([cx, cz]);
  return out.sort((a, b) => Math.hypot(a[0] + 0.5, a[1] + 0.5) - Math.hypot(b[0] + 0.5, b[1] + 0.5));
}

/** Where a traveller arrives (feet), beside the way back, and the way back itself: a frame of Fire Quartz Blocks with its portal. */
export function arrival(k) {
  const y = Math.max(groundAt(0, 0, k), groundAt(-1, 0, k), groundAt(0, 3, k));
  const frame = [];
  const inside = [];
  for (let x = -2; x <= 1; x++) {
    for (let dy = -1; dy <= 3; dy++) {
      const isIn = x >= -1 && x <= 0 && dy >= 0 && dy <= 2;
      (isIn ? inside : frame).push({ x, y: y + dy, z: 0 });
    }
  }
  // a little floor in front of it, so the first step is never into a dip
  const pad = [];
  for (let x = -2; x <= 1; x++) for (let z = 1; z <= 4; z++) pad.push({ x, y: y - 1, z });
  return { spot: { x: 0, y, z: 3.5 }, ry: 180, axis: "x", frame, inside, pad };
}
