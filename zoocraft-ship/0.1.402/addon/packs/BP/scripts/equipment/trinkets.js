// Trinkets (0.1.402; rules equipment/trinketRules.js, the table data/trinkets.js).
import { system, EquipmentSlot, WeatherType } from "@minecraft/server";
import { BALANCE } from "../data/balance.js";
import { TRINKETS } from "../data/trinkets.js";
import { reportError } from "../core/log.js";
import { heldItem, message, onlinePlayers } from "../platform/mc.js";
import { cooldownLeft, heldRows, GROWN } from "./trinketRules.js";

const HELD = new Map(heldRows(TRINKETS));
const last = new Map(); // player id + item -> tick last used (memory only)

/** Every second: what a held trinket gives, and takes off. */
export function tickTrinkets() {
  if (!HELD.size) return;
  const ticks = BALANCE.trinkets.heldTicks;
  for (const p of onlinePlayers()) {
    try {
      const t = HELD.get(heldItem(p)?.typeId);
      if (!t) continue;
      for (const e of t.held ?? []) p.addEffect(e.effect, e.ticks ?? ticks, { amplifier: e.amplifier ?? 0, showParticles: false });
      for (const e of t.cure ?? []) if (p.getEffect(e)) p.removeEffect(e);
    } catch (error) {
      reportError("trinkets", error);
    }
  }
}

function useTrinket(player, typeId) {
  const u = TRINKETS[typeId]?.use;
  if (!u) return;
  const k = `${player.id}:${typeId}`;
  const wait = cooldownLeft(last.get(k), system.currentTick, u.cooldown);
  if (wait) return message(player, `§7Not yet. ${wait} second${wait === 1 ? "" : "s"} more.`);
  last.set(k, system.currentTick);
  for (const e of u.self ?? []) player.addEffect(e.effect, e.seconds * 20, { amplifier: e.amplifier ?? 0, showParticles: false });
  let n = 0;
  if (u.near) {
    for (const mob of player.dimension.getEntities({ location: player.location, maxDistance: u.near.range, families: u.near.families, excludeTypes: ["minecraft:player"] })) {
      try {
        for (const e of u.near.effects) mob.addEffect(e.effect, e.seconds * 20, { amplifier: e.amplifier ?? 0 });
        n++;
      } catch {
        // gone, or it takes no effects
      }
    }
  }
  for (const e of u.cure ?? []) if (player.getEffect(e)) player.removeEffect(e);
  if (u.grow) n += grow(player, u.grow);
  if (u.repair) n += repair(player);
  if (u.weather) {
    try {
      player.dimension.setWeather(WeatherType[u.weather.type], u.weather.seconds * 20);
    } catch {
      return message(player, "§7Nothing happens. The sky here does not listen.");
    }
  }
  if (u.sound) {
    try {
      player.dimension.playSound(u.sound, player.location, { volume: 1, pitch: u.pitch ?? 1 });
    } catch {
      // no sound
    }
  }
  if (u.say) message(player, `§7${u.say.replace("{n}", String(n)).replace("{s}", n === 1 ? "" : "s")}`);
}

// Crops within `range` (and a block up or down) brought to full growth. How many grew.
function grow(player, range) {
  const d = player.dimension;
  const c = { x: Math.floor(player.location.x), y: Math.floor(player.location.y), z: Math.floor(player.location.z) };
  let n = 0;
  for (let x = -range; x <= range; x++) {
    for (let z = -range; z <= range; z++) {
      for (let y = -1; y <= 1; y++) {
        try {
          const b = d.getBlock({ x: c.x + x, y: c.y + y, z: c.z + z });
          const full = b ? GROWN[b.typeId] : undefined;
          if (full === undefined || b.permutation.getState("growth") >= full) continue;
          b.setPermutation(b.permutation.withState("growth", full));
          n++;
        } catch {
          // not loaded, or not a crop after all
        }
      }
    }
  }
  return n;
}

// Everything worn and held made whole. How many things were mended.
function repair(player) {
  const eq = player.getComponent("minecraft:equippable");
  let n = 0;
  for (const slot of [EquipmentSlot.Head, EquipmentSlot.Chest, EquipmentSlot.Legs, EquipmentSlot.Feet, EquipmentSlot.Offhand]) {
    const it = eq?.getEquipment(slot);
    const dur = it?.getComponent("minecraft:durability");
    if (!dur || dur.damage <= 0) continue;
    dur.damage = 0;
    eq.setEquipment(slot, it);
    n++;
  }
  const inv = player.getComponent("minecraft:inventory")?.container;
  for (let i = 0; inv && i < 9; i++) {
    const it = inv.getItem(i);
    const dur = it?.getComponent("minecraft:durability");
    if (!dur || dur.damage <= 0) continue;
    dur.damage = 0;
    inv.setItem(i, it);
    n++;
  }
  return n;
}

/** One custom component for every trinket that is used: "zoocraft:trinket". */
export const trinketComponent = () => ({
  onUse(e) {
    const player = e.source;
    const typeId = e.itemStack?.typeId;
    if (player?.typeId !== "minecraft:player" || !typeId) return;
    system.runTimeout(() => {
      try {
        useTrinket(player, typeId);
      } catch (error) {
        reportError("trinket", error);
      }
    }, 1);
  },
});
