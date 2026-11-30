// The Drill Beak Rhynos' plan (0.1.396; Austin, 2026-11-30: "The player will find giant drill beak Rhynos. They are the
// ones that dug the holes and tunnels in the ground, they actually eat the rock, and are the only species on the whole
// planet ... you can bring them back to earth and tame them ... Zoo Drill Rhynos cannot drill into the ground, but are
// fed with stone. It becomes a zoo animal if they are put into a crate"). No engine calls here.
import { HOLES, column } from "./silexRules.js";

export const WILD_RHYNO = "zoocraft:wild_drill_rhyno";
export const ZOO_RHYNO = "zoocraft:drill_rhyno";
/** What they follow, what tames one, what a zoo one is fed. */
export const RHYNO_STONE = ["minecraft:cobblestone", "minecraft:stone"];
export const DRILLING = "zoocraft:drilling";
/** The rock a wild one drills at. */
export const RHYNO_ROCK = new Set(["zoocraft:quartzite", "minecraft:tuff", "minecraft:calcite", "minecraft:stone", "minecraft:cobblestone", "minecraft:deepslate", "minecraft:cobbled_deepslate", "minecraft:granite", "minecraft:diorite", "minecraft:andesite"]);

/** Where the herd is found: the floor of each big hole (feet, measured from the planet's middle and top). */
export function herdSpots(k) {
  return HOLES.map((h) => ({ x: h.x + 0.5, y: column(h.x, h.z, k).top, z: h.z + 0.5 }));
}

/**
 * How many more wild ones come out of the tunnels: the whole herd the first time, then a few each day until the herd
 * is whole again. rec: { day } of the last time some came (undefined: never); seen: wild ones there now.
 */
export function herdDue(rec, day, seen, r) {
  const missing = Math.max(0, r.count - seen);
  if (!rec) return missing;
  if (day <= rec.day) return 0;
  return Math.min(missing, r.perDay);
}

/** The spots to fill, the ones farthest from any rhyno first. near: (spot) => blocks to the nearest rhyno. */
export function spotsToFill(spots, n, near, r) {
  return spots
    .map((s) => ({ s, d: near(s) }))
    .filter((e) => e.d >= r.apart)
    .sort((a, b) => b.d - a.d)
    .slice(0, n)
    .map((e) => e.s);
}

/**
 * Whether a rhyno goes through the portal with a traveller: close by, and on their lead, or tamed, or following the
 * stone in their hand.
 */
export function comesAlong(m, playerId, holdsStone, r) {
  if (m.dist > r.alongRange) return false;
  return m.leashedTo === playerId || m.tamed === true || (holdsStone === true && m.dist <= r.stoneRange);
}

/** Where the ones that came along are set down: beside the traveller, a ring of places a rhyno apart. i: which one. */
export function alongSpot(at, i, r) {
  const a = (i * 2 * Math.PI) / 6 + Math.PI / 2;
  return { x: at.x + Math.cos(a) * r.setDown, y: at.y, z: at.z + Math.sin(a) * r.setDown };
}

/** 0.1.397: the Fire Quartz Mount (Amanda's, at 100), and the mark of a Rhyno that wears one. */
export const RHYNO_MOUNT = "zoocraft:fire_quartz_mount";
export const MOUNTED = "zoocraft:mounted";
/** What Amanda's two talks wait for: the species seen, and her told of it. */
export const RHYNO_TOLD = "rhyno_told";
export function rhynoGate(reward, seen, told) {
  if (reward?.needs === "rhyno_seen") return seen === true;
  if (reward?.needs === RHYNO_TOLD) return told === true;
  return true;
}

/** What a ridden Rhyno never drills: what can't be broken, ways between worlds, and every ZooCraft block but the rock of Silex. */
const NO_DRILL = new Set(["minecraft:air", "minecraft:bedrock", "minecraft:barrier", "minecraft:light_block", "minecraft:structure_void", "minecraft:structure_block", "minecraft:jigsaw", "minecraft:command_block", "minecraft:chain_command_block", "minecraft:repeating_command_block", "minecraft:end_portal", "minecraft:end_portal_frame", "minecraft:end_gateway", "minecraft:portal", "minecraft:reinforced_deepslate", "minecraft:mob_spawner", "minecraft:trial_spawner", "minecraft:vault", "minecraft:water", "minecraft:flowing_water", "minecraft:lava", "minecraft:flowing_lava", "minecraft:allow", "minecraft:deny", "minecraft:border_block"]);
export function canDrill(typeId, holdsThings) {
  if (!typeId || holdsThings) return false; // a chest and its like keep what is in them
  if (NO_DRILL.has(typeId)) return false;
  if (typeId.startsWith("zoocraft:")) return typeId === "zoocraft:quartzite";
  return true;
}

/**
 * The blocks a ridden Rhyno drills out in one go: an opening it fits through (r.wide across, r.high tall, r.reach
 * deep), ahead of it the way its rider looks. Looking down it cuts a step lower, so it works its way into the ground;
 * looking up, a step higher; looking straight down, the floor under it. at: the Rhyno's feet; view: the rider's look.
 */
export function drillCells(at, view, r) {
  const fx = Math.floor(at.x), fy = Math.floor(at.y + 0.01), fz = Math.floor(at.z);
  const half = (r.wide - 1) / 2;
  const cells = [];
  if (view.y <= -r.steep) {
    for (let a = -half; a <= half; a++) for (let b = -half; b <= half; b++) cells.push({ x: fx + a, y: fy - 1, z: fz + b });
    return cells;
  }
  const dy = view.y <= -r.slope ? -1 : view.y >= r.slope ? 1 : 0;
  // the way it heads: the nearer of the four ways the rider looks (an opening cut square to the world, not a ragged one)
  const along = Math.abs(view.x) >= Math.abs(view.z) ? { x: Math.sign(view.x) || 1, z: 0 } : { x: 0, z: Math.sign(view.z) || 1 };
  const side = { x: along.z, z: along.x };
  for (let t = r.from; t < r.from + r.reach; t++) {
    for (let a = -half; a <= half; a++) {
      for (let b = 0; b < r.high; b++) cells.push({ x: fx + along.x * t + side.x * a, y: fy + b + dy, z: fz + along.z * t + side.z * a });
    }
  }
  return cells;
}

/** Whether a wild one starts drilling at the rock under it this beat. */
export function drillsNow(onRock, moving, roll, r) {
  return onRock && !moving && roll < r.drillChance;
}
