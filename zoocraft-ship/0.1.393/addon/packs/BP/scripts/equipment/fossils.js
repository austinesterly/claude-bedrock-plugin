// The three complete fossils (0.1.393; Austin's notes for Amanda, 30 Nov: "fossil pieces ... many different shapes
// that the player can put together to create complete dinosaur fossils"). A dinosaur's four pieces craft its fossil;
// used on the top of a block the skeleton stands there, facing whoever set it down; two hits pick it up again.
import { world, system, GameMode } from "@minecraft/server";
import { reportError } from "../core/log.js";
import { message, giveItem } from "../platform/mc.js";
import { FOSSILS, fossilOfDisplay, standYaw } from "../residents/rockRules.js";

const lastUse = new Map();
const hits = new Map();

function standUp(player, block, face, typeId) {
  const f = FOSSILS[typeId];
  if (!f) return;
  if (face !== "Up") return message(player, "§7Set the fossil down on top of a block.");
  const d = block.dimension;
  const at = { x: block.location.x + 0.5, y: block.location.y + 1, z: block.location.z + 0.5 };
  if (!d.getBlock(at)?.isAir) return message(player, "§7There is no room for the fossil there.");
  const inv = player.getComponent("minecraft:inventory")?.container;
  const slot = player.selectedSlotIndex;
  if (inv?.getItem(slot)?.typeId !== typeId) return;
  d.spawnEntity(f.display, at, { initialRotation: standYaw(player.getRotation().y) });
  if (player.getGameMode() !== GameMode.Creative) inv.setItem(slot, undefined);
  message(player, `§6${f.name}: §fstanding. Hit it twice to pick it up.`);
}

/** The fossil items' custom component (zoocraft:fossil). */
export function fossilComponent() {
  return {
    /** @param {import("@minecraft/server").ItemComponentUseOnEvent} e */
    onUseOn(e) {
      const player = /** @type {import("@minecraft/server").Player} */ (e.source);
      const block = e.block;
      const face = String(e.blockFace);
      const typeId = e.itemStack?.typeId;
      if (!player || !block || player.typeId !== "minecraft:player") return;
      const now = system.currentTick;
      if (now - (lastUse.get(player.id) ?? -100) < 10) return; // a held button asks once
      lastUse.set(player.id, now);
      system.run(() => {
        try {
          if (block.isValid && player.isValid) standUp(player, block, face, typeId);
        } catch (error) {
          reportError("fossil stand", error);
        }
      });
    },
  };
}

/** Two hits by a player pick a standing fossil up. */
export function wireFossils() {
  world.afterEvents.entityHitEntity.subscribe((e) => {
    const fossil = e.hitEntity;
    const player = /** @type {import("@minecraft/server").Player} */ (e.damagingEntity);
    const f = fossil ? fossilOfDisplay(fossil.typeId) : undefined;
    if (!f || player?.typeId !== "minecraft:player" || !fossil.isValid) return;
    try {
      const tick = system.currentTick;
      const first = hits.get(player.id);
      if (!first || first.id !== fossil.id || tick - first.tick > 60) {
        hits.set(player.id, { id: fossil.id, tick });
        message(player, `§7Hit it again to pick the ${f.name} up.`);
        return;
      }
      hits.delete(player.id);
      fossil.remove();
      giveItem(player, f.item, 1);
      message(player, `§6${f.name}: §fpicked up.`);
    } catch (error) {
      reportError("fossil hit", error);
    }
  });
}
