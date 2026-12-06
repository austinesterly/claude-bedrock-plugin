// Favours of things brought (0.1.402, pure). A resident's `favour` in data/residents.js:
//   { ability, needs, button, items: [{ id, count, name }] }
// Their reward with `ability` is the asking; the player hands the things over on their page ("button"); their reward
// with `needs` waits for that. Our design in Austin's pattern (6 Dec 2026: "create the rest by following the trends I
// have been doing"): every neighbour so far asked something of the player before the last reward.

/** Whether this resident has asked this player (their friendship record with them). */
export const favourAsked = (res, bond) => Boolean(res?.favour) && bond?.rewards?.[res.favour.ability] !== undefined;

/** For the reward gate: only the reward that names this favour waits for it. */
export const favourGate = (res, reward, done) => !res?.favour || reward?.needs !== res.favour.needs || Boolean(done);

/** What is still short. have: (item id) => how many the player carries. */
export function favourLacking(favour, have) {
  const out = [];
  for (const it of favour?.items ?? []) {
    const short = it.count - Math.min(it.count, Math.max(0, have(it.id) ?? 0));
    if (short > 0) out.push({ id: it.id, name: it.name, short });
  }
  return out;
}

/** "8 more Spider Eyes and 1 more Poisonous Potato" */
export function lackingText(lacking) {
  const parts = lacking.map((l) => `${l.short} more ${l.name}`);
  return parts.length <= 1 ? (parts[0] ?? "") : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

/** "16 Rotten Flesh, 8 Spider Eyes" */
export const wantsText = (favour) => (favour?.items ?? []).map((it) => `${it.count} ${it.name}`).join(", ");
