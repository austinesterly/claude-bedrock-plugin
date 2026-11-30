// The Drill Beak Rhynos in the game (0.1.396; the plan is world/rhynoRules.js). A herd stands in the holes of Silex and
// drills at the rock; they follow stone, are tamed with it, walk on a lead, and go through the Silex portal with the
// traveller they follow. A crate makes a zoo animal of one (transport/carriers.js, data/species.js).
import { world, system } from "@minecraft/server";
import { BALANCE } from "../data/balance.js";
import { db } from "../persistence/db.js";
import { log, reportError } from "../core/log.js";
import { heldItem, message, giveItem } from "../platform/mc.js";
import { levelFor } from "../discovery/discovery.js";
import { SILEX } from "./silexRules.js";
import { WILD_RHYNO, RHYNO_STONE, RHYNO_ROCK, DRILLING, herdSpots, herdDue, spotsToFill, comesAlong, alongSpot, drillsNow, ZOO_RHYNO, RHYNO_MOUNT, MOUNTED, RHYNO_TOLD, rhynoGate, canDrill, drillCells } from "./rhynoRules.js";

const R = () => BALANCE.silex.rhynos;
const O = () => BALANCE.silex.origin;
const COL = "silex";
const KEY = "herd";
const drilling = new Map(); // rhyno id -> the tick it stops
const stats = { spawned: 0, along: 0, drills: 0, mounts: 0, cut: 0 };
const lastDrill = new Map(); // player id -> the tick they last drilled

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

/** 0.1.397: Amanda's two talks wait for the species to be seen (the Field Journal), and for her to have been told. */
export function rhynoNeeds(reward, bond) {
  if (reward?.needs !== "rhyno_seen" && reward?.needs !== RHYNO_TOLD) return true;
  let seen = false;
  try {
    seen = Boolean(bond?.player) && levelFor(bond.player, ZOO_RHYNO) >= 1;
  } catch {
    seen = false;
  }
  return rhynoGate(reward, seen, bond?.rewards?.[RHYNO_TOLD] !== undefined);
}

function isMounted(e) {
  try {
    return e.typeId === WILD_RHYNO && e.getProperty(MOUNTED) === true;
  } catch {
    return false;
  }
}

/** Whether this use is the Fire Quartz Mount held to a Rhyno (the answer is said after, in putMountOn). */
export function mountTry(target, held) {
  return held === RHYNO_MOUNT && target?.typeId === WILD_RHYNO;
}

/** The Fire Quartz Mount put on a tamed Rhyno: it is used up, and the Rhyno can be ridden from then on. */
export function putMountOn(player, rhyno) {
  if (isMounted(rhyno)) return message(player, "§7This Rhyno already wears a Fire Quartz Mount. Use it with an empty hand to climb on.");
  if (!isTamed(rhyno)) return message(player, "§7The Fire Quartz slides off: this Rhyno is wild. Feed it cobblestone or stone until it is tame, then try again.");
  try {
    const c = player.getComponent("minecraft:inventory")?.container;
    const slot = player.selectedSlotIndex;
    if (c?.getItem(slot)?.typeId !== RHYNO_MOUNT) return undefined;
    rhyno.triggerEvent("zoocraft:mount_on");
    c.setItem(slot, undefined);
    stats.mounts++;
    player.dimension.playSound("armor.equip_diamond", rhyno.location, { volume: 1, pitch: 0.8 });
    message(player, "§7The Fire Quartz wraps round the Rhyno and holds. Climb on with an empty hand. While you ride, use on the rock ahead (or under you) and it drills.");
  } catch (error) {
    reportError("rhyno mount", error);
  }
  return undefined;
}

/** The Rhyno a player rides, if it wears the mount. */
function riddenRhyno(player) {
  try {
    const on = player.getComponent("minecraft:riding")?.entityRidingOn;
    return on && isMounted(on) ? on : undefined;
  } catch {
    return undefined;
  }
}

/** A rider's use on a block: the Rhyno drills. Returns whether it was one (the use itself is then set aside). */
export function rhynoDrillBefore(e) {
  const player = e.player;
  const rhyno = riddenRhyno(player);
  if (!rhyno) return false;
  const now = system.currentTick;
  if (now - (lastDrill.get(player.id) ?? -100) < R().drillEvery) return true;
  lastDrill.set(player.id, now);
  system.run(() => {
    try {
      if (rhyno.isValid && player.isValid) drillStep(player, rhyno);
    } catch (error) {
      reportError("rhyno drill", error);
    }
  });
  return true;
}

function drillStep(player, rhyno) {
  const r = R();
  const d = rhyno.dimension;
  let n = 0;
  for (const cell of drillCells(rhyno.location, player.getViewDirection(), r)) {
    let block;
    try {
      block = d.getBlock(cell);
    } catch {
      continue;
    }
    if (!block || block.isAir) continue;
    let holds = false;
    try {
      holds = Boolean(block.getComponent("minecraft:inventory"));
    } catch {
      holds = false;
    }
    if (!canDrill(block.typeId, holds)) continue;
    block.setType("minecraft:air"); // nothing drops: the Rhyno eats it
    n++;
  }
  drilling.set(rhyno.id, system.currentTick + r.drillShow);
  setDrilling(rhyno, true);
  if (n > 0) {
    stats.cut += n;
    try {
      d.playSound("dig.stone", rhyno.location, { volume: 1, pitch: 0.55 + Math.random() * 0.15 });
    } catch {
      // none
    }
  }
}

/** A Rhyno going into a crate hands back the mount it wears. */
export function mountBack(player, wild) {
  if (!isMounted(wild)) return false;
  giveItem(player, RHYNO_MOUNT, 1);
  return true;
}

export function wireRhynos() {
  world.afterEvents.playerLeave.subscribe((e) => lastDrill.delete(e.playerId));
}

/** Bench only. */
export function rhynoDebug() {
  return { ...stats, drilling: drilling.size, herd: db.get(COL, KEY) };
}
