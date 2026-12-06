// Carrie's character pass (0.1.401). Austin, 6 Dec: "Okay, create the rest by following the trends I have been doing.
// I would like to get this finished", so this design is ours, in his pattern (a job, the same gifts, something at 40,
// 60, 80 and 100, a favour asked and thanked). She keeps guiding neighbours to each other's homes. At 40 the Guide's
// Lantern (held, it lets you see in the dark). At 60 the Miner's Compass (used, it says where the nearest ore is). At
// 80 she asks a favour: lead three neighbours to the zoo's gate at sunset. At 100, once that is done, the Leader's
// Whistle: used, the friends near you fall in behind you; used sneaking, they go on their way. No engine calls here.

export const CARRIE = "carrie";
export const LANTERN = "zoocraft:guide_lantern";
export const COMPASS = "zoocraft:miners_compass";
export const WHISTLE = "zoocraft:leaders_whistle";
export const WALK_ABILITY = "night_walk";
export const WALK_NEEDS = "led";

/** Whether she has asked this player (their friendship record with her). */
export const walkAsked = (bond) => bond?.rewards?.[WALK_ABILITY] !== undefined;

/** For rewardRules.js: her whistle waits for the sunset walk. */
export const walkGate = (reward, done) => reward?.needs !== WALK_NEEDS || Boolean(done);

const isNight = (time, g) => time >= g.from && time < g.to;

/**
 * Whether the favour is done now. o: { asked, done, time, gateDist (blocks from the player to the nearest zoo
 * entrance, or undefined), followers: [blocks from each neighbour following this player to the player] }.
 */
export function walkDone(o, g) {
  if (!o.asked || o.done || !isNight(o.time, g)) return false;
  if (o.gateDist === undefined || o.gateDist > g.gateReach) return false;
  return o.followers.filter((d) => d <= g.near).length >= g.count;
}

/** How it stands, for her menu. */
export function walkText(o, g) {
  const n = Math.min(g.count, o.followers.filter((d) => d <= g.near).length);
  return `${n} of ${g.count} neighbours are with you${isNight(o.time, g) ? "" : ", but the sun isn't setting yet"}.`;
}

const DIRS = ["south", "south-west", "west", "north-west", "north", "north-east", "east", "south-east"];
/** The way from one spot to another in words (the game's: south is +z, west is -x). */
export function wayWords(from, to) {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const dy = Math.round(to.y - from.y);
  const flat = Math.round(Math.hypot(dx, dz));
  const dir = DIRS[((Math.round((Math.atan2(-dx, dz) * 4) / Math.PI) % 8) + 8) % 8];
  const level = dy === 0 ? "level with you" : `${Math.abs(dy)} ${dy > 0 ? "up" : "down"}`;
  return flat < 1 ? (dy === 0 ? "right here" : `straight ${dy > 0 ? "up" : "down"}, ${Math.abs(dy)} blocks`) : `${flat} block${flat === 1 ? "" : "s"} ${dir}, ${level}`;
}

/** The nearest ore of each kind, nearest kind first, no more than `max`: cells are [{ x, y, z, typeId }]. */
export function nearestOres(cells, from, max) {
  const best = new Map();
  for (const c of cells) {
    const name = c.typeId.replace(/^minecraft:/, "").replace(/^(lit_)?(deepslate_)?/, "").replace(/^nether_gold_ore$/, "gold_ore").replace(/^quartz_ore$/, "nether_quartz_ore");
    const d = Math.hypot(c.x + 0.5 - from.x, c.y + 0.5 - from.y, c.z + 0.5 - from.z);
    if (!best.has(name) || d < best.get(name).d) best.set(name, { name, d, at: c });
  }
  return [...best.values()].sort((a, b) => a.d - b.d).slice(0, max);
}

/** The compass's lines for chat. */
export function compassLines(found, from, range) {
  if (!found.length) return [`§7The Miner's Compass spins. No ore within ${range} blocks.`];
  const nice = (n) => n.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
  return found.map((f, i) => `${i === 0 ? "§e" : "§7"}${nice(f.name)}: ${wayWords(from, { x: f.at.x + 0.5, y: f.at.y, z: f.at.z + 0.5 })}`);
}

/** Who answers the whistle: the nearest `g.max` of those who would follow. rows: [{ id, dist, ok }]. */
export function whistleCall(rows, g) {
  return rows.filter((r) => r.ok && r.dist <= g.range).sort((a, b) => a.dist - b.dist).slice(0, g.max).map((r) => r.id);
}
