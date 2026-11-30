// Teddy the mayor's speeches and his survey (0.1.398; Austin, 30 Nov: "Job: Stands in the town, not the zoo, and gives
// speeches. It can be just random villager noises. Keep gifts the same, friendship rewards, level 50, he gives you an
// old book, it has a list of everyone in the villages likes, it will update as more members are unlocked. He tells you
// he conudcted a survey, and he does this so when the big election comes, he receives the votes."). By day he stands
// on the street of the neighbourhood and speaks: villager noises, and a line in chat now and then. The book is an
// item that is read where it is used, so its list is always today's. No engine calls here.

export const SPEAKER = "teddy";
export const SPEECH_WHY = "speech";
export const SURVEY_BOOK = "zoocraft:old_survey_book";
/** The game's own villager noises. */
export const SPEECH_SOUNDS = ["mob.villager.idle", "mob.villager.haggle", "mob.villager.yes", "mob.villager.no"];

const inHours = (o) => o.time >= o.g.from && o.time < o.g.to;

/** Whether he may go out to speak now: daytime, at home or out on a walk, nobody talking to him. */
export function canSpeak(o) {
  return inHours(o) && Boolean(o.gatherable) && !o.held && Boolean(o.spot);
}

/** Whether he speaks on. */
export function keepsSpeaking(o) {
  return inHours(o);
}

/**
 * Where he stands: on the path from his front door to the zoo (`way`, feet positions from the door), the spot nearest
 * the middle of the neighbourhood's front doors (`doors`), a few steps off his own doorstep and well short of the zoo's
 * gate. With no path, two blocks out from his own door.
 */
export function speechSpot(way, door, doors, g) {
  if (!door?.outside) return undefined;
  const out = door.outside;
  const usable = (way ?? []).slice(g.out, Math.max(g.out, (way?.length ?? 0) - g.gateClear));
  if (!usable.length) {
    const dx = Math.sign(out.x - (door.inside?.x ?? out.x));
    const dz = Math.sign(out.z - (door.inside?.z ?? out.z));
    return { x: out.x + 0.5 + dx * g.step, y: out.y, z: out.z + 0.5 + dz * g.step };
  }
  const all = [out, ...(doors ?? [])];
  const cx = all.reduce((n, p) => n + p.x, 0) / all.length;
  const cz = all.reduce((n, p) => n + p.z, 0) / all.length;
  let best = usable[0];
  let bestD = Infinity;
  for (const p of usable) {
    const d = Math.hypot(p.x - cx, p.z - cz);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return { x: best.x, y: best.y, z: best.z };
}

/** The noise for this breath of the speech, and its pitch (his voice is a little deeper than a villager's). */
export function speechNoise(g, random = Math.random) {
  const sound = SPEECH_SOUNDS[Math.min(SPEECH_SOUNDS.length - 1, Math.floor(random() * SPEECH_SOUNDS.length))];
  return { sound, pitch: g.pitch[0] + random() * (g.pitch[1] - g.pitch[0]) };
}

/** The ticks till the next noise. */
export function noiseGap(g, random = Math.random) {
  return g.gap[0] + Math.floor(random() * (g.gap[1] - g.gap[0]));
}

/** The way he faces to look at a spot (the game's yaw: 0 is +z, -90 is +x). */
export function faceYaw(from, to) {
  return (Math.atan2(-(to.x - from.x), to.z - from.z) * 180) / Math.PI;
}

/**
 * The survey: one row for each neighbour who has been unlocked and has likes on record, in the order they are listed:
 * { id, name, job, likes[] }. `known` says whether a resident's id is unlocked.
 */
export function surveyRows(residents, known) {
  const out = [];
  for (const r of residents) {
    const likes = r.spec?.likes;
    if (!likes?.length || !known(r.id)) continue;
    out.push({ id: r.id, name: r.name, job: r.occupation, likes: [...likes] });
  }
  return out;
}

/** A row as the page reads. */
export function surveyText(row) {
  const up = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  return [`§l${row.name}§r${row.job ? ` §7(${row.job})` : ""}`, "", "§2Likes:§r", ...row.likes.map((l) => `- ${up(l)}`)].join("\n");
}

/** The words under the book's title: how many are in it, and that it grows. */
export function surveyHead(rows) {
  const n = rows.length;
  return `A survey of the neighbourhood, in a mayor's careful hand.\n\n${n} neighbour${n === 1 ? "" : "s"} surveyed so far. New pages appear as new neighbours are unlocked.`;
}
