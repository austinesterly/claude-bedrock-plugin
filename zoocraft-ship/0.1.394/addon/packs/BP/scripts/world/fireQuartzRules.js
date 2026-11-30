// The Fire Quartz Block's heat (0.1.394): what counts as a furnace, and when one is handed heat. No engine calls here.

export const HEAT = "zoocraft:fire_quartz_heat";
/** The smelting blocks, lit or not. */
export const FURNACES = new Set(["furnace", "lit_furnace", "blast_furnace", "lit_blast_furnace", "smoker", "lit_smoker"].map((n) => `minecraft:${n}`));

/** Whether the furnace on the block is handed heat now: something to smelt, nothing burning, nothing in the fuel slot. */
export function needsHeat(o) {
  return Boolean(o.input) && !o.lit && !o.fuel;
}
