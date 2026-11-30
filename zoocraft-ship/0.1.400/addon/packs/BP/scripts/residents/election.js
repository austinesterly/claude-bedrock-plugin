// The town's election (0.1.400; rules residents/electionRules.js): the campaign, the polls at the white house, the
// count at dawn, and the president at work in the white house by day.
import { world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { BALANCE } from "../data/balance.js";
import { residentById } from "../data/residents.js";
import { db } from "../persistence/db.js";
import { reportError } from "../core/log.js";
import { bestPoints } from "./bonds.js";
import { bondLine } from "./bondRules.js";
import { unlockedPeople } from "./people.js";
import { getResident, postResident, unpostResident, residentHeld, gatherable, POST_STATE } from "./residents.js";
import { whiteHouse, libraryHooks } from "./whiteHouse.js";
import { SURVEY_BOOK } from "./speechRules.js";
import { speechHooks } from "./speech.js";
import { TEDDY, SHEILA, CANDIDATES, PRESIDENT_WHY, nextPhase, teddyChance, countVotes, phaseNews, electionLine, inOffice, officeSpot, electionBook } from "./electionRules.js";
import { dim, message, onlinePlayers } from "../platform/mc.js";
import { show } from "../ui/forms.js";

const G = () => BALANCE.election;
const COL = "election";
const KEY = "state";

/** { phase, openDay, votes: { playerId: candidate }, result: { teddy, sheila, winner, day } } */
export const electionState = () => db.get(COL, KEY) ?? { id: KEY, phase: "none" };
const save = (s) => db.put(COL, { ...s, id: KEY });
const names = () => ({ [TEDDY]: residentById(TEDDY).name, [SHEILA]: residentById(SHEILA).name });

/** The president's id, or undefined before the count. */
export const presidentId = () => electionState().result?.winner;

function surveyTold() {
  for (const b of db.all("bonds")) if (b.res === TEDDY && b.rewards?.[SURVEY_BOOK] !== undefined) return true;
  return false;
}

function news(text) {
  if (text) for (const p of onlinePlayers()) message(p, text);
}

function step() {
  const s = electionState();
  if (s.phase === "done") return;
  const day = world.getDay();
  // the day count can go back (a /time set): the polls then close at the dawn after this one
  if (s.phase === "voting" && day < s.openDay) return save({ ...s, openDay: day });
  const next = nextPhase({ phase: s.phase, openDay: s.openDay, day, surveyTold: s.phase === "none" && surveyTold(), members: unlockedPeople().length, house: Boolean(whiteHouse()), g: G() });
  if (next === s.phase) return;
  if (next === "campaign") {
    save({ ...s, phase: next });
    return news(phaseNews(next, names()));
  }
  if (next === "voting") {
    save({ ...s, phase: next, openDay: day, votes: {} });
    return news(phaseNews(next, names()));
  }
  const chance = teddyChance(bestPoints(TEDDY), bestPoints(SHEILA), G());
  const got = countVotes(unlockedPeople().map((p) => p.id), s.votes, chance, s.openDay ?? 0);
  const result = { teddy: got.teddy, sheila: got.sheila, winner: got.winner, day };
  save({ ...s, phase: "done", result });
  news(phaseNews("done", names(), result));
}

// The president at the white house by day; home at dusk.
function office() {
  const id = presidentId();
  const house = whiteHouse();
  if (!id || id === TEDDY) return; // President Teddy gives his speeches from there (residents/speech.js)
  const rec = getResident(id);
  if (!rec) return;
  const at = rec.state === POST_STATE && rec.post?.why === PRESIDENT_WHY;
  const on = Boolean(house) && inOffice(world.getTimeOfDay(), G());
  if (at && !on) return void unpostResident(id, true);
  if (at || !on || !gatherable(rec) || residentHeld(id)) return;
  const spot = presidentSpot();
  if (spot) postResident(id, house.dimension, spot, PRESIDENT_WHY, true);
}

/** Where the president stands in the white house, or undefined when there is no room by the lectern (or it is not loaded). */
export function presidentSpot() {
  const house = whiteHouse();
  if (!house) return undefined;
  const d = dim(house.dimension);
  const open = (x, y, z) => {
    try {
      const b = d.getBlock({ x, y, z });
      return Boolean(b?.isAir && b.above()?.isAir && b.below() && !b.below().isAir && !b.below().isLiquid);
    } catch {
      return false;
    }
  };
  return officeSpot(house.lectern, open);
}

/** Every 100 ticks. */
export function tickElection() {
  try {
    step();
    office();
  } catch (error) {
    reportError("election", error);
  }
}

/** The button on a candidate's menu, or undefined before the campaign. */
export function electionButton(id) {
  return CANDIDATES.includes(id) && electionState().phase !== "none" ? "Ask about the election" : undefined;
}

/** What a candidate says about the election. */
export function electionTalk(player, id) {
  const s = electionState();
  const res = residentById(id);
  message(player, `§f${res.name}: §7"${bondLine(res, electionLine(id, s.phase, s.result?.winner))}"`);
}

async function ballot(player) {
  const s = electionState();
  if (s.phase !== "voting") return;
  const n = names();
  const mine = s.votes?.[player.id];
  const form = new ActionFormData()
    .title("The Ballot")
    .body(`The polls close at dawn.\n\n${mine ? `Your vote so far: ${n[mine]}. You may change it until the polls close.` : "You have not voted yet."}`)
    .button(n[TEDDY])
    .button(n[SHEILA])
    .button("Not now");
  const got = await show(player, form);
  const pick = CANDIDATES[got?.selection ?? -1];
  if (!pick) return;
  const cur = electionState();
  if (cur.phase !== "voting") return message(player, "§7The polls have closed.");
  save({ ...cur, votes: { ...(cur.votes ?? {}), [player.id]: pick } });
  message(player, `§7Your vote for ${n[pick]} is in the box.`);
}

/** The library's ballot while the polls are open, and its book of the result after (residents/whiteHouse.js). */
export function wireElection() {
  speechHooks.office = () => {
    if (presidentId() !== TEDDY) return undefined;
    const spot = presidentSpot();
    return spot ? { ...spot, dimension: whiteHouse().dimension } : undefined;
  };
  libraryHooks.extra = () => {
    const s = electionState();
    return { vote: s.phase === "voting" ? ballot : undefined, book: electionBook(s.result, names()) };
  };
}

/** Bench only. */
export function electionDebug() {
  const s = electionState();
  return { ...s, members: unlockedPeople().length, told: surveyTold(), chance: teddyChance(bestPoints(TEDDY), bestPoints(SHEILA), G()), spot: presidentSpot(), day: world.getDay() };
}
