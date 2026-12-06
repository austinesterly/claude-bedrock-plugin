// The residents' trinkets (0.1.402): reward items that do one plain thing. Rules equipment/trinketRules.js, the
// runtime equipment/trinkets.js. held: effects while in the main hand; cure: effects taken off while held;
// use: what using it does (cooldown in seconds; self effects; near: mobs of those families within range).
export const TRINKETS = {
  // Desilva (0.1.402)
  "zoocraft:snake_charm": { cure: ["poison", "fatal_poison"] },
  // Desilva (0.1.402)
  "zoocraft:stink_jar": { use: { cooldown: 60, near: { range: 8, families: ["monster"], effects: [{ effect: "weakness", seconds: 15, amplifier: 1 }, { effect: "slowness", seconds: 15, amplifier: 1 }] }, sound: "random.fizz", pitch: 0.6, say: "You open the Stink Jar. Monsters gone weak and slow nearby: {n}." } },
  // Desilva (0.1.402)
  "zoocraft:bottle_of_lies": { use: { cooldown: 300, self: [{ effect: "invisibility", seconds: 45 }, { effect: "speed", seconds: 45 }], sound: "random.drink", say: "You sip the Bottle of Lies. For a while nobody sees you coming." } },
  // Aloof (0.1.403)
  "zoocraft:monkey_charm": { held: [{ effect: "jump_boost", amplifier: 1 }] },
  // Aloof (0.1.403)
  "zoocraft:giggle_stone": { use: { cooldown: 90, self: [{ effect: "regeneration", seconds: 8, amplifier: 1 }], sound: "mob.villager.yes", pitch: 1.6, say: "You rub the Giggle Stone and can't stop laughing. You feel better." } },
  // Ron (0.1.403)
  "zoocraft:feather_charm": { held: [{ effect: "slow_falling" }] },
  // Ron (0.1.403)
  "zoocraft:supper_bell": { use: { cooldown: 300, self: [{ effect: "saturation", seconds: 1, amplifier: 9 }], sound: "note.bell", pitch: 1, say: "You ring the Supper Bell. You feel fed." } },
  // Paola (0.1.403)
  "zoocraft:lumber_gloves": { held: [{ effect: "haste" }] },
  // Paola (0.1.403)
  "zoocraft:sitting_cushion": { use: { cooldown: 120, self: [{ effect: "regeneration", seconds: 12 }, { effect: "resistance", seconds: 12 }], sound: "dig.cloth", say: "You sit a moment on the cushion. The aches go." } },
  // Dave (0.1.403)
  "zoocraft:rock_skin_charm": { held: [{ effect: "resistance" }] },
  // Dave (0.1.403)
  "zoocraft:second_wind_flask": { use: { cooldown: 300, self: [{ effect: "haste", seconds: 60, amplifier: 1 }, { effect: "night_vision", seconds: 60 }], sound: "random.drink", say: "You take a swig. Your arms feel young and the dark opens up." } },
  // Jaylen (0.1.404)
  "zoocraft:jaylen_sweatband": { held: [{ effect: "speed" }] },
  // Jaylen (0.1.404)
  "zoocraft:diamond_chain": { held: [{ effect: "health_boost", amplifier: 1 }] },
  // Sophia (0.1.404)
  "zoocraft:rain_chime": { use: { cooldown: 600, weather: { type: "Rain", seconds: 300 }, sound: "note.chime", pitch: 0.8, say: "You ring the Rain Chime. The sky answers." } },
  // Don L. (0.1.404)
  "zoocraft:lion_headband": { held: [{ effect: "strength" }] },
  // Ailing Bot (0.1.404)
  "zoocraft:lucky_baseball": { use: { cooldown: 90, self: [{ effect: "speed", seconds: 20, amplifier: 1 }], sound: "random.pop", say: "You rub the Lucky Baseball. Your legs want to run the bases." } },
  // Ailing Bot (0.1.404)
  "zoocraft:teachers_apple": { use: { cooldown: 600, self: [{ effect: "absorption", seconds: 120, amplifier: 1 }, { effect: "regeneration", seconds: 10, amplifier: 1 }], sound: "random.eat", say: "You take a bite of the Teacher's Apple. It is whole again a moment later." } },
  // Terra (0.1.405)
  "zoocraft:green_thumb_trowel": { use: { cooldown: 180, grow: 4, sound: "item.bone_meal.use", say: "You work the soil with the trowel. Crops grown to full nearby: {n}." } },
  // Dr. Pollo (0.1.405)
  "zoocraft:vets_bandage": { use: { cooldown: 60, self: [{ effect: "instant_health", seconds: 1, amplifier: 1 }], sound: "armor.equip_leather", say: "You wrap the bandage on. Better already." } },
  // Dr. Pollo (0.1.405)
  "zoocraft:vets_whistle": { use: { cooldown: 120, near: { range: 10, families: ["zoocraft_animal"], effects: [{ effect: "regeneration", seconds: 15, amplifier: 1 }] }, sound: "note.flute", pitch: 1.3, say: "You blow the Vet's Whistle. {n} zoo animal{s} nearby begin to mend." } },
  // Clian (0.1.405)
  "zoocraft:bar_of_soap": { use: { cooldown: 120, cure: ["poison", "fatal_poison", "wither", "hunger", "nausea", "weakness", "slowness", "mining_fatigue", "blindness", "darkness"], sound: "bucket.fill_water", pitch: 1.4, say: "You wash with the soap. Whatever ailed you is gone." } },
  // Clian (0.1.405)
  "zoocraft:clian_charm": { cure: ["hunger", "nausea", "wither", "weakness", "mining_fatigue"] },
  // Guido (0.1.405)
  "zoocraft:late_night_espresso": { use: { cooldown: 240, self: [{ effect: "speed", seconds: 60, amplifier: 1 }, { effect: "haste", seconds: 60 }], sound: "random.drink", say: "You knock back the espresso. You could work all night." } },
  // (new rows above)
};
