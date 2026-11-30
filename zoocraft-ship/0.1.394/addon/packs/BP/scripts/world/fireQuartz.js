// The Fire Quartz Block's heat (0.1.394; Austin's notes for Amanda, 29 Nov: "The blocks have an energy that renews
// itself. Allowing the firequartz to be infinite fuel in a furnace."). A fuel item is always used up, so the block
// heats the furnace standing on it instead: each second, a furnace, blast furnace or smoker on top of one that has
// something to smelt and no fuel is handed a little heat (zoocraft:fire_quartz_heat, one smelt's worth). The block
// is never used up.
import { ItemStack } from "@minecraft/server";
import { reportError } from "../core/log.js";
import { FURNACES, HEAT, needsHeat } from "./fireQuartzRules.js";

export function fireQuartzComponent() {
  return {
    /** @param {import("@minecraft/server").BlockComponentTickEvent} e */
    onTick(e) {
      try {
        const above = e.block.above();
        if (!above || !FURNACES.has(above.typeId)) return;
        const box = above.getComponent("minecraft:inventory")?.container;
        if (!box) return;
        if (needsHeat({ lit: above.typeId.includes("lit_"), input: box.getItem(0)?.typeId, fuel: box.getItem(1)?.typeId })) box.setItem(1, new ItemStack(HEAT, 1));
      } catch (error) {
        reportError("fire quartz heat", error);
      }
    },
  };
}
