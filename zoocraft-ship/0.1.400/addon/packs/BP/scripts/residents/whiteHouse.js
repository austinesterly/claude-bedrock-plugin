// Teddy's white house (0.1.399; rules residents/whiteHouseRules.js, the library's books residents/libraryRules.js).
// At 100 friendship he hands over his plans. On his menu the player chooses: bring him the blocks and he builds it
// where the player stands, or build it themselves. A house the player builds is found by itself: every few seconds,
// around a lectern near a player, the blocks and paintings are counted and the bricks looked over. Once it stands,
// its lectern is the library.
import { system, world, BlockVolume, ItemStack } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { BALANCE } from "../data/balance.js";
import { RESIDENTS, residentById, unlockWords } from "../data/residents.js";
import { SPECIES } from "../data/species.js";
import { RATIONS } from "../data/items.js";
import { db } from "../persistence/db.js";
import { reportError } from "../core/log.js";
import { timedJob } from "../core/perf.js";
import { bondOf } from "./bonds.js";
import { bondLine, TIER_NAMES } from "./bondRules.js";
import { rewardsOf } from "./rewardRules.js";
import { MAYOR, PLANS, LECTERN, PAINTING, NEEDS, BRICKS, CHEST, HOUSE, HOUSE_LECTERN, HOUSE_CHEST, givenOf, allGiven, handOver, giveBack, plankOf, needLines, countsMet, brickRun, lacking, houseBlocks, facingOf, toWorld, houseGround, clearable, builtWords } from "./whiteHouseRules.js";
import { libraryBooks } from "./libraryRules.js";
import { dim, giveItem, takeItem, message, onlinePlayers } from "../platform/mc.js";
import { show } from "../ui/forms.js";

const G = () => BALANCE.whiteHouse;
const COL = "whiteHouse";
const KEY = "state";
let building = false;

/** { mode: "teddy" | "player", given, done: { dimension, lectern, by, day } } */
export const houseState = () => db.get(COL, KEY) ?? { id: KEY };
const save = (s) => db.put(COL, { ...s, id: KEY });
/** The white house that stands, or undefined. */
export const whiteHouse = () => houseState().done;

/** Whether this player has been handed the plans (Teddy's talk at 100). */
export const hasPlans = (player) => bondOf(MAYOR, player.id)?.rewards?.[PLANS] !== undefined;

const say = (player, key) => message(player, `§f${residentById(MAYOR).name}: §7"${bondLine(residentById(MAYOR), key)}"`);

function carried(player) {
  const inv = player.getComponent("minecraft:inventory")?.container;
  const out = [];
  if (!inv) return out;
  for (let i = 0; i < inv.size; i++) {
    const it = inv.getItem(i);
    if (it) out.push({ typeId: it.typeId, amount: it.amount });
  }
  return out;
}

// --- Counting a building round a lectern ---
function boxAt(c, g) {
  return new BlockVolume({ x: c.x - g.reach, y: c.y - g.below, z: c.z - g.reach }, { x: c.x + g.reach, y: c.y + g.above, z: c.z + g.reach });
}

function cellsOf(d, vol, types) {
  const out = [];
  try {
    for (const p of d.getBlocks(vol, { includeTypes: types }, true).getBlockLocationIterator()) out.push({ x: p.x, y: p.y, z: p.z });
  } catch {
    // not loaded: nothing counted
  }
  return out;
}

/** What stands round a lectern: { counts, bricks }. */
export function surveyAt(dimensionId, c) {
  const g = G();
  const d = dim(dimensionId);
  const vol = boxAt(c, g);
  const counts = {};
  for (const n of NEEDS) {
    if (n.entity) {
      try {
        counts[n.key] = d.getEntities({ type: PAINTING, location: { x: c.x + 0.5, y: c.y, z: c.z + 0.5 }, maxDistance: g.reach * 1.5 }).filter((e) => Math.abs(e.location.x - c.x) <= g.reach + 1 && Math.abs(e.location.z - c.z) <= g.reach + 1).length;
      } catch {
        counts[n.key] = 0;
      }
    } else counts[n.key] = cellsOf(d, vol, n.types).length;
  }
  return { counts, bricks: brickRun(cellsOf(d, vol, BRICKS)) };
}

function lecternsNear(player) {
  const g = G();
  const at = { x: Math.floor(player.location.x), y: Math.floor(player.location.y), z: Math.floor(player.location.z) };
  const vol = new BlockVolume({ x: at.x - g.look, y: at.y - g.below, z: at.z - g.look }, { x: at.x + g.look, y: at.y + g.above, z: at.z + g.look });
  return cellsOf(player.dimension, vol, [LECTERN])
    .sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z))
    .slice(0, g.lecterns);
}

function finish(dimensionId, lectern, by) {
  const s = houseState();
  save({ ...s, given: undefined, done: { dimension: dimensionId, lectern, by, day: world.getDay() } });
  for (const p of onlinePlayers()) message(p, `§aThe white house stands. ${builtWords(by)} §7Use its lectern to read in the library.`);
}

/** Every `g.every` ticks: a house the player is building is looked for round the lecterns near them. */
export function tickWhiteHouse() {
  const s = houseState();
  if (s.done || s.mode !== "player") return;
  for (const p of onlinePlayers()) {
    try {
      for (const c of lecternsNear(p)) {
        const got = surveyAt(p.dimension.id, c);
        if (countsMet(got.counts) && got.bricks >= G().path) return finish(p.dimension.id, c, "player");
      }
    } catch (error) {
      reportError("white house check", error);
    }
  }
}

// --- Teddy builds it ---
function* raise(d, at, f, plank, player) {
  const g = G();
  let n = 0;
  for (const b of houseBlocks(plank)) {
    const w = toWorld(at, f, b);
    try {
      d.setBlockType(w, b.type);
    } catch (error) {
      reportError("white house build", error);
    }
    if (++n % g.perTick === 0) yield;
  }
  yield;
  const chestAt = toWorld(at, f, HOUSE_CHEST);
  try {
    const box = d.getBlock(chestAt)?.getComponent("minecraft:inventory")?.container;
    const need = NEEDS.find((x) => x.key === "paintings").need;
    if (box) box.addItem(new ItemStack(PAINTING, need));
    else giveItem(player, PAINTING, need);
  } catch (error) {
    reportError("white house paintings", error);
  }
  building = false;
  finish(d.id, toWorld(at, f, HOUSE_LECTERN), "teddy");
  try {
    say(player, "houseBuilt");
  } catch {
    // the player has gone
  }
}

/** "Build it here": where the player stands, facing the way they look. Returns why not, or undefined when it starts. */
export function buildHere(player) {
  const s = houseState();
  if (s.done) return "The white house already stands.";
  if (building) return "Teddy is building already.";
  if (!allGiven(s.given)) return "Teddy doesn't have all the blocks yet.";
  const d = player.dimension;
  const at = { x: Math.floor(player.location.x), y: Math.floor(player.location.y) - 1, z: Math.floor(player.location.z) };
  const f = facingOf(player.getRotation().y);
  for (const c of houseGround()) {
    for (let y = 0; y <= HOUSE.top; y++) {
      let b;
      try {
        b = d.getBlock(toWorld(at, f, { x: c.x, y, z: c.z }));
      } catch {
        b = undefined;
      }
      if (!b) return "Part of the ground ahead isn't loaded or is out of the world. Stand somewhere else.";
      if (y === 0 ? Boolean(b.getComponent("minecraft:inventory")) : !clearable(b.typeId)) return `Something is in the way ahead (${b.typeId.replace(/^\w+:/, "").replace(/_/g, " ")}). It needs open ground ${HOUSE.wide} blocks wide and ${HOUSE.back} blocks deep in front of you, ${HOUSE.top} high.`;
    }
  }
  building = true;
  system.runJob(timedJob("whitehouse", raise(d, at, f, plankOf(s.given), player)));
  return undefined;
}

// --- Teddy's page ---
function tally(s) {
  return Object.fromEntries(NEEDS.map((n) => [n.key, givenOf(s.given, n.key)]));
}

/** The button on his menu, or undefined. */
export function houseButton(player) {
  if (!hasPlans(player)) return undefined;
  return "The white house";
}

/** His page about the white house: the choice, the hand-over, the build. */
export async function houseMenu(player) {
  const res = residentById(MAYOR);
  for (;;) {
    const s = houseState();
    const form = new ActionFormData().title("The White House");
    const acts = [];
    const add = (label, fn) => {
      form.button(label);
      acts.push(fn);
    };
    if (s.done) {
      form.body(`§f${res.name}: §7"${bondLine(res, "houseDone")}"\n\n§7${builtWords(s.done.by)} Use its lectern to read in the library.`);
    } else if (s.mode === "teddy") {
      const full = allGiven(s.given);
      form.body([`§f${res.name}: §7"${bondLine(res, full ? "houseReady" : "houseBring")}"`, "", "§7Handed over so far:", ...needLines(tally(s)), "", full ? `§7Stand where the brick path should begin, look the way the house should lie, and ask him to build. It needs open ground ${HOUSE.wide} wide and ${HOUSE.back} deep.` : "§7He takes what you carry, and no more than he needs."].join("\n"));
      if (!full) {
        add("Hand over what I carry", () => {
          const got = handOver(carried(player), houseState().given);
          if (!got.take.length) return message(player, "§7You carry nothing he still needs.");
          for (const t of got.take) takeItem(player, t.typeId, t.amount);
          save({ ...houseState(), given: got.given });
          message(player, `§7Teddy takes ${got.take.map((t) => `${t.amount} ${t.typeId.replace(/^\w+:/, "").replace(/_/g, " ")}`).join(", ")}.`);
          return "again";
        });
      } else {
        add("Build it here", () => {
          const why = buildHere(player);
          if (why) message(player, `§c${why}`);
          else say(player, "houseStart");
        });
      }
      add("I'll build it myself instead", () => {
        const cur = houseState();
        for (const t of giveBack(cur.given)) giveItem(player, t.typeId, t.amount);
        save({ ...cur, mode: "player", given: undefined });
        say(player, "houseSelf");
        return "again";
      });
    } else if (s.mode === "player") {
      const near = lecternsNear(player)[0];
      const got = near ? surveyAt(player.dimension.id, near) : undefined;
      form.body([`§f${res.name}: §7"${bondLine(res, "houseSelf")}"`, "", "§7Build it anywhere, any shape. It becomes the white house by itself once all of this stands within " + G().reach + " blocks of its lectern, with a path of bricks to the entrance:", ...needLines(got?.counts ?? {}), `${(got?.bricks ?? 0) >= G().path ? "§2" : "§c"}Bricks in the path: ${Math.min(got?.bricks ?? 0, G().path)} of ${G().path}§r`, "", near ? "§7Counted round the lectern nearest you." : "§7No lectern is near you, so nothing is counted here."].join("\n"));
      add("Bring you the blocks instead", () => {
        save({ ...houseState(), mode: "teddy" });
        return "again";
      });
    } else {
      form.body(`§f${res.name}: §7"${bondLine(res, "houseChoice")}"\n\n§7It takes at least:\n${NEEDS.map((n) => `- ${n.need} ${n.words}`).join("\n")}\n- a brick path to the entrance\n\n§7You can add anything else you like.`);
      add("I'll bring you the blocks", () => {
        save({ ...houseState(), mode: "teddy" });
        say(player, "houseBring");
        return "again";
      });
      add("I'll build it myself", () => {
        save({ ...houseState(), mode: "player" });
        say(player, "houseSelf");
        return "again";
      });
    }
    form.button("Close");
    const got = await show(player, form);
    const act = acts[got?.selection ?? -1];
    if (!act) return;
    if (act() !== "again") return;
  }
}

// --- The plans (the item) ---
async function plansPage(player) {
  const s = houseState();
  const lines = ["§lA white house, fit for a president§r", "", "At least:", ...NEEDS.map((n) => `- ${n.need} ${n.words}`), "- a brick path to the entrance", "", "Anything else may be added."];
  if (s.done) lines.push("", `§2It stands. ${builtWords(s.done.by)}§r`);
  else if (s.mode === "player") {
    const near = lecternsNear(player)[0];
    if (near) {
      const got = surveyAt(player.dimension.id, near);
      const lack = lacking(got.counts, got.bricks, G());
      lines.push("", "§7Round the lectern nearest you it still lacks:", ...(lack.length ? lack.map((l) => `§c- ${l}§r`) : ["§2Nothing.§r"]));
    } else lines.push("", "§7Place the lectern, then read this near it to see what is still missing.");
  } else lines.push("", "§7Talk to Teddy: he will build it if you bring him the blocks, or you can build it yourself.");
  await show(player, new ActionFormData().title("White House Plans").body(lines.join("\n")).button("Close"));
}

/** The item's use: "zoocraft:white_house_plans". */
export function plansComponent() {
  return {
    onUse(e) {
      const player = e.source;
      if (player?.typeId !== "minecraft:player") return;
      system.runTimeout(() => plansPage(player).catch((error) => reportError("white house plans", error)), 1);
    },
  };
}

// --- The library ---
/** 0.1.400: the election's ballot and its book (residents/election.js sets `extra`). */
export const libraryHooks = { extra: undefined };

async function library(player) {
  for (;;) {
    const more = libraryHooks.extra?.() ?? {};
    const books = libraryBooks({ residents: RESIDENTS, unlockWords, rewardsOf, species: Object.values(SPECIES), rations: RATIONS, bonds: BALANCE.residents.bonds, tierNames: TIER_NAMES, house: whiteHouse() });
    if (more.book) books.push(more.book);
    const form = new ActionFormData().title("The Library").body(more.vote ? "The shelves of the white house. The ballot box stands beside them: the polls are open." : "The shelves of the white house. Which book?");
    if (more.vote) form.button("Cast my vote");
    for (const b of books) form.button(b.title);
    form.button("Close");
    const got = await show(player, form);
    if (more.vote && got?.selection === 0) {
      await more.vote(player);
      continue;
    }
    const book = books[(got?.selection ?? -1) - (more.vote ? 1 : 0)];
    if (!book) return;
    for (let i = 0; i < book.pages.length; ) {
      const page = new ActionFormData().title(book.title).body(`${book.pages[i]}\n\n§8Page ${i + 1} of ${book.pages.length}`);
      const last = i === book.pages.length - 1;
      if (!last) page.button("Next page");
      page.button("Back to the shelves");
      const r = await show(player, page);
      if (r?.selection === undefined) return;
      if (!last && r.selection === 0) i++;
      else break;
    }
  }
}

/** A use on the white house's lectern opens the library (main.js, before the game's own use). */
export function libraryUseBefore(e) {
  const done = whiteHouse();
  const b = e.block;
  if (!done || b?.typeId !== LECTERN || b.dimension.id !== done.dimension || b.x !== done.lectern.x || b.y !== done.lectern.y || b.z !== done.lectern.z) return false;
  if (!e.isFirstEvent) return true;
  const player = e.player;
  system.run(() => library(player).catch((error) => reportError("library", error)));
  return true;
}

/** Bench only. */
export function houseDebug(player) {
  const s = houseState();
  const near = player ? lecternsNear(player)[0] : undefined;
  return { mode: s.mode, given: tally(s), done: s.done, building, near, got: near && surveyAt(player.dimension.id, near) };
}
