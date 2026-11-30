// Teddy's Old Survey Book (0.1.398; rules residents/speechRules.js): used, it lists every unlocked neighbour, and a
// neighbour picked shows what they like. It is read from today's neighbourhood each time, so it fills in by itself as
// more neighbours are unlocked.
import { system } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { RESIDENTS } from "../data/residents.js";
import { reportError } from "../core/log.js";
import { show } from "../ui/forms.js";
import { isUnlocked } from "../residents/people.js";
import { surveyRows, surveyText, surveyHead } from "../residents/speechRules.js";

async function surveyPages(player) {
  for (;;) {
    const rows = surveyRows(RESIDENTS, isUnlocked);
    const form = new ActionFormData().title("Old Survey Book").body(surveyHead(rows));
    for (const r of rows) form.button(r.name);
    form.button("Close");
    const got = await show(player, form);
    const row = rows[got?.selection ?? -1];
    if (!row) return;
    const page = new ActionFormData().title("Old Survey Book").body(surveyText(row)).button("Back").button("Close");
    const back = await show(player, page);
    if (back?.selection !== 0) return;
  }
}

/** The item's use: "zoocraft:old_survey_book". */
export function surveyBookComponent() {
  return {
    onUse(e) {
      const player = e.source;
      if (player?.typeId !== "minecraft:player") return;
      system.runTimeout(() => surveyPages(player).catch((error) => reportError("survey book", error)), 1);
    },
  };
}
