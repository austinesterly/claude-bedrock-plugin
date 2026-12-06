// The residents' trinkets (0.1.402): reward items that do one plain thing. Rules equipment/trinketRules.js, the
// runtime equipment/trinkets.js. held: effects while in the main hand; cure: effects taken off while held;
// use: what using it does (cooldown in seconds; self effects; near: mobs of those families within range).
export const TRINKETS = {
  // Desilva (0.1.402)
  "zoocraft:snake_charm": { cure: ["poison", "fatal_poison"] },
  // Desilva (0.1.402)
  "zoocraft:stink_jar": { use: { cooldown: 60, near: { range: 8, families: ["monster"], effects: [{ effect: "weakness", seconds: 15, amplifier: 1 }, { effect: "slowness", seconds: 15, amplifier: 1 }] }, sound: "random.fizz", pitch: 0.6, say: "You open the Stink Jar. {n} monster{s} nearby go weak and slow." } },
  // Desilva (0.1.402)
  "zoocraft:bottle_of_lies": { use: { cooldown: 300, self: [{ effect: "invisibility", seconds: 45 }, { effect: "speed", seconds: 45 }], sound: "random.drink", say: "You sip the Bottle of Lies. For a while nobody sees you coming." } },
  // (new rows above)
};
