// The town's election (0.1.400; Austin, 30 Nov: "He tells you he conudcted a survey, and he does this so when the big
// election comes, he receives the votes. The election does not happen until he says this, or until there are 20+
// members in the neighborhood. Sheila will be the other person that runs. At level 100, Teddy declares that election
// must take place, and a white house must be built for the president."). The campaign begins once Teddy has told a
// player of his survey, or 20 neighbours are unlocked. The polls open when the white house stands and close at the
// next dawn. Every unlocked neighbour votes, leaning to the candidate the players are closer friends with; each player
// votes at the white house's lectern. How the winner is picked is this file's `countVotes`: our default, on a card
// with Austin. No engine calls here.

export const TEDDY = "teddy";
export const SHEILA = "sheila";
export const CANDIDATES = [TEDDY, SHEILA];
export const PRESIDENT_WHY = "president";

/** Whether the campaign has begun: Teddy has told of his survey, or the neighbourhood has `g.members` or more. */
export const campaignOn = (o) => Boolean(o.surveyTold) || o.members >= o.g.members;

/**
 * The election's next phase: "none", "campaign", "voting" (from `openDay`), "done". `o`: { phase, openDay, day,
 * surveyTold, members, house (the white house stands), g }.
 */
export function nextPhase(o) {
  const phase = o.phase ?? "none";
  if (phase === "none") return campaignOn(o) ? "campaign" : "none";
  if (phase === "campaign") return o.house ? "voting" : "campaign";
  if (phase === "voting") return o.day >= o.openDay + o.g.days ? "done" : "voting";
  return "done";
}

/** The chance a neighbour votes for Teddy, from the best friendship any player has with each candidate. */
export function teddyChance(teddyPoints, sheilaPoints, g) {
  return Math.max(g.floor, Math.min(1 - g.floor, 0.5 + (teddyPoints - sheilaPoints) / (2 * g.swing)));
}

/** A neighbour's own roll for this election, the same every time it is asked: 0 up to 1. */
export function voterRoll(id, seed) {
  let h = 2166136261 ^ (seed | 0);
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

/** Who a neighbour votes for: a candidate for themselves, anyone else by their roll. */
export function voteOf(id, chance, seed) {
  if (CANDIDATES.includes(id)) return id;
  return voterRoll(id, seed) < chance ? TEDDY : SHEILA;
}

/**
 * The count: `voters` the unlocked neighbours' ids, `players` { playerId: candidate }. A tie goes the way the
 * players voted, and if that is a tie too, to the mayor in office. Returns { teddy, sheila, winner, by }.
 */
export function countVotes(voters, players, chance, seed) {
  const n = { [TEDDY]: 0, [SHEILA]: 0 };
  const by = {};
  for (const id of voters) {
    by[id] = voteOf(id, chance, seed);
    n[by[id]]++;
  }
  const mine = { [TEDDY]: 0, [SHEILA]: 0 };
  for (const c of Object.values(players ?? {})) if (CANDIDATES.includes(c)) mine[c]++;
  const teddy = n[TEDDY] + mine[TEDDY];
  const sheila = n[SHEILA] + mine[SHEILA];
  const winner = teddy !== sheila ? (teddy > sheila ? TEDDY : SHEILA) : mine[SHEILA] > mine[TEDDY] ? SHEILA : TEDDY;
  return { teddy, sheila, winner, by };
}

/** The news of each change, for chat. `names`: { teddy, sheila }. */
export function phaseNews(phase, names, result) {
  if (phase === "campaign") return `§eElection news: ${names.teddy} and ${names.sheila} are both running for president of the town. The vote is held once a white house stands.`;
  if (phase === "voting") return "§eElection news: the white house stands, so the polls are open until dawn. Use the white house's lectern to cast your vote. Every neighbour votes too.";
  if (phase === "done" && result) return `§eElection news: ${names.teddy} ${result.teddy}, ${names.sheila} ${result.sheila}. ${names[result.winner]} is the town's president, and works at the white house by day.`;
  return undefined;
}

/** The line a candidate says about the election, by where it stands: a key of their lines. */
export function electionLine(id, phase, winner) {
  if (phase === "done") return winner === id ? "electionWon" : "electionLost";
  return phase === "voting" ? "electionVote" : "electionRun";
}

/** Whether the president is at the white house now: by day. */
export const inOffice = (time, g) => time >= g.from && time < g.to;

/**
 * Where the president stands: the first open cell beside the lectern (`open(x, y, z)` says whether a cell is air over
 * something to stand on), or undefined.
 */
export function officeSpot(lectern, open) {
  for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1], [0, 2], [2, 0], [-2, 0], [0, -2]]) {
    if (open(lectern.x + dx, lectern.y, lectern.z + dz)) return { x: lectern.x + dx + 0.5, y: lectern.y, z: lectern.z + dz + 0.5 };
  }
  return undefined;
}

/** The library's book of the election, once it is counted. */
export function electionBook(result, names) {
  if (!result) return undefined;
  const loser = result.winner === TEDDY ? SHEILA : TEDDY;
  return {
    title: "The Election",
    pages: [["§lThe town's first election§r", "", `${names.teddy}: ${result.teddy} votes`, `${names.sheila}: ${result.sheila} votes`, "", `${names[result.winner]} became president on day ${result.day}.`, `${names[loser]} took it ${loser === TEDDY ? "with a very long speech" : "with a joke"}.`, "", "Every unlocked neighbour voted, and so did you."].join("\n")],
  };
}
