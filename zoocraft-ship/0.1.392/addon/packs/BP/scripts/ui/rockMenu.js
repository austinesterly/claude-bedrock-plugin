// Amanda looks at rocks (0.1.392; the rules are residents/rockRules.js): "Examine my rocks" on her menu. The player
// picks a kind of natural stone or ore they carry and how many; she keeps the blocks ("for the cost of the block") and
// hands over what she found in them. Chat only, nothing on the screen.
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { show } from "./forms.js";
import { residentById } from "../data/residents.js";
import { message, countItem, takeItem, giveItem } from "../platform/mc.js";
import { GEOLOGIST, rocksIn, examineMany, oddsLine, prettyName, COLOUR, LINES, CATEGORIES } from "../residents/rockRules.js";

const res = () => residentById(GEOLOGIST);
const say = (player, text) => message(player, `§f${res().name}: §7"${text}"`);
const one = (list) => list[Math.floor(Math.random() * list.length)];

// What the player carries: [{ id, count }], a kind once, in inventory order.
function carried(player) {
  const inv = player.getComponent("minecraft:inventory")?.container;
  const out = [];
  if (!inv) return out;
  for (let i = 0; i < inv.size; i++) {
    const it = inv.getItem(i);
    if (!it) continue;
    const o = out.find((x) => x.id === it.typeId);
    if (o) o.count += it.amount;
    else out.push({ id: it.typeId, count: it.amount });
  }
  return out;
}

/** Her bench: pick a rock, pick how many, see what was in them. */
export async function rockMenu(player) {
  const rocks = rocksIn(carried(player));
  if (!rocks.length) return say(player, LINES.none);
  const form = new ActionFormData().title("Amanda's Rock Bench").body("Which rocks shall I look at? I keep the rock, you keep whatever is inside it.");
  for (const r of rocks) form.button(`${prettyName(r.id)} x${r.count}\n§8${r.grade.name}`);
  form.button("Never mind");
  const a = await show(player, form);
  if (a?.selection === undefined || a.selection >= rocks.length) return;
  const rock = rocks[a.selection];
  let n = 1;
  if (rock.count > 1) {
    const max = Math.min(rock.count, 64);
    const m = new ModalFormData().title(prettyName(rock.id)).slider(`${oddsLine(rock.grade)}§r\n\nHow many?`, 1, max, { valueStep: 1, defaultValue: max });
    const b = await show(player, m);
    if (!b?.formValues) return;
    n = Math.max(1, Math.min(max, Math.round(Number(b.formValues[0]) || 1)));
  }
  n = Math.min(n, countItem(player, rock.id)); // whatever they still carry
  if (n < 1 || !takeItem(player, rock.id, n)) return say(player, LINES.none);
  const finds = examineMany(rock.id, n);
  for (const f of finds) giveItem(player, f.id, f.count);
  const best = CATEGORIES.find((c) => finds.some((f) => f.category === c)) ?? "common";
  say(player, one(LINES[best]));
  message(player, `§7From ${n} ${prettyName(rock.id)}: ${finds.map((f) => `${COLOUR[f.category]}${f.count} ${prettyName(f.id)}§7`).join(", ")}.`);
  try {
    player.playSound(best === "legendary" ? "random.levelup" : best === "common" ? "dig.stone" : "random.orb", { volume: 0.7 });
  } catch {
    // none
  }
}
