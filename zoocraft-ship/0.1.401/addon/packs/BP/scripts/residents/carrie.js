// Carrie's lantern, compass, favour and whistle (0.1.401; rules residents/carrieRules.js).
import { system, world, BlockVolume } from "@minecraft/server";
import { BALANCE } from "../data/balance.js";
import { residentById } from "../data/residents.js";
import { db } from "../persistence/db.js";
import { reportError } from "../core/log.js";
import { bondOf } from "./bonds.js";
import { bondLine } from "./bondRules.js";
import { ORES } from "./workRules.js";
import { allResidents, followWhy, followMe, stopFollowing } from "./residents.js";
import { allParks } from "../park/park.js";
import { heldItem, message, onlinePlayers } from "../platform/mc.js";
import { CARRIE, LANTERN, walkAsked, walkGate, walkDone, walkText, nearestOres, compassLines, whistleCall } from "./carrieRules.js";

const G = () => BALANCE.carrie;
const COL = "carrieWalk";
const ORE_TYPES = Object.keys(ORES);

/** Whether this player has led the sunset walk. */
export const walkedFor = (playerId) => Boolean(playerId) && Boolean(db.get(COL, playerId)?.done);
/** For rewardRules.js. */
export const walkNeeds = (reward, bond) => walkGate(reward, walkedFor(bond?.player));

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

function walkFacts(player) {
  const at = player.location;
  const dimId = player.dimension.id;
  let gateDist;
  for (const park of allParks()) {
    const e = park.entrance;
    if (!e || e.dimension !== dimId) continue;
    const d = dist(at, { x: e.x + 0.5, y: e.y, z: e.z + 0.5 });
    if (gateDist === undefined || d < gateDist) gateDist = d;
  }
  const followers = [];
  for (const rec of allResidents()) if (rec.state === "following" && rec.follow?.player === player.id && rec.dimension === dimId) followers.push(dist(at, rec.pos));
  return { asked: walkAsked(bondOf(CARRIE, player.id)), done: walkedFor(player.id), time: world.getTimeOfDay(), gateDist, followers };
}

/** Every second: the lantern's light, and the favour looked for. */
export function tickCarrie() {
  const g = G();
  for (const p of onlinePlayers()) {
    try {
      if (heldItem(p)?.typeId === LANTERN) p.addEffect("night_vision", g.lantern.ticks, { amplifier: 0, showParticles: false });
      if (system.currentTick % 40 >= 20) continue;
      if (walkDone(walkFacts(p), g.walk)) {
        db.put(COL, { id: p.id, done: true, day: world.getDay() });
        message(p, `§7Three neighbours stand with you at the zoo's gate as the sun goes down, and nobody is lost. ${residentById(CARRIE).name} will want to hear about it.`);
      }
    } catch (error) {
      reportError("carrie", error);
    }
  }
}

/** The button on her menu while the favour is open, or undefined. */
export function walkButton(player) {
  return walkAsked(bondOf(CARRIE, player.id)) && !walkedFor(player.id) ? "Ask about the sunset walk" : undefined;
}

export function walkTalk(player) {
  const res = residentById(CARRIE);
  message(player, `§f${res.name}: §7"${bondLine(res, "walkAgain")}"`);
  message(player, `§7Right now ${walkText(walkFacts(player), G().walk)}`);
}

function useCompass(player) {
  const g = G().compass;
  const at = player.location;
  const c = { x: Math.floor(at.x), y: Math.floor(at.y), z: Math.floor(at.z) };
  const cells = [];
  const d = player.dimension;
  const lo = Math.max(d.heightRange.min, c.y - g.range);
  const hi = Math.min(d.heightRange.max - 1, c.y + g.range);
  for (const p of d.getBlocks(new BlockVolume({ x: c.x - g.range, y: lo, z: c.z - g.range }, { x: c.x + g.range, y: hi, z: c.z + g.range }), { includeTypes: ORE_TYPES }, true).getBlockLocationIterator()) {
    const b = d.getBlock(p);
    if (b) cells.push({ x: p.x, y: p.y, z: p.z, typeId: b.typeId });
  }
  for (const line of compassLines(nearestOres(cells, at, g.kinds), at, g.range)) message(player, line);
}

function useWhistle(player) {
  const g = G().whistle;
  const d = player.dimension;
  try {
    d.playSound("note.flute", player.location, { volume: 1, pitch: player.isSneaking ? 0.8 : 1.6 });
  } catch {
    // no sound
  }
  if (player.isSneaking) {
    let n = 0;
    for (const rec of allResidents()) if (rec.follow?.player === player.id && stopFollowing(player, rec)) n++;
    return message(player, n ? `§7You blow a low note. ${n} neighbour${n === 1 ? " goes" : "s go"} on their way.` : "§7You blow a low note. Nobody was following you.");
  }
  const rows = [];
  const byId = new Map();
  for (const rec of allResidents()) {
    if (rec.dimension !== d.id || rec.state === "following") continue;
    byId.set(rec.id, rec);
    rows.push({ id: rec.id, dist: dist(player.location, rec.pos), ok: !followWhy(player, rec) });
  }
  const names = [];
  for (const id of whistleCall(rows, g)) if (!followMe(player, byId.get(id))) names.push(residentById(id).name);
  message(player, names.length ? `§7You blow the whistle. ${names.join(", ")} fall${names.length === 1 ? "s" : ""} in behind you. Blow it sneaking to send them on their way.` : `§7You blow the whistle. No friend within ${g.range} blocks is free to follow.`);
}

const used = (fn, what) => ({
  onUse(e) {
    const player = e.source;
    if (player?.typeId !== "minecraft:player") return;
    system.runTimeout(() => {
      try {
        fn(player);
      } catch (error) {
        reportError(what, error);
      }
    }, 1);
  },
});
export const compassComponent = () => used(useCompass, "miner's compass");
export const whistleComponent = () => used(useWhistle, "leader's whistle");

/** Bench only. */
export const carrieDebug = (player, force) => {
  if (force) db.put(COL, { id: player.id, done: true, day: world.getDay() });
  return { ...walkFacts(player), held: heldItem(player)?.typeId, fx: player.getEffect("night_vision")?.duration };
};
