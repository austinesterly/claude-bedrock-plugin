// The Drill Beak Rhynos in the game (0.1.396; the plan is world/rhynoRules.js). A herd stands in the holes of Silex and
// drills at the rock; they follow stone, are tamed with it, walk on a lead, and go through the Silex portal with the
// traveller they follow. A crate makes a zoo animal of one (transport/carriers.js, data/species.js).
import { world, system } from "@minecraft/server";
import { BALANCE } from "../data/balance.js";
import { db } from "../persistence/db.js";
import { log, reportError } from "../core/log.js";
import { heldItem } from "../platform/mc.js";
import { SILEX } from "./silexRules.js";
import { WILD_RHYNO, RHYNO_STONE, RHYNO_ROCK, DRILLING, herdSpots, herdDue, spotsToFill, comesAlong, alongSpot, drillsNow } from "./rhynoRules.js";

const R = () => BALANCE.silex.rhynos;
const O = () => BALANCE.silex.origin;
const COL = "silex";
const KEY = "herd";
const drilling = new Map(); // rhyno id -> the tick it stops
const stats = { spawned: 0, along: 0, drills: 0 };

function isTamed(e) {
  try {
    return Boolean(e.getComponent("minecraft:is_tamed"));
  } catch {
    return false;
  }
}

function rhynosIn(d, opts = {}) {
  try {
    return d.getEntities({ type: WILD_RHYNO, ...opts });
  } catch {
    return [];
  }
}

/** The herd on Silex, looked at while someone is there: the first time all of it, later a few a day until it is whole. */
export function settleHerd(d) {
  const r = R();
  const k = BALANCE.silex;
  const wild = rhynosIn(d).filter((e) => !isTamed(e));
  const day = world.getDay();
  const due = herdDue(db.get(COL, KEY), day, wild.length, r);
  if (due <= 0) return 0;
  const o = O();
  const spots = herdSpots(k).map((s) => ({ x: o.x + s.x, y: o.y + s.y, z: o.z + s.z }));
  const near = (s) => wild.reduce((m, e) => Math.min(m, Math.hypot(e.location.x - s.x, e.location.z - s.z)), Infinity);
  let n = 0;
  for (const s of spotsToFill(spots, due, near, r)) {
    try {
      if (!d.getBlock({ x: Math.floor(s.x), y: Math.floor(s.y) - 1, z: Math.floor(s.z) })) continue; // not loaded yet
      d.spawnEntity(WILD_RHYNO, s, { initialRotation: Math.floor(Math.random() * 360) });
      n++;
    } catch {
      // that hole is not loaded: another beat
    }
  }
  if (n > 0) {
    stats.spawned += n;
    db.put(COL, { id: KEY, day });
    log(`silex: ${n} Drill Beak Rhyno${n === 1 ? "" : "s"} came out of the tunnels`);
  }
  return n;
}

/** The rhynos that go through the portal with a traveller, found before they leave. */
export function rhynosAlong(player) {
  const r = R();
  let stone = false;
  try {
    stone = RHYNO_STONE.includes(heldItem(player)?.typeId ?? "");
  } catch {
    stone = false;
  }
  const out = [];
  for (const e of rhynosIn(player.dimension, { location: player.location, maxDistance: r.alongRange })) {
    let leashedTo;
    try {
      const l = e.getComponent("minecraft:leashable");
      leashedTo = l?.isLeashed ? l.leashHolder?.id : undefined;
    } catch {
      leashedTo = undefined;
    }
    const p = player.location;
    const dist = Math.hypot(e.location.x - p.x, e.location.y - p.y, e.location.z - p.z);
    if (comesAlong({ dist, leashedTo, tamed: isTamed(e) }, player.id, stone, r)) out.push(e);
  }
  return out;
}

/** Set them down beside the traveller, who has arrived (the ground there is loaded). */
export function bringAlong(player, along) {
  let i = 0;
  for (const e of along) {
    try {
      if (!e.isValid) continue;
      try {
        e.getComponent("minecraft:leashable")?.unleash();
      } catch {
        // no lead on it
      }
      e.teleport(alongSpot(player.location, i++, R()), { dimension: player.dimension });
      stats.along++;
    } catch (error) {
      reportError("rhyno along", error);
    }
  }
  return i;
}

function setDrilling(e, on) {
  try {
    if (e.getProperty(DRILLING) !== on) e.setProperty(DRILLING, on);
  } catch {
    // gone
  }
}

/** Each beat: a wild one standing still on rock drills at it for a moment (its beak spins, the rock grinds). */
export function tickRhynos() {
  const r = R();
  const now = system.currentTick;
  for (const [id, until] of drilling) {
    if (now < until) continue;
    drilling.delete(id);
    const e = world.getEntity(id);
    if (e?.isValid) setDrilling(e, false);
  }
  let herdChecked = false;
  for (const player of world.getAllPlayers()) {
    let d;
    try {
      d = player.dimension;
    } catch {
      continue;
    }
    if (d.id === SILEX && !herdChecked) {
      herdChecked = true;
      try {
        settleHerd(d);
      } catch (error) {
        reportError("rhyno herd", error);
      }
    }
    for (const e of rhynosIn(d, { location: player.location, maxDistance: r.drillRange })) {
      if (drilling.has(e.id)) {
        try {
          d.playSound("dig.stone", e.location, { volume: 0.7, pitch: 0.6 + Math.random() * 0.2 });
        } catch {
          // none
        }
        continue;
      }
      let onRock = false, moving = true;
      try {
        const v = e.getVelocity();
        moving = Math.hypot(v.x, v.z) > 0.02;
        const under = d.getBlock({ x: Math.floor(e.location.x), y: Math.floor(e.location.y - 0.2), z: Math.floor(e.location.z) });
        onRock = RHYNO_ROCK.has(under?.typeId ?? "");
      } catch {
        continue;
      }
      if (!drillsNow(onRock, moving, Math.random(), r)) continue;
      drilling.set(e.id, now + r.drillTicks);
      setDrilling(e, true);
      stats.drills++;
    }
  }
}

/** Bench only. */
export function rhynoDebug() {
  return { ...stats, drilling: drilling.size, herd: db.get(COL, KEY) };
}
