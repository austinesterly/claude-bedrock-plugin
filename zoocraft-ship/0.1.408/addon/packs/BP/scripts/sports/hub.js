// The Sports dimension in the game (0.1.407; the plan is sports/hubRules.js). Once Don L. has told a player his dream,
// a frame of Stripped Oak Wood they light with a Flint and Steel fills with a brown portal; standing in it takes a
// player to the clubhouse in its own dimension, built once from the plan, and the frame that stands on the dais
// there takes them back to where they came from.
import { world, system, ListBlockVolume, BlockVolume, BlockPermutation, GameMode } from "@minecraft/server";
import { BALANCE } from "../data/balance.js";
import { db } from "../persistence/db.js";
import { log, reportError } from "../core/log.js";
import { message } from "../platform/mc.js";
import { AXIS, lightPortal, portalStep, neighbours, portalStillWhole, readBack, writeBack } from "../fishing/portalRules.js";
import { withLoadedIn } from "../fishing/islands.js";
import { bondOf } from "../residents/bonds.js";
import { SPORTS, SPORTS_PORTAL, SPORTS_FRAME, LIGHTERS, SPORTS_BACK, HUB_V, SPOTS, hubArea, hubBatches, hubClears, hubSigns, returnPortal, dreamKnown } from "./hubRules.js";

const K = () => BALANCE.sports;
const COL = "sports";
const KEY = "hub";
const states = new Map(); // player id -> { t, held, going }
const toldAt = new Map(); // player id -> the tick they were last told how the frame stands
let building; // the one build under way
const stats = { blocks: 0, batches: 0, signs: 0, sites: {} };

const O = () => K().origin;
const at = (o) => ({ x: O().x + o.x, y: O().y + o.y, z: O().z + o.z });

export function sportsDimension() {
  try {
    return world.getDimension(SPORTS);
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

// The signs by the tunnels: set, written and waxed (a sign's words are part of the hall, like its walls).
function setSigns(d) {
  for (const s of hubSigns()) {
    const p = at(s.sign);
    try {
      const block = d.getBlock(p);
      if (!block) continue;
      block.setPermutation(BlockPermutation.resolve("minecraft:standing_sign", { ground_sign_direction: s.turn }));
      const sign = block.getComponent("minecraft:sign");
      sign?.setText(s.text);
      sign?.setWaxed(true);
      stats.signs++;
    } catch (error) {
      reportError("sports sign", error);
    }
  }
}

// The games' own halls (0.1.408): each a plan built after the clubhouse, and again when its plan changes.
//   { key, v, area(), batches(), clears(), after(d, at) }   clears: boxes emptied first when an older plan stood there
const sites = [];

/** A game's hall joins the things built with the clubhouse. */
export function addSite(site) {
  sites.push(site);
}

const siteDue = (s) => db.get(COL, s.key)?.v !== s.v;
const anythingDue = () => db.get(COL, KEY)?.v !== HUB_V || sites.some(siteDue);

async function buildSite(d, s) {
  const area = s.area();
  const o = O();
  await withLoadedIn(d, `zc_sports_${s.key}`, { x: o.x + area.from.x, z: o.z + area.from.z }, { x: o.x + area.to.x, z: o.z + area.to.z }, async () => {
    let blocks = 0;
    if (db.get(COL, s.key)) {
      for (const box of s.clears?.() ?? []) {
        d.fillBlocks(new BlockVolume(at(box.from), at(box.to)), "minecraft:air");
        await system.waitTicks(1);
      }
    }
    const batches = s.batches();
    for (let i = 0; i < batches.length; i++) {
      const b = batches[i];
      d.fillBlocks(new ListBlockVolume(b.cells.map(at)), b.id);
      blocks += b.cells.length;
      if (i % K().batchesPerTick === K().batchesPerTick - 1) await system.waitTicks(1);
    }
    s.after?.(d, at);
    db.put(COL, { id: s.key, v: s.v });
    stats.sites[s.key] = blocks;
    log(`sports: ${s.key} built (${blocks} blocks in ${batches.length} lists)`);
  });
}

/** The clubhouse and the games' halls, built once a plan (and again when a plan changes). */
export function ensureHub() {
  if (!anythingDue()) return Promise.resolve(true);
  if (building) return building;
  const d = sportsDimension();
  if (!d) return Promise.reject(new Error("no Sports dimension"));
  building = (async () => {
    if (db.get(COL, KEY)?.v !== HUB_V) await buildHall(d);
    for (const s of sites) if (siteDue(s)) await buildSite(d, s);
    return true;
  })().finally(() => {
    building = undefined;
  });
  return building;
}

function buildHall(d) {
  const area = hubArea();
  const o = O();
  return withLoadedIn(d, "zc_sports_hub", { x: o.x + area.from.x, z: o.z + area.from.z }, { x: o.x + area.to.x, z: o.z + area.to.z }, async () => {
    if (db.get(COL, KEY)) {
      // over an older plan of itself: what the new plan leaves empty is emptied
      const gone = hubClears();
      if (gone.length) d.fillBlocks(new ListBlockVolume(gone.map(at)), "minecraft:air");
    }
    const batches = hubBatches();
    for (let i = 0; i < batches.length; i++) {
      const b = batches[i];
      d.fillBlocks(new ListBlockVolume(b.cells.map(at)), b.id);
      stats.blocks += b.cells.length;
      stats.batches++;
      if (i % K().batchesPerTick === K().batchesPerTick - 1) await system.waitTicks(1);
    }
    const rp = returnPortal();
    d.fillBlocks(new ListBlockVolume(rp.inside.map(at)), BlockPermutation.resolve(SPORTS_PORTAL, { [AXIS]: rp.axis }));
    setSigns(d);
    db.put(COL, { id: KEY, v: HUB_V });
    log(`sports: the clubhouse built (${stats.blocks} blocks in ${stats.batches} lists, ${stats.signs} signs)`);
    return true;
  });
}

function inPortal(player) {
  try {
    const d = player.dimension;
    const l = player.location;
    const x = Math.floor(l.x);
    const z = Math.floor(l.z);
    return blockId(d, x, Math.floor(l.y), z) === SPORTS_PORTAL || blockId(d, x, Math.floor(l.y + 1.2), z) === SPORTS_PORTAL;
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
    player.camera.fade({ fadeColor: { red: 0.42, green: 0.27, blue: 0.14 }, fadeTime: { fadeInTime: 0.3, holdTime: 0.4, fadeOutTime: 0.8 } });
  } catch {
    // no camera control here
  }
}

function arriveSpot() {
  const a = SPOTS.arrive;
  return { pos: at(a), ry: a.ry };
}

const areaName = (what, player) => `zc_sports_${what}_${player.id}`.replace(/-/g, "m");

async function toSports(player) {
  const from = player.dimension;
  await ensureHub();
  if (!inPortal(player) || player.dimension.id !== from.id) return false; // stepped out while it was built
  const d = sportsDimension();
  if (!d) return false;
  let ry = 0;
  try {
    ry = player.getRotation().y;
  } catch {
    ry = 0;
  }
  player.setDynamicProperty(SPORTS_BACK, writeBack(from.id, player.location, ry));
  unmount(player);
  fade(player);
  const a = arriveSpot();
  await withLoadedIn(d, areaName("in", player), { x: a.pos.x - 8, z: a.pos.z - 8 }, { x: a.pos.x + 8, z: a.pos.z + 8 }, () => {
    player.teleport(a.pos, { dimension: d, rotation: { x: 0, y: a.ry } });
  });
  play(player, "portal.travel", 0.35);
  return true;
}

/** Home from the clubhouse: where they went in, else their spawn point, else the world's. */
export async function leaveSports(player) {
  let back;
  try {
    back = readBack(player.getDynamicProperty(SPORTS_BACK));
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
  const bx = Math.floor(back.x);
  const bz = Math.floor(back.z);
  await withLoadedIn(d, areaName("out", player), { x: bx - 8, z: bz - 8 }, { x: bx + 8, z: bz + 8 }, () => {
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
  const trip = player.dimension.id === SPORTS ? leaveSports(player) : toSports(player);
  trip
    .then((went) => {
      st.going = false;
      if (went) st.held = true;
      st.t = 0;
    })
    .catch((error) => {
      st.going = false;
      st.t = 0;
      st.held = true;
      log(`sports portal: ${player.name} couldn't go through: ${error}`);
      message(player, "§7The portal flickers. Step out and in again to try once more.");
    });
}

/** Every 4 ticks: who stands in a sports portal, and who has fallen out of the clubhouse. */
export function tickSports() {
  const k = K();
  let here = false;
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
    if (dimId === SPORTS) {
      here = true;
      if (player.location.y < O().y + k.voidY) {
        // out of the building and falling: back on the dais (the hall is loaded: they have just left it)
        const a = arriveSpot();
        st.going = true;
        withLoadedIn(player.dimension, areaName("fall", player), { x: a.pos.x - 8, z: a.pos.z - 8 }, { x: a.pos.x + 8, z: a.pos.z + 8 }, () => {
          player.teleport(a.pos, { rotation: { x: 0, y: a.ry } });
        })
          .catch((error) => reportError("sports fall", error))
          .finally(() => {
            st.going = false;
          });
        continue;
      }
    }
    const inside = inPortal(player);
    const was = st.t;
    const r = portalStep(st, inside, creative(player), 4, k);
    st.t = r.st.t;
    st.held = r.st.held;
    if (inside && !st.held && was === 0) {
      // a frame of wood can burn away with nobody breaking it: a portal left without its frame goes out here
      const l = player.location;
      checkAround(player.dimension, { x: Math.floor(l.x), y: Math.floor(l.y) + 1, z: Math.floor(l.z) });
      play(player, "portal.trigger", 0.25);
      if (dimId !== SPORTS) {
        if (anythingDue()) message(player, "§7The portal hums. Stay in it: the way to the clubhouse is being made ready, and it takes a moment.");
        ensureHub().catch((error) => reportError("sports hub", error)); // built while they wait
      }
    }
    if (r.go) go(player, st);
  }
  // someone who was already here when the plan changed: the new hall is built round them
  if (here && !building && anythingDue()) ensureHub().catch((error) => reportError("sports hub", error));
}

/**
 * A Flint and Steel (or a Fire Charge) used on Stripped Oak Wood by someone who has heard Don L.'s dream: the frame it
 * is part of lights. Returns whether the lighter was used up on that (so the wood does not catch fire).
 */
export function lightSportsFrame(e) {
  const block = e.block;
  if (!SPORTS_FRAME.has(block?.typeId ?? "") || !LIGHTERS.has(e.itemStack?.typeId ?? "")) return false;
  const player = e.player;
  if (!dreamKnown(bondOf("don_l", player.id))) return false; // nobody has told them of the place: fire, as ever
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
  const portal = lightPortal((x, y, z) => blockId(d, x, y, z), start, look, K().frame, SPORTS_FRAME);
  if (!portal) {
    const now = system.currentTick;
    if (now - (toldAt.get(player.id) ?? -1000) >= K().tellEvery) {
      toldAt.set(player.id, now);
      message(player, "§7Stripped Oak Wood makes the portal from Don L.'s dream when it stands as an upright frame, 4 by 5 or bigger, empty in the middle. Light the inside of the frame.");
    }
    return true; // no fire on the frame they are building
  }
  system.run(() => {
    try {
      d.fillBlocks(new ListBlockVolume(portal.cells), BlockPermutation.resolve(SPORTS_PORTAL, { [AXIS]: portal.axis }), { blockFilter: { includeTypes: ["minecraft:air"] } });
      d.playSound("fire.ignite", start, { volume: 1, pitch: 0.8 });
      d.playSound("portal.trigger", start, { volume: 0.4, pitch: 1.1 });
    } catch (error) {
      reportError("sports portal", error);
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
    if (perm?.type.id !== SPORTS_PORTAL) continue;
    const axis = /** @type {string} */ (perm.getState(/** @type {any} */ (AXIS)) ?? "x");
    const { cells, whole } = portalStillWhole(get, n, axis, K().frame, SPORTS_FRAME, SPORTS_PORTAL);
    if (!whole) {
      try {
        d.fillBlocks(new ListBlockVolume(cells), "minecraft:air", { blockFilter: { includeTypes: [SPORTS_PORTAL] } });
      } catch (error) {
        reportError("sports portal", error);
      }
    }
  }
}

/** A sports portal goes out when its frame of Stripped Oak Wood is broken (or burns, or is blown up). */
export function wireSports() {
  world.afterEvents.playerBreakBlock.subscribe((e) => {
    const id = e.brokenBlockPermutation.type.id;
    if (id !== SPORTS_PORTAL && !SPORTS_FRAME.has(id)) return;
    system.run(() => checkAround(e.dimension, e.block.location));
  });
  world.afterEvents.blockExplode.subscribe((e) => {
    const id = e.explodedBlockPermutation.type.id;
    if (id !== SPORTS_PORTAL && !SPORTS_FRAME.has(id)) return;
    system.run(() => checkAround(e.dimension, e.block.location));
  });
  world.afterEvents.playerLeave.subscribe((e) => {
    states.delete(e.playerId);
    toldAt.delete(e.playerId);
  });
}

/** Bench only. */
export function sportsDebug() {
  return { built: db.get(COL, KEY)?.v, building: Boolean(building), ...stats, states: [...states.values()] };
}
