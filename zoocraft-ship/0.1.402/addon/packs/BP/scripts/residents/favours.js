// Favours of things brought (0.1.402; rules residents/favourRules.js).
import { residentById } from "../data/residents.js";
import { db } from "../persistence/db.js";
import { bondOf } from "./bonds.js";
import { bondLine } from "./bondRules.js";
import { countItem, takeItem, message } from "../platform/mc.js";
import { favourAsked, favourGate, favourLacking, lackingText, wantsText } from "./favourRules.js";

const COL = "favours";
const key = (resId, playerId) => `${resId}:${playerId}`;

export const favourDone = (resId, playerId) => Boolean(playerId) && Boolean(db.get(COL, key(resId, playerId))?.done);
/** For rewardRules.js. */
export const favourNeeds = (res, reward, bond) => favourGate(res, reward, favourDone(res?.id, bond?.player));

/** The button on their page while the favour is open, or undefined. */
export function favourButton(player, id) {
  const res = residentById(id);
  return favourAsked(res, bondOf(id, player.id)) && !favourDone(id, player.id) ? res.favour.button : undefined;
}

/** Hand it over: everything at once, or nothing and what is short. */
export function favourHand(player, id) {
  const res = residentById(id);
  const f = res.favour;
  const lacking = favourLacking(f, (item) => countItem(player, item));
  if (lacking.length) {
    message(player, `§f${res.name}: §7"${bondLine(res, "favourAgain")}"`);
    return message(player, `§7${res.name} asked for ${wantsText(f)}. You still need ${lackingText(lacking)}.`);
  }
  for (const it of f.items) if (!takeItem(player, it.id, it.count)) return message(player, `§7You no longer carry enough ${it.name}.`);
  db.put(COL, { id: key(id, player.id), done: true });
  message(player, `§f${res.name}: §7"${bondLine(res, "favourDone")}"`);
  message(player, `§7You handed over ${wantsText(f)}. Talk to ${res.name} again.`);
}

/** Bench only. */
export const favourDebug = (player, id) => ({ asked: favourAsked(residentById(id), bondOf(id, player.id)), done: favourDone(id, player.id) });
