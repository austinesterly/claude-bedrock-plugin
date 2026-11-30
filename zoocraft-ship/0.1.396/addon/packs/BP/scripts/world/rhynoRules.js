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

/** Whether a wild one starts drilling at the rock under it this beat. */
export function drillsNow(onRock, moving, roll, r) {
  return onRock && !moving && roll < r.drillChance;
}
