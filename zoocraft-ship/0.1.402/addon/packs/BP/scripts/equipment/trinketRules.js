// Trinkets (0.1.402, pure): the residents' reward items that do one plain thing, told as data in data/trinkets.js.
//   held: [{ effect, amplifier }]  given while the item is in the main hand (for BALANCE.trinkets.heldTicks)
//   cure: ["poison"]               effects taken off while it is held
//   use: { cooldown (seconds), self: [{ effect, seconds, amplifier }], near: { range, families, effects: [...] },
//          cure: [...] (taken off the user), grow: range (crops near brought to full growth), repair: true (what is
//          worn and on the hotbar made whole), weather: { type: "Rain" | "Clear" | "Thunder", seconds },
//          sound, pitch, say }     what using it does; {n} in `say` is how many mobs, crops or things it reached

/** Seconds until it can be used again, 0 when ready. Ticks in, seconds out. */
export function cooldownLeft(lastTick, nowTick, cooldownSeconds) {
  if (lastTick === undefined || !cooldownSeconds) return 0;
  const left = cooldownSeconds * 20 - (nowTick - lastTick);
  return left > 0 ? Math.ceil(left / 20) : 0;
}

/** The rows of a table that do something while held. */
export const heldRows = (table) => Object.entries(table).filter(([, t]) => t.held?.length || t.cure?.length);

/** Every effect id a table names, for the tests. */
export function effectsNamed(table) {
  const out = new Set();
  for (const t of Object.values(table)) {
    for (const e of t.held ?? []) out.add(e.effect);
    for (const e of t.cure ?? []) out.add(e);
    for (const e of t.use?.self ?? []) out.add(e.effect);
    for (const e of t.use?.cure ?? []) out.add(e);
    for (const e of t.use?.near?.effects ?? []) out.add(e.effect);
  }
  return [...out];
}

/** The crops a trinket can grow, and their full growth. */
export const GROWN = { "minecraft:wheat": 7, "minecraft:carrots": 7, "minecraft:potatoes": 7, "minecraft:beetroot": 7 };
