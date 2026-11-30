// Silex in the game (0.1.395; the plan is world/silexRules.js). A frame of Fire Quartz Blocks lit with a Flint and
// Steel fills with portal; standing in it takes a player to Amanda's small planet in its own dimension, built once from
// the plan, and the frame that stands there takes them back to where they came from.
import { world, system, BlockVolume, ListBlockVolume, BlockPermutation, GameMode } from "@minecraft/server";
import { BALANCE } from "../data/balance.js";
import { db } from "../persistence/db.js";
import { log, reportError } from "../core/log.js";
import { message } from "../platform/mc.js";
import { AXIS, lightPortal, portalStep, neighbours, portalStillWhole, readBack, writeBack } from "../fishing/portalRules.js";
import { withLoadedIn } from "../fishing/islands.js";
import { rhynosAlong, bringAlong } from "./rhynos.js";
import { SILEX, FIRE_QUARTZ_BLOCK, SILEX_PORTAL, SILEX_FRAME, LIGHTERS, SILEX_BACK, PLANET_V, CRUST, column, planetChunks, arrival } from "./silexRules.js";

const K = () => BALANCE.silex;
const COL = "silex";
const KEY = "planet";
const states = new Map(); // player id -> { t, held, going }
const told = new Set();
let building; // the one build under way
const stats = { columns: 0, fills: 0, ticks: 0 };

const O = () => K().origin;
const at = (o) => ({ x: O().x + o.x, y: O().y + o.y, z: O().z + o.z });

export function silexDimension() {
  try {
    return world.getDimension(SILEX);
  } catch {
    return undefined;
  }
}

function blockId(d, x, y, z) {
  try {
    return d.getBlock({ x, y, z })?.typeId;
  } catch {
    return undefined;
  }
}

function creative(player) {
  try {
    return player.getGameMode() === GameMode.Creative;
  } catch {
    return false;
  }
}

function play(player, sound, volume = 1) {
  try {
    player.playSound(sound, { volume });
  } catch {
    // none
  }
}

// A quarter of the planet at a time: its chunks loaded, its columns set bottom up, a few each tick.
async function buildQuarter(d, sx, sz) {
  const k = K();
  const o = O();
  const n = Math.ceil(k.r / 16) * 16;
  const from = { x: o.x + (sx < 0 ? -n : 0), z: o.z + (sz < 0 ? -n : 0) };
  const to = { x: from.x + n - 1, z: from.z + n - 1 };
  await withLoadedIn(d, `zc_silex_${sx < 0 ? "w" : "e"}${sz < 0 ? "n" : "s"}`, from, to, async () => {
    let since = 0;
    for (const [cx, cz] of planetChunks(k)) {
      if (cx < 0 !== sx < 0 || cz < 0 !== sz < 0) continue;
      for (let dx = 0; dx < 16; dx++) {
        for (let dz = 0; dz < 16; dz++) {
          const x = cx * 16 + dx, z = cz * 16 + dz;
          const c = column(x, z, k);
          if (!c) continue;
          for (const [y0, y1, id] of c.runs) {
            d.fillBlocks(new BlockVolume({ x: o.x + x, y: o.y + y0, z: o.z + z }, { x: o.x + x, y: o.y + y1, z: o.z + z }), id);
            stats.fills++;
          }
          stats.columns++;
          if (++since >= k.columnsPerTick) {
            since = 0;
            stats.ticks++;
            await system.waitTicks(1);
          }
        }
      }
    }
  });
}

/** The planet, built once a plan (and again when the plan changes). */
export function ensurePlanet() {
  if (db.get(COL, KEY)?.v === PLANET_V) return Promise.resolve(true);
  if (building) return building;
  const d = silexDimension();
  if (!d) return Promise.reject(new Error("no Silex dimension"));
  building = (async () => {
    // the quarter the way in stands in last, so the way back is set on finished ground
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) await buildQuarter(d, sx, sz);
    const o = O();
    await withLoadedIn(d, "zc_silex_in", { x: o.x - 8, z: o.z - 8 }, { x: o.x + 8, z: o.z + 8 }, () => {
      const a = arrival(K());
      d.fillBlocks(new ListBlockVolume(a.pad.map(at)), CRUST);
      d.fillBlocks(new ListBlockVolume(a.frame.map(at)), FIRE_QUARTZ_BLOCK);
      d.fillBlocks(new ListBlockVolume(a.inside.map(at)), BlockPermutation.resolve(SILEX_PORTAL, { [AXIS]: a.axis }));
    });
    db.put(COL, { id: KEY, v: PLANET_V });
    log(`silex: the planet built (${stats.columns} columns, ${stats.fills} fills, ${stats.ticks} ticks)`);
    return true;
  })().finally(() => {
    building = undefined;
  });
  return building;
}

function inPortal(player) {
  try {
    const d = player.dimension;
    const l = player.location;
    const x = Math.floor(l.x);
    const z = Math.floor(l.z);
    return blockId(d, x, Math.floor(l.y), z) === SILEX_PORTAL || blockId(d, x, Math.floor(l.y + 1.2), z) === SILEX_PORTAL;
  } catch {
    return false;
  }
}

function unmount(player) {
  try {
    const on = player.getComponent("minecraft:riding")?.entityRidingOn;
    on?.getComponent("minecraft:rideable")?.ejectRider(player);
  } catch {
    // not riding
  }
}

function fade(player) {
  try {
    player.camera.fade({ fadeColor: { red: 0.75, green: 0.12, blue: 0.08 }, fadeTime: { fadeInTime: 0.3, holdTime: 0.4, fadeOutTime: 0.8 } });
  } catch {
    // no camera control here
  }
}

function arriveSpot() {
  const a = arrival(K());
  return { pos: at(a.spot), ry: a.ry };
}

async function toSilex(player) {
  const from = player.dimension;
  await ensurePlanet();
  if (!inPortal(player) || player.dimension.id !== from.id) return false; // stepped out while it was built
  const d = silexDimension();
  if (!d) return false;
  let ry = 0;
  try {
    ry = player.getRotation().y;
  } catch {
    ry = 0;
  }
  player.setDynamicProperty(SILEX_BACK, writeBack(from.id, player.location, ry));
  unmount(player);
  fade(player);
  const a = arriveSpot();
  await withLoadedIn(d, `zc_silex_in_${player.id}`.replace(/-/g, "m"), { x: a.pos.x - 8, z: a.pos.z - 8 }, { x: a.pos.x + 8, z: a.pos.z + 8 }, () => {
    player.teleport(a.pos, { dimension: d, rotation: { x: 0, y: a.ry } });
  });
  play(player, "portal.travel", 0.35);
  return true;
}

/** Home from Silex: where they went in, else their spawn point, else the world's. */
export async function leaveSilex(player) {
  let back;
  try {
    back = readBack(player.getDynamicProperty(SILEX_BACK));
  } catch {
    back = undefined;
  }
  let high = false;
  if (!back) {
    let sp;
    try {
      sp = player.getSpawnPoint();
    } catch {
      sp = undefined;
    }
    const w = world.getDefaultSpawnLocation();
    back = sp ? { d: sp.dimension.id, x: sp.x + 0.5, y: sp.y, z: sp.z + 0.5, ry: 0 } : { d: "minecraft:overworld", x: w.x + 0.5, y: w.y > 320 ? 120 : w.y, z: w.z + 0.5, ry: 0 };
    high = !sp && w.y > 320;
  }
  unmount(player);
  fade(player);
  const d = world.getDimension(back.d);
  const bx = Math.floor(back.x), bz = Math.floor(back.z);
  await withLoadedIn(d, `zc_silex_out_${player.id}`.replace(/-/g, "m"), { x: bx - 8, z: bz - 8 }, { x: bx + 8, z: bz + 8 }, () => {
    player.teleport({ x: back.x, y: back.y, z: back.z }, { dimension: d, rotation: { x: 0, y: back.ry } });
  });
  if (high) {
    try {
      player.addEffect("slow_falling", 400, { showParticles: false });
    } catch {
      // none
    }
  }
  play(player, "portal.travel", 0.35);
  return true;
}

function go(player, st) {
  st.going = true;
  const along = rhynosAlong(player); // 0.1.396: the Drill Beak Rhynos on their lead, tamed, or following their stone
  const trip = player.dimension.id === SILEX ? leaveSilex(player) : toSilex(player);
  trip
    .then((went) => {
      st.going = false;
      if (went) bringAlong(player, along);
      if (went) st.held = true;
      st.t = 0;
    })
    .catch((error) => {
      st.going = false;
      st.t = 0;
      st.held = true;
      log(`silex portal: ${player.name} couldn't go through: ${error}`);
      message(player, "§7The portal flickers. Step out and in again to try once more.");
    });
}

/** Each beat: who stands in a Silex portal, and who has fallen off the planet. */
export function tickSilex() {
  const k = K();
  for (const player of world.getAllPlayers()) {
    let st = states.get(player.id);
    if (!st) states.set(player.id, (st = { t: 0, held: false, going: false }));
    if (st.going) continue;
    let dimId;
    try {
      dimId = player.dimension.id;
    } catch {
      continue;
    }
    if (dimId === SILEX && player.location.y < O().y + k.voidY) {
      // off the edge: back beside the way in (the ground there is loaded: they have just left it)
      const a = arriveSpot();
      st.going = true;
      withLoadedIn(player.dimension, `zc_silex_fall_${player.id}`.replace(/-/g, "m"), { x: a.pos.x - 8, z: a.pos.z - 8 }, { x: a.pos.x + 8, z: a.pos.z + 8 }, () => {
        player.teleport(a.pos, { rotation: { x: 0, y: a.ry } });
      })
        .catch((error) => reportError("silex fall", error))
        .finally(() => {
          st.going = false;
        });
      continue;
    }
    const inside = inPortal(player);
    const was = st.t;
    const r = portalStep(st, inside, creative(player), 4, k);
    st.t = r.st.t;
    st.held = r.st.held;
    if (inside && !st.held && was === 0) {
      play(player, "portal.trigger", 0.25);
      if (dimId !== SILEX) {
        if (db.get(COL, KEY)?.v !== PLANET_V) message(player, "§7The portal hums. Stay in it: the way to Silex is opening for the first time, and it takes a minute.");
        ensurePlanet().catch((error) => reportError("silex planet", error)); // built while they wait
      }
    }
    if (r.go) go(player, st);
  }
}

/** A Flint and Steel (or a Fire Charge) used on a Fire Quartz Block: the frame it is part of lights. Returns whether it did. */
export function lightFireQuartzFrame(e) {
  const block = e.block;
  if (block?.typeId !== FIRE_QUARTZ_BLOCK || !LIGHTERS.has(e.itemStack?.typeId ?? "")) return false;
  const player = e.player;
  const d = block.dimension;
  const f = String(e.blockFace);
  const step = { Up: [0, 1, 0], Down: [0, -1, 0], North: [0, 0, -1], South: [0, 0, 1], East: [1, 0, 0], West: [-1, 0, 0] }[f] ?? [0, 1, 0];
  const start = { x: block.location.x + step[0], y: block.location.y + step[1], z: block.location.z + step[2] };
  let look;
  try {
    look = player.getViewDirection();
  } catch {
    look = { x: 0, y: 0, z: 1 };
  }
  const portal = lightPortal((x, y, z) => blockId(d, x, y, z), start, look, K().frame, SILEX_FRAME);
  if (!portal) {
    if (told.has(player.id)) return false; // a second try: the lighter does what it always does
    told.add(player.id);
    message(player, "§7Fire Quartz Blocks make a portal when they stand as an upright frame, 4 by 5 or bigger, empty in the middle. Light the inside of the frame.");
    return true;
  }
  system.run(() => {
    try {
      d.fillBlocks(new ListBlockVolume(portal.cells), BlockPermutation.resolve(SILEX_PORTAL, { [AXIS]: portal.axis }), { blockFilter: { includeTypes: ["minecraft:air"] } });
      d.playSound("fire.ignite", start, { volume: 1, pitch: 0.9 });
      d.playSound("portal.trigger", start, { volume: 0.4, pitch: 0.8 });
    } catch (error) {
      reportError("silex portal", error);
    }
  });
  return true;
}

function checkAround(d, p) {
  const get = (x, y, z) => blockId(d, x, y, z);
  for (const n of neighbours(p)) {
    let perm;
    try {
      perm = d.getBlock(n)?.permutation;
    } catch {
      continue;
    }
    if (perm?.type.id !== SILEX_PORTAL) continue;
    const axis = /** @type {string} */ (perm.getState(/** @type {any} */ (AXIS)) ?? "x");
    const { cells, whole } = portalStillWhole(get, n, axis, K().frame, SILEX_FRAME, SILEX_PORTAL);
    if (!whole) {
      try {
        d.fillBlocks(new ListBlockVolume(cells), "minecraft:air", { blockFilter: { includeTypes: [SILEX_PORTAL] } });
      } catch (error) {
        reportError("silex portal", error);
      }
    }
  }
}

/** A Silex portal goes out when its frame of Fire Quartz Blocks is broken. */
export function wireSilex() {
  world.afterEvents.playerBreakBlock.subscribe((e) => {
    const id = e.brokenBlockPermutation.type.id;
    if (id !== SILEX_PORTAL && id !== FIRE_QUARTZ_BLOCK) return;
    system.run(() => checkAround(e.dimension, e.block.location));
  });
  world.afterEvents.blockExplode.subscribe((e) => {
    const id = e.explodedBlockPermutation.type.id;
    if (id !== SILEX_PORTAL && id !== FIRE_QUARTZ_BLOCK) return;
    system.run(() => checkAround(e.dimension, e.block.location));
  });
  world.afterEvents.playerLeave.subscribe((e) => states.delete(e.playerId));
}

/** Bench only. */
export function silexDebug() {
  return { built: db.get(COL, KEY)?.v, building: Boolean(building), ...stats };
}
