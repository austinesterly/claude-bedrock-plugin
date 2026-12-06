// Kickball in the game (0.1.410; the plan and the rules are sports/kickballRules.js). The Sandlot stands at the end of
// the clubhouse's cyan tunnel: a schoolyard diamond under the open sky. With nobody at the scorer's table there is a
// ball to kick about: run into it and it goes where you look. The lectern by the way in starts a game: you are up to
// kick against a side of seven, and must score your runs before they put you out three times.
import { world, system, BlockPermutation, ListBlockVolume } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { BALANCE } from "../data/balance.js";
import { db } from "../persistence/db.js";
import { log, reportError } from "../core/log.js";
import { message } from "../platform/mc.js";
import { addSite, sportsDimension } from "./hub.js";
import { SPORTS, hubSigns } from "./hubRules.js";
import { sound, sayOnce } from "./kit.js";
import { throwBall, send, dropBall } from "./ball.js";
import { BALL, BALLS, lobIn, capped } from "./ballRules.js";
import { steer, yawTo, turnTo } from "./athleteRules.js";
import { LOT, LOT_V, KICK, NINES, FIELD, BASES, BASE_NAMES, MOUND, KPOSE, F, lotArea, lotBatches, lotClears, lotRows, lotBoardChanges, inLot, fair, overFence, ij, openNines, bestNine, nineById, kickOf, pathOf, runnerOf, baseAt, nextBase, fieldPlan, throwTo, pitchOf } from "./kickballRules.js";

const COL = "sports";
const KEY = "kickball";
const ATHLETE = "zoocraft:athlete";
const FIELDERS = 2; // the kits (the athlete's zoocraft:team): the side in the field, and the player's own side
const MATES = 3;
const K = { ...BALL, ...BALLS.kickball };
const O = () => BALANCE.sports.origin;
const W = (p) => ({ x: O().x + p.x, y: O().y + (p.y ?? 0), z: O().z + p.z }); // a point of the plan, in the world
const P = (l) => ({ x: l.x - O().x, y: l.y - O().y, z: l.z - O().z }); // a point of the world, in the plan
const flatDist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const record = () => db.get(COL, KEY) ?? { id: KEY, won: [] };
const cap = (s) => `${s.charAt(0).toUpperCase()}${s.slice(1)}`;
const DRAG = { floor: 0.546, air: 0.91 }; // of a body's sideways speed kept from one tick to the next (measured: basketball.js)
const MID = { x: (LOT.box.x0 + LOT.box.x1) / 2, y: 0, z: (LOT.box.z0 + LOT.box.z1) / 2 };
const REST = F(2.5, 2.5); // where the lot's own ball lies when nobody is playing

let active = false; // someone is in the Sandlot
let near = []; // the players in it (refreshed twice a second)
let free; // the ball to kick about with no game on
let freeAt = 0; // the tick it may next be laid down
let game; // the game under way, or undefined
let board; // the picture the board shows
let trophyDue = true; // the plinth in the clubhouse may not show the best trophy yet
const told = new Map();
const say = (player, text, key, every) => sayOnce(told, player, text, key, every);

const court = { rims: [], on: onBall };

// ---------------------------------------------------------------------------------------------------------------
// The Sandlot, built with the clubhouse.

function afterBuilt(d, at) {
  try {
    const block = d.getBlock(at(LOT.sign));
    block?.setPermutation(BlockPermutation.resolve("minecraft:standing_sign", { ground_sign_direction: LOT.sign.turn }));
    const sign = block?.getComponent("minecraft:sign");
    sign?.setText("Scorer's table\nUse the lectern\nto start a game");
    sign?.setWaxed(true);
  } catch (error) {
    reportError("sandlot sign", error);
  }
  board = undefined;
  trophyDue = true;
}

/** The Sandlot joins the clubhouse's plans (main.js, once at start). */
export function wireKickball() {
  addSite({ key: "lot", v: LOT_V, area: lotArea, batches: lotBatches, clears: lotClears, after: afterBuilt });
}

// ---------------------------------------------------------------------------------------------------------------
// The ball. There is one: the lot's own with no game on, the game's with one.

function playerOf(id) {
  return near.find((p) => p.id === id && p.isValid && p.dimension.id === SPORTS);
}

/** A ball put into play at a point of the plan. */
function ballFrom(c, v) {
  const d = sportsDimension();
  if (!d) return undefined;
  return throwBall(d, "kickball", W(c), v, court, {});
}

function onBall(b, what, data) {
  const gb = game?.ball;
  if (what === "lost") {
    if (free === b) free = undefined;
    if (gb?.b === b) gb.b = undefined;
    return;
  }
  if (what !== "floor" && what !== "wall" && what !== "roof" && what !== "land") return;
  if (what !== "land") sound("note.bd", b.c, Math.min(0.7, 0.15 + (data?.speed ?? 0)), 1.2);
  if (gb?.b !== b) return;
  gb.fly = false; // it has touched something: nobody can catch it on the fly now
  gb.pathAt = -1;
  if (gb.state === "thrown" && what !== "wall" && what !== "roof") gb.state = "loose"; // a throw nobody took
  if (gb.state === "pitch" && what === "wall") gb.hitWall = true;
}

/** A kick: the ball goes the way the kicker looks. `pitch` is how fast it was coming. */
function kick(player, b, pitch) {
  const look = player.getViewDirection();
  const pv = player.getVelocity();
  const v = kickOf(look, Math.hypot(pv.x, pv.z), pitch, KICK, P(b.c).y - K.radius);
  b.k = K;
  send(b, { x: v.x, y: v.y, z: v.z });
  b.meta.noKick = system.currentTick + 10;
  sound("note.bd", b.c, 1, 0.7);
  sound("random.pop", b.c, 0.7, 0.6);
  return v;
}

function removeFree() {
  if (free) dropBall(free);
  free = undefined;
}

/** With no game on: the lot's ball lies by home plate, and goes back there when it is lost or kicked out of reach. */
function tickFree() {
  if (free && !free.e.isValid) free = undefined;
  if (free) {
    const c = P(free.c);
    const f = ij(c);
    const behind = (f.i >= 0 && f.j >= 0 && Math.hypot(f.i, f.j) > LOT.fence + 0.75) || f.i > LOT.fence || f.j > LOT.fence;
    if (!inLot(c) || c.y < -1 || behind || (free.asleep && c.y > 0.8)) removeFree();
  }
  const now = system.currentTick;
  if (!free) {
    if (now < freeAt) return;
    free = ballFrom({ x: REST.x, y: K.radius + 0.02, z: REST.z }, { x: 0, y: 0, z: 0 });
    if (!free) freeAt = now + 100; // not loaded: another time
    return;
  }
  if (now < (free.meta.noKick ?? 0)) return;
  for (const p of near) {
    if (!p.isValid) continue;
    const l = p.location;
    if (flatDist(l, free.c) > 0.9 || free.c.y - l.y > KICK.low || free.c.y - l.y < -KICK.under) continue;
    const pv = p.getVelocity();
    if (Math.hypot(pv.x, pv.z) < 0.06) continue; // standing by it is not a kick
    kick(p, free, 0);
    say(p, "§7Run into the ball to kick it where you look: look up for a high one. The lectern by the way in starts a game.", "how", 24000);
    break;
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The board.

function draw() {
  const d = sportsDimension();
  if (!d) return;
  const rows = game ? lotRows(game.runs, game.outs, game.strikes) : lotRows(0, 0, 0).map((r) => r.replace(/[hac]/g, "."));
  try {
    for (const c of lotBoardChanges(board, rows)) d.fillBlocks(new ListBlockVolume(c.cells.map(W)), c.id);
    board = rows;
  } catch (error) {
    reportError("sandlot board", error);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The athletes: seven in the field, and the player's own side on the bases.

function spawnAthlete(at, team, face) {
  const d = sportsDimension();
  const e = d.spawnEntity(ATHLETE, W({ x: at.x, y: 0, z: at.z }));
  const yaw = yawTo(at, face);
  e.setRotation({ x: 0, y: yaw });
  try {
    e.setProperty("zoocraft:team", team);
  } catch (error) {
    reportError("kickball kit", error);
  }
  return { e, v: { x: 0, z: 0 }, yaw, pose: -1, has: false };
}

function setPose(m, pose) {
  if (m.pose === pose) return;
  m.pose = pose;
  try {
    m.e.setProperty("zoocraft:pose", pose);
  } catch {
    // gone
  }
}

function setHas(m, has) {
  if (m.has === has) return;
  m.has = has;
  try {
    m.e.setProperty("zoocraft:ball", has ? 1 : 0);
  } catch {
    // gone
  }
}

function removeAthletes() {
  for (const m of [...(game?.men ?? []), ...(game?.mates ?? [])]) {
    try {
      if (m.e?.isValid) m.e.remove();
    } catch {
      // gone
    }
  }
}

/** An athlete's move this tick: towards `go` (a point of the plan), facing `face`. */
function move(m, at, go, speed, accel, face) {
  m.v = steer(m.v, at, go, speed, accel);
  const gv = m.e.getVelocity();
  const kept = m.e.isOnGround ? DRAG.floor : DRAG.air;
  m.e.applyImpulse({ x: m.v.x - gv.x * kept, y: 0, z: m.v.z - gv.z * kept });
  const moving = Math.hypot(m.v.x, m.v.z) > 0.03;
  const want = face ? yawTo(at, face) : moving ? yawTo({ x: 0, z: 0 }, m.v) : m.yaw;
  m.yaw = turnTo(m.yaw, want, 28);
  m.e.setRotation({ x: 0, y: m.yaw });
  return moving;
}

// Athletes and balls left by a game that ended without its script (the world was closed mid-game).
function sweep() {
  try {
    const d = sportsDimension();
    const at = W(MID);
    const mine = new Set([...(game?.men ?? []), ...(game?.mates ?? [])].map((m) => m.e?.id));
    const ball = game?.ball.b?.id ?? free?.id;
    // only the Sandlot's own: other halls stand near
    for (const e of d.getEntities({ type: ATHLETE, location: at, maxDistance: 45 })) if (!mine.has(e.id) && inLot(P(e.location))) e.remove();
    for (const e of d.getEntities({ type: "zoocraft:ball", location: at, maxDistance: 45 })) if (e.id !== ball && inLot(P(e.location))) e.remove();
  } catch {
    // unloaded
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The player's side: a teammate stands on each base the player has won, and runs on when the player touches a base.

function addMate(base, from) {
  try {
    const at = from ?? baseAt(base);
    const m = spawnAthlete(at, MATES, baseAt(base + 1));
    Object.assign(m, { base, at: base, scored: false, home: 0 });
    game.mates.push(m);
  } catch (error) {
    reportError("kickball teammate", error);
  }
}

/** Every teammate on base goes on one: the one from third comes home, and that is a run. */
function advanceMates() {
  let runs = 0;
  for (const m of game.mates) {
    if (m.scored) continue;
    m.base += 1;
    if (m.base >= 4) {
      m.scored = true;
      runs += 1;
    }
  }
  if (runs) score(runs);
}

function tickMates() {
  const g = game;
  const cheer = g.phase === "over" && g.won === "home";
  for (const m of g.mates) {
    if (!m.e.isValid) continue;
    const at = P(m.e.location);
    // base by base, in order: never across the middle
    let goal = baseAt(Math.min(m.at + 1, m.base));
    if (m.at >= m.base) goal = baseAt(m.base);
    if (flatDist(at, goal) <= 0.5 && m.at < m.base) {
      m.at += 1;
      goal = baseAt(Math.min(m.at + 1, m.base));
    }
    const far = flatDist(at, goal) > 0.35;
    const moving = move(m, at, far ? goal : undefined, KICK.runner, 0.06, far ? undefined : m.scored ? LOT.home : MOUND);
    if (m.scored && !far) m.home += 1;
    setPose(m, moving ? KPOSE.run : m.scored || cheer ? KPOSE.cheer : KPOSE.stand);
  }
}

/** The teammates who have come home leave the field. */
function clearScored() {
  const g = game;
  for (const m of g.mates.filter((x) => x.scored)) {
    try {
      if (m.e.isValid) m.e.remove();
    } catch {
      // gone
    }
  }
  g.mates = g.mates.filter((x) => !x.scored);
}

// ---------------------------------------------------------------------------------------------------------------
// The game.

function start(player, tier) {
  if (game) return;
  const d = sportsDimension();
  if (!d) return;
  removeFree();
  sweep();
  game = { tier, player: player.id, runs: 0, outs: 0, strikes: 0, phase: "wait", t: 600, away: 0, men: [], mates: [], mem: {}, ball: { state: "held", holder: 0 }, runner: undefined, snap: undefined, playT: 0, wake: 0, stall: 0, owed: 0, won: undefined };
  try {
    game.men = FIELD.map((f, n) => Object.assign(spawnAthlete(f.post, FIELDERS, LOT.home), { n, noPick: 0 }));
    setHas(game.men[0], true);
  } catch (error) {
    reportError("kickball side", error);
    removeAthletes();
    game = undefined;
    return;
  }
  draw();
  message(player, `§6Kickball against ${tier.squad}. §fCome to home plate. Run into the pitch to kick it where you look, then run the bases: first is on your right. Score ${tier.need} runs before they put you out three times.`);
  log(`kickball: ${tier.id} started`);
}

function finish(who) {
  const g = game;
  if (!g || g.phase === "over") return;
  const player = playerOf(g.player);
  g.phase = "over";
  g.t = 100;
  g.won = who;
  holdBall();
  draw();
  sound("raid.horn", W({ x: MOUND.x, y: 3, z: MOUND.z }), 0.6, 1.2);
  const tier = g.tier;
  if (who === "home") {
    const rec = record();
    const first = !rec.won.includes(tier.id);
    if (first) {
      db.put(COL, { ...rec, won: [...rec.won, tier.id] });
      trophyDue = true;
    }
    if (player) {
      const next = NINES[NINES.indexOf(tier) + 1];
      message(player, `§6You win, ${g.runs} runs!${first ? ` §fA ${tier.medal} trophy stands on the kickball plinth in the clubhouse.${next ? ` ${cap(next.squad)} will play you now.` : " There is nobody left to beat."}` : ""}`);
      sound("random.levelup", player.location, 0.8, 1);
    }
  } else if (player) message(player, `§7Three out: ${tier.squad} win, with you ${tier.need - g.runs} short. The scorer's table will start another.`);
  log(`kickball: ${tier.id} ended ${who} runs ${g.runs} outs ${g.outs}`);
}

function stop(why) {
  if (!game) return;
  const player = playerOf(game.player) ?? world.getAllPlayers().find((p) => p.id === game.player);
  if (player && why) message(player, why);
  removeAthletes();
  if (game.ball.b) dropBall(game.ball.b);
  game = undefined;
  draw();
}

/** A kick still in the air, or not yet called fair: nothing that happens on the bases counts until it is. */
const pending = (gb) => gb.state === "loose" && !gb.judged;

function score(n) {
  const g = game;
  if (g.phase === "live" && pending(g.ball)) {
    g.owed += n; // a teammate is home before the kick has come down: a catch or a foul takes the run back
    return;
  }
  g.runs += n;
  draw();
  const player = playerOf(g.player);
  if (player) sound("random.orb", player.location, 0.7, 1.1);
  if (g.runs >= g.tier.need) finish("home");
}

/** The kick is fair and down: the runs that were waiting on it count. */
function settle() {
  const g = game;
  if (!g.owed || pending(g.ball)) return;
  const n = g.owed;
  g.owed = 0;
  score(n);
}

/** The ball in the pitcher's hands, wherever it was: nothing more can come of it. */
function holdBall() {
  const gb = game.ball;
  if (gb.b) dropBall(gb.b);
  if (gb.state === "held" && gb.holder !== undefined) return;
  for (const m of game.men) setHas(m, false);
  Object.assign(gb, { b: undefined, state: "held", holder: 0, to: undefined });
  setHas(game.men[0], true);
}

function give(n) {
  const gb = game.ball;
  if (gb.b) dropBall(gb.b);
  for (const m of game.men) setHas(m, false);
  Object.assign(gb, { b: undefined, state: "held", holder: n, to: undefined });
  setHas(game.men[n], true);
}

/** The play is over: the next pitch comes when everybody is back. */
function endPlay() {
  const g = game;
  if (g.phase === "over") return;
  if (g.owed) {
    g.ball.judged = true;
    settle();
    if (g.phase === "over") return;
  }
  g.phase = "ready";
  g.t = KICK.settle;
  g.runner = undefined;
  g.snap = undefined;
  g.mem = { ...g.mem, chaser: undefined };
  const gb = g.ball;
  if (gb.state !== "held") holdBall();
}

/** What a foul ball or a caught one undoes: the teammates go back where they were, and their runs with them. */
function undo() {
  const g = game;
  g.owed = 0;
  if (!g.snap) return;
  if (g.runs !== g.snap.runs) {
    g.runs = g.snap.runs;
    draw();
  }
  g.mates.forEach((m, i) => {
    m.base = g.snap.bases[i] ?? m.base;
    m.at = m.base;
    m.scored = false;
    m.home = 0;
  });
}

function out(player, why) {
  const g = game;
  g.outs += 1;
  g.strikes = 0;
  draw();
  sound("note.bass", player.location, 0.9, 0.6);
  message(player, `§c${why} §f${g.outs >= KICK.outs ? "That is three." : g.outs === 1 ? "One out." : "Two out."}`);
  if (g.outs >= KICK.outs) finish("away");
  else endPlay();
}

function foul(player) {
  undo();
  sound("note.hat", player.location, 0.8, 0.8);
  message(player, "§7Foul ball. Back to the plate: no strike.");
  endPlay();
}

/** The ball is out of the park: over the fence on the fly is a home run, off the ground it is two bases. */
function outOfPark(player, fly) {
  const g = game;
  const r = g.runner;
  g.ball.judged = true;
  settle();
  if (fly) {
    for (let n = r.last; n < 4 && g.phase === "live"; n++) advanceMates();
    sound("random.levelup", player.location, 0.9, 1.3);
    if (g.phase === "live" || g.won === "home") message(player, "§6Home run! §fOver the fence: everybody comes home.");
    if (g.phase === "live") score(1);
  } else {
    for (let n = r.last; n < 2 && g.phase === "live"; n++) advanceMates();
    if (g.phase === "live") {
      message(player, "§6Over the fence on the bounce: two bases. §fA teammate takes second for you.");
      if (r.last < 2) addMate(2, r.last >= 1 ? P(player.location) : BASES[0]);
      else if (r.last < 4) addMate(r.last);
    }
  }
  if (g.phase === "live") endPlay();
}

function pitch() {
  const g = game;
  const gb = g.ball;
  const p = pitchOf(g.tier);
  const b = ballFrom({ x: p.from.x, y: K.radius + (p.bouncy ? 0.5 : 0.02), z: p.from.z }, p.v);
  if (!b) return;
  b.k = { ...K, roll: KICK.pitchRoll }; // a pitch keeps its pace to the plate
  for (const m of g.men) setHas(m, false);
  Object.assign(gb, { b, state: "pitch", holder: undefined, to: undefined, fly: false, judged: false, hitWall: false, born: system.currentTick });
  g.phase = "pitch";
  sound("random.bow", b.c, 0.5, 0.8);
}

/** With no play on, a ball on its way back to the pitcher is taken by whoever it was thrown to, or is the pitcher's anyway. */
function tidyBall() {
  const gb = game.ball;
  if (gb.state === "held") return;
  if (gb.b && gb.state === "thrown" && gb.to !== undefined) {
    const m = game.men[gb.to];
    const c = P(gb.b.c);
    const at = P(m.e.location);
    if (flatDist(at, c) <= KICK.catchNear && c.y - at.y <= KICK.catchHigh && c.y - at.y >= -0.5) {
      give(gb.to);
      sound("random.pop", m.e.location, 0.5, 0.8);
      return;
    }
    if (system.currentTick <= gb.due) return;
  }
  holdBall();
}

/** Between plays: everybody back, the player at the plate, then the pitch. */
function tickReady(player) {
  const g = game;
  const gb = g.ball;
  tidyBall();
  const at = P(player.location);
  const pitcher = g.men[0];
  const set = gb.state === "held" && gb.holder === 0 && flatDist(P(pitcher.e.location), MOUND) <= 1.2;
  const atPlate = flatDist(at, LOT.home) <= 3.5;
  if (!atPlate) say(player, "§7Come back to home plate for the next pitch.", "plate", 300);
  if (!set || !atPlate) {
    g.t = Math.max(g.t, 25);
    // the ball has been too long coming back: the pitcher has another
    if (atPlate && ++g.stall > 300 && gb.holder !== 0) give(0);
    return;
  }
  g.stall = 0;
  g.t -= 1;
  if (g.t === 12) clearScored();
  if (g.t <= 0) pitch();
}

function tickPitch(player) {
  const g = game;
  const gb = g.ball;
  const b = gb.b;
  const now = system.currentTick;
  if (!b) {
    endPlay();
    return;
  }
  const c = P(b.c);
  const at = P(player.location);
  if (flatDist(at, c) <= KICK.touch && c.y - at.y <= KICK.low && c.y - at.y >= -KICK.under && flatDist(c, LOT.home) <= KICK.zone) {
    // kicked: the ball is in play, and the kicker is a runner
    const v = b.asleep ? { x: 0, z: 0 } : b.asked;
    kick(player, b, Math.hypot(v.x, v.z));
    Object.assign(gb, { state: "loose", fly: true, judged: false, pathAt: -1 });
    g.phase = "live";
    g.playT = 0;
    g.wake = now + g.tier.react;
    g.runner = { last: 0, done: false };
    g.snap = { runs: g.runs, bases: g.mates.map((m) => m.base) };
    return;
  }
  const f = ij(c);
  if (f.i + f.j < -KICK.past * Math.SQRT2 || b.asleep || gb.hitWall || now - gb.born > 120 || !inLot(c)) {
    // gone by: a strike
    g.strikes += 1;
    holdBall();
    if (g.strikes >= KICK.strikes) out(player, "Strike three: you are out.");
    else {
      draw();
      sound("note.hat", player.location, 0.8, 0.6);
      message(player, `§7Strike ${g.strikes === 1 ? "one" : "two"}.`);
      endPlay();
    }
  }
}

/** A fielder takes the ball out of the air or off the ground. Returns true once the play is decided by it. */
function fielderTakes(player, m, c) {
  const g = game;
  const gb = g.ball;
  const now = system.currentTick;
  if (gb.state === "loose" && gb.fly) {
    if (Math.random() < g.tier.catches) {
      give(m.n);
      sound("random.pop", m.e.location, 0.9, 0.6);
      undo();
      out(player, "Caught on the fly: you are out.");
      return true;
    }
    // it comes out of their hands
    gb.fly = false;
    gb.pathAt = -1;
    m.noPick = now + 25;
    const v = gb.b.asked;
    // it falls at their feet: never a hop over the fence behind them (seen on the test server at 0.25 of its pace and 0.2 up)
    send(gb.b, { x: v.x * 0.12 + (Math.random() - 0.5) * 0.1, y: 0.08, z: v.z * 0.12 + (Math.random() - 0.5) * 0.1 });
    sound("note.bd", m.e.location, 0.6, 1.5);
    message(player, "§7Dropped!");
    if (!gb.judged) {
      if (fair(c)) gb.judged = true;
      else {
        foul(player);
        return true;
      }
    }
    return false;
  }
  if (gb.state === "loose" && !gb.judged) {
    // picked up before anyone could say: it is judged where they got it
    if (!fair(c)) {
      foul(player);
      return true;
    }
    gb.judged = true;
  }
  give(m.n);
  sound("random.pop", m.e.location, 0.5, 0.8);
  return false;
}

function throwBy(m, to, easy) {
  const g = game;
  const gb = g.ball;
  const at = P(m.e.location);
  const mate = P(g.men[to].e.location);
  const d = flatDist(at, mate) || 1;
  const from = { x: at.x + ((mate.x - at.x) / d) * 0.5, y: at.y + 1.6, z: at.z + ((mate.z - at.z) / d) * 0.5 };
  const aim = throwTo(from, { x: mate.x, y: mate.y, z: mate.z }, g.tier, Math.random, easy);
  setHas(m, false);
  const b = ballFrom(from, capped(lobIn(from, aim.to, aim.ticks, K), K.max));
  if (!b) {
    holdBall();
    return;
  }
  Object.assign(gb, { b, state: "thrown", holder: undefined, to, by: m.n, fly: false, due: system.currentTick + aim.ticks + 8, pathAt: -1 });
  m.noPick = system.currentTick + 12;
  sound("random.bow", W(from), 0.4, 0.75);
}

/** The side in the field: what each of the seven does this tick. */
function tickField(player) {
  const g = game;
  const gb = g.ball;
  const tier = g.tier;
  const now = system.currentTick;
  const live = g.phase === "live";
  const men = g.men.map((m) => P(m.e.location));
  let bp;
  if (gb.b) {
    bp = P(gb.b.c);
    if (gb.state === "loose" && (gb.pathAt < 0 || now - gb.pathAt >= 3)) {
      gb.path = pathOf(bp, gb.b.asleep ? { x: 0, y: 0, z: 0 } : gb.b.asked, gb.b.grounded, 0, K);
      gb.pathAt = now;
    }
  } else if (gb.holder !== undefined) bp = { x: men[gb.holder].x, y: 1, z: men[gb.holder].z };
  else bp = { x: MOUND.x, y: 0, z: MOUND.z };
  const at = P(player.location);
  const r = g.runner;
  const runner = r ? { ...runnerOf(r.last, at), safe: r.done } : { last: 0, x: at.x, z: at.z, on: true, committed: false, next: 1, safe: true };
  const s = { now, live, wake: g.wake, ball: { state: gb.state, holder: gb.holder, to: gb.to, x: bp.x, y: bp.y, z: bp.z, path: gb.state === "loose" ? gb.path : undefined }, runner, men, mem: g.mem };
  const plan = fieldPlan(s, tier);
  g.mem = plan.mem;
  const over = g.phase === "over";
  for (const m of g.men) {
    const o = plan.orders[m.n];
    const moving = move(m, men[m.n], over ? undefined : o.go, o.speed, tier.accel, over ? LOT.home : o.face);
    let pose = o.pose;
    if (over) pose = g.won === "away" ? KPOSE.cheer : KPOSE.stand;
    else if (m.has && pose !== KPOSE.windup) pose = moving ? KPOSE.carry : KPOSE.ready;
    else if (pose === KPOSE.run && !moving) pose = KPOSE.stand;
    // the pitcher winds up for the pitch
    if (m.n === 0 && g.phase === "ready" && m.has && g.t <= 12 && !moving) pose = KPOSE.windup;
    setPose(m, pose);
    if (!over && o.act?.throw !== undefined && m.has && gb.state === "held" && gb.holder === m.n) throwBy(m, o.act.throw, o.act.easy);
  }
}

/** A kicked ball in play: where it is, who has it, where the runner is. */
function tickLive(player) {
  const g = game;
  const gb = g.ball;
  const now = system.currentTick;
  const r = g.runner;
  g.playT += 1;
  if (gb.state !== "held" && !gb.b) {
    // the ball was lost with its chunk: nothing counts
    undo();
    message(player, "§7The ball is lost: no play.");
    endPlay();
    return;
  }
  if (gb.state === "thrown" && now > gb.due) gb.state = "loose";
  if (gb.state === "loose") {
    const c = P(gb.b.c);
    const f = ij(c);
    const h = Math.hypot(f.i, f.j);
    if (overFence(c) || (f.i >= 0 && f.j >= 0 && h > LOT.fence + 0.75)) {
      outOfPark(player, gb.fly);
      return;
    }
    if (!inLot(c) || f.i > LOT.fence || f.j > LOT.fence || (gb.b.asleep && c.y > 0.8)) {
      // out of everybody's reach
      if (gb.judged) outOfPark(player, false);
      else foul(player);
      return;
    }
    if (!gb.judged && !gb.fly && (h >= KICK.judge || gb.b.asleep)) {
      if (fair(c)) gb.judged = true;
      else {
        foul(player);
        return;
      }
    }
  }
  // --- the fielders' hands
  if ((gb.state === "loose" || gb.state === "thrown") && now >= g.wake) {
    const c = P(gb.b.c);
    for (const m of g.men) {
      if (now < m.noPick) continue;
      const at = P(m.e.location);
      const high = c.y - at.y;
      if (flatDist(at, c) > KICK.catchNear || high < -0.5 || high > (gb.fly || gb.state === "thrown" ? KICK.catchHigh : KICK.pickHigh)) continue;
      if (fielderTakes(player, m, c)) return;
      break;
    }
  }
  if (game !== g || g.phase !== "live") return;
  settle();
  if (g.phase !== "live") return;
  // --- the runner
  const at = P(player.location);
  if (!r.done) {
    const nb = nextBase(r.last);
    if (flatDist(at, baseAt(nb)) <= KICK.on) {
      r.last = nb;
      sound("note.pling", player.location, 0.7, 0.9 + nb * 0.15);
      advanceMates();
      if (g.phase !== "live") return;
      if (nb === 4) {
        r.done = true;
        message(player, "§6You are home!");
        score(1);
        if (g.phase === "live") endPlay();
        return;
      }
    }
    const st = runnerOf(r.last, at);
    if (gb.state === "held") {
      const hp = P(g.men[gb.holder].e.location);
      if (!st.on && flatDist(hp, at) <= KICK.tag) {
        out(player, "Tagged out!");
        return;
      }
      if (!st.on && st.committed && flatDist(hp, baseAt(st.next)) <= KICK.on) {
        out(player, `Out at ${BASE_NAMES[st.next % 4]}: the ball got there first.`);
        return;
      }
      if (st.on && gb.holder === 0 && flatDist(hp, MOUND) <= 1.5) {
        message(player, `§6Safe at ${BASE_NAMES[r.last]}. §fA teammate takes your base: back to home plate.`);
        addMate(r.last);
        endPlay();
        return;
      }
    }
    if (g.playT > KICK.long) {
      if (st.on) {
        addMate(r.last);
        message(player, `§6Safe at ${BASE_NAMES[r.last]}. §fA teammate takes your base: back to home plate.`);
        endPlay();
      } else out(player, "Called out: off your base too long.");
    }
  }
}

function tickGame() {
  const g = game;
  const player = playerOf(g.player);
  if (g.men.some((m) => !m.e.isValid)) {
    stop("§7The fielders are lost: the game is called off.");
    return;
  }
  if (g.phase === "over") {
    tidyBall();
    tickField(player ?? { location: W(LOT.home) });
    tickMates();
    if (--g.t <= 0) stop();
    return;
  }
  if (!player) {
    stop();
    return;
  }
  const at = P(player.location);
  // walked off: the game is called
  if (inLot(at)) g.away = 0;
  else if (++g.away > 100) {
    stop("§7You left the lot: the game is called off.");
    return;
  }
  if (g.phase === "wait") {
    tidyBall();
    if (flatDist(at, LOT.home) <= 3.5) {
      g.phase = "ready";
      g.t = KICK.settle + 20;
    } else if (--g.t <= 0) {
      stop("§7Nobody came to the plate: the game is called off.");
      return;
    }
  } else if (g.phase === "ready") tickReady(player);
  else if (g.phase === "pitch") tickPitch(player);
  else if (g.phase === "live") tickLive(player);
  if (game !== g) return;
  tickField(player);
  tickMates();
  if (system.currentTick % 40 === 0) {
    try {
      player.addEffect("saturation", 60, { showParticles: false });
    } catch {
      // none
    }
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The scorer's table.

/** A use on the Sandlot's lectern opens the scorer's table (main.js, before the game's own use). */
export function kickUseBefore(e) {
  const b = e.block;
  if (b?.typeId !== "minecraft:lectern" || b.dimension.id !== SPORTS) return false;
  const t = W(LOT.table);
  if (b.x !== t.x || b.y !== t.y || b.z !== t.z) return false;
  if (!e.isFirstEvent) return true;
  const player = e.player;
  system.run(() => scorerMenu(player).catch((error) => reportError("sandlot table", error)));
  return true;
}

const HOW = [
  "You are up to kick. Stand by home plate: the pitcher rolls the ball at it.",
  "Run into the ball to kick it. It goes where you look: look level to keep it on the ground, look up for a high one, and take a run at it for a long one.",
  "Then run the bases in order: first is on your right, then second, third, and home. Touch each one.",
  "You are out if a fielder catches your kick before it lands, if the ball is held on the base you are running to before you get there, or if a fielder with the ball touches you off a base.",
  "Stop on a base and you are safe once the ball is back with the pitcher. A teammate takes your base, and comes round as you kick again: every one who gets home is a run.",
  "Once you are more than two steps off a base you must go on to the next.",
  "A kick that lands outside the white lines is a foul: it does not count. A pitch you let go by is a strike, and three strikes is an out.",
  "Over the fence on the fly is a home run: it takes a sprint, a jump and a good look upward.",
].join("\n\n");

async function scorerMenu(player) {
  const rec = record();
  const open = openNines(rec.won);
  const body = [];
  if (game) body.push(game.player === player.id ? `§7Your game against ${game.tier.squad} is under way.` : "§7A game is under way.");
  else body.push("§7You are up to kick against seven in the field. Score your runs before three outs.");
  for (const t of NINES) {
    const won = rec.won.includes(t.id);
    body.push(open.includes(t) ? `§f${cap(t.squad)}§7, ${t.need} runs to win: ${won ? `beaten (${t.medal} trophy)` : "not beaten yet"}` : `§8${cap(t.squad)}: beat ${NINES[NINES.indexOf(t) - 1].squad} first`);
  }
  const form = new ActionFormData().title("Scorer's Table").body(body.join("\n"));
  const acts = [];
  if (game) {
    if (game.player === player.id) {
      form.button("End the game");
      acts.push(() => stop("§7The game is called off."));
    }
  } else {
    for (const t of open) {
      form.button(`Play ${t.squad}`);
      acts.push(() => {
        if (!inLot(P(player.location))) return;
        start(player, t);
      });
    }
  }
  form.button("How to play");
  acts.push(() => new ActionFormData().title("How to play").body(HOW).button("Back").show(player).then(() => undefined));
  form.button("Close");
  const res = await form.show(player);
  if (res.canceled || res.selection === undefined) return;
  await acts[res.selection]?.();
}

// ---------------------------------------------------------------------------------------------------------------
// The trophy on the clubhouse's plinth: the best one won.

function setTrophy() {
  const best = bestNine(record().won);
  if (!best) {
    trophyDue = false;
    return;
  }
  try {
    const d = sportsDimension();
    const s = hubSigns().find((x) => x.game === "kickball");
    let block;
    try {
      block = d?.getBlock(W({ x: s.plinth.x, y: s.plinth.y + 1, z: s.plinth.z }));
    } catch {
      block = undefined;
    }
    if (!block) return; // not loaded: another time
    trophyDue = false;
    if (block.typeId !== best.trophy) block.setType(best.trophy);
  } catch (error) {
    trophyDue = false;
    reportError("kickball trophy", error);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The Sandlot's clocks.

/** Twice a second: who is in the Sandlot, and whether its ball and its game still make sense. */
export function tickLot() {
  const d = sportsDimension();
  let here = [];
  try {
    if (d) here = d.getPlayers().filter((p) => inLot(P(p.location)));
  } catch {
    here = [];
  }
  near = here;
  if (trophyDue && d && d.getPlayers().length) setTrophy();
  if (!here.length) {
    if (active) {
      active = false;
      if (game) stop();
      removeFree();
      sweep();
    }
    return;
  }
  if (!active) {
    active = true;
    sweep();
    draw();
  }
}

/** Every tick while someone is in the Sandlot: the ball to kick about, or the game. */
export function tickKickball() {
  if (!active) return;
  if (game) tickGame();
  else tickFree();
}

/** For the bench: what the Sandlot thinks. */
export function kickballDebug() {
  const gb = game?.ball;
  return {
    active,
    near: near.length,
    free: free ? { c: free.c, asleep: free.asleep } : undefined,
    game: game
      ? {
          tier: game.tier.id,
          runs: game.runs,
          outs: game.outs,
          strikes: game.strikes,
          phase: game.phase,
          t: game.t,
          playT: game.playT,
          runner: game.runner,
          ball: { state: gb.state, holder: gb.holder, to: gb.to, fly: gb.fly, judged: gb.judged, c: gb.b?.c, v: gb.b?.asked, asleep: gb.b?.asleep },
          men: game.men.map((m) => ({ at: m.e?.isValid ? m.e.location : undefined, has: m.has, pose: m.pose })),
          mates: game.mates.map((m) => ({ base: m.base, at: m.at, scored: m.scored, loc: m.e?.isValid ? m.e.location : undefined })),
          mem: game.mem,
        }
      : undefined,
    won: record().won,
    board,
  };
}

/** For the bench: start a game without the form, and hand over internals. */
export const benchKick = { start: (player, id) => start(player, nineById(id)), stop: () => stop() };
