// Football in the game (0.1.415; the plan and the rules are sports/footballRules.js). The Lantern Bowl lies at the
// end of the clubhouse's brown tunnel: a brick bowl of stands round a gridiron, lit from four towers. The lectern by
// the way in starts a game: the player and three partners against four. The player is the quarterback when their
// side has the ball (it is snapped to them when they stand behind their centre, and thrown by using it) and the
// safety when it has not. The line the ball lies on is drawn blue across the turf, the line to reach yellow.
import { world, system, BlockPermutation, ListBlockVolume } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { BALANCE } from "../data/balance.js";
import { db } from "../persistence/db.js";
import { log, reportError } from "../core/log.js";
import { message } from "../platform/mc.js";
import { addSite, sportsDimension } from "./hub.js";
import { SPORTS, hubSigns } from "./hubRules.js";
import { onBallUse, sound, sayOnce, handBall, takeBall, ballSlot } from "./kit.js";
import { throwBall, restBall, dropBall, send } from "./ball.js";
import { lobIn } from "./ballRules.js";
import { steer, yawTo, turnTo } from "./athleteRules.js";
import { BOWL, BOWL_V, GRID, FOOTBALL, SIDES, MATES, FPOSE, SLOTS, LEN, MIDZ, GOALX, bowlArea, bowlBatches, bowlClears, bowlRows, bowlBoardChanges, downLineChanges, inBowl, fieldOut, fw, spot, other, yardOf, lineColumn, lineup, atSnap, onside, routeFor, callRoutes, throwOf, catchOf, newGame, afterPlay, deadAt, scored, steppedOut, tackledBy, footballPlan, sideById } from "./footballRules.js";

const COL = "sports";
const KEY = "football";
const ATHLETE = "zoocraft:athlete";
export const FOOTBALL_ITEM = "zoocraft:football";
// the kits (the athlete's zoocraft:team): the home side in black under gold helmets, the visitors in white under crimson
const KIT = { home: 16, away: 17 };
const O = () => BALANCE.sports.origin;
const W = (p) => ({ x: O().x + p.x, y: O().y + (p.y ?? 0), z: O().z + p.z }); // a point of the plan, in the world
const P = (l) => ({ x: l.x - O().x, y: l.y - O().y, z: l.z - O().z }); // a point of the world, in the plan
const record = () => db.get(COL, KEY) ?? { id: KEY, won: [] };
const cap = (s) => `${s.charAt(0).toUpperCase()}${s.slice(1)}`;
// of a body's sideways speed kept from one tick to the next: MEASURED on a plain floor, and in the air
const KEPT = { floor: 0.546, air: 0.91 };
const MID = { x: (GOALX.home + GOALX.away) / 2, z: MIDZ };
const WIND = 5; // a quarterback's arm is drawn back this long before the ball goes
const ORD = ["", "1st", "2nd", "3rd", "4th"];
const flatDist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const yards = (blocks) => Math.max(0, Math.round(blocks * 2.5)); // a block is two and a half yards

let active = false; // someone is in the bowl
let near = []; // the players in it (refreshed twice a second)
let game; // the game under way, or undefined
let play; // with no game on: the ball that lies about ({ ball, state "lying" | "air" | "held", holder, by, thrownAt })
let board; // the picture the boards show
let lines; // the down's lines drawn on the turf ({ scrimmage, gain } as columns), or undefined
let trophyDue = true; // the plinth in the clubhouse may not show the best trophy yet
const hands = new Set(); // the ids of players with the ball in hand
const told = new Map();
const say = (player, text, key, every) => sayOnce(told, player, text, key, every);

// what a ball in the air meets is the game's to know: the turf or a wall ends a pass
const court = {
  rims: [],
  on(ball, what) {
    if (game?.fly === ball) {
      if (what === "floor" || what === "wall" || what === "roof" || what === "stopped" || what === "lost") game.landed = true;
      if (what === "lost") game.fly = undefined;
      return;
    }
    if (play?.ball !== ball) return;
    if (what === "lost") play = undefined;
    else if (what === "stopped") play.state = "lying";
    else if (what === "floor") sound("step.grass", ball.e.location, 0.6, 0.9);
  },
};

// ---------------------------------------------------------------------------------------------------------------
// The bowl, built with the clubhouse.

function afterBuilt(d, at) {
  try {
    const block = d.getBlock(at(BOWL.sign));
    block?.setPermutation(BlockPermutation.resolve("minecraft:standing_sign", { ground_sign_direction: BOWL.sign.turn }));
    const sign = block?.getComponent("minecraft:sign");
    sign?.setText("Scorer's table\nUse the lectern\nto start a game");
    sign?.setWaxed(true);
  } catch (error) {
    reportError("bowl sign", error);
  }
  board = undefined;
  lines = undefined;
  trophyDue = true;
}

/** The bowl joins the clubhouse's plans, and the ball in a hand is thrown by using it (main.js, once at start). */
export function wireFootball() {
  addSite({ key: "bowl", v: BOWL_V, area: bowlArea, batches: bowlBatches, clears: bowlClears, after: afterBuilt });
  onBallUse(FOOTBALL_ITEM, letFly);
  // a ball carried out of the world (it was closed with one in hand) is nothing when they come back
  world.afterEvents.playerSpawn.subscribe((e) => {
    try {
      if (e.initialSpawn && !hands.has(e.player.id)) takeBall(e.player, FOOTBALL_ITEM);
    } catch (error) {
      reportError("football spawn", error);
    }
  });
}

function playerOf(id) {
  return near.find((p) => p.id === id && p.isValid && p.dimension.id === SPORTS);
}

function draw() {
  const d = sportsDimension();
  if (!d) return;
  const rows = game ? bowlRows(game.g.home, game.g.away, game.phase === "over" ? undefined : game.g.down) : bowlRows(0, 0).map((r) => r.replace(/[hac]/g, "."));
  try {
    for (const c of bowlBoardChanges(board, rows)) d.fillBlocks(new ListBlockVolume(c.cells.map(W)), c.id);
    board = rows;
  } catch (error) {
    reportError("bowl board", error);
  }
}

// The down's lines on the turf: where the ball lies in blue, the line to reach in yellow (the goal line needs none).
function drawLines(now) {
  const d = sportsDimension();
  if (!d) return;
  if (!lines && !now) return;
  if (lines && now && lines.scrimmage === now.scrimmage && lines.gain === now.gain) return;
  try {
    for (const c of downLineChanges(lines, now)) d.fillBlocks(new ListBlockVolume(c.cells.map(W)), c.id);
    lines = now;
  } catch (error) {
    reportError("bowl lines", error);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The ball in a player's hand.

function slow(player) {
  try {
    player?.addEffect("slowness", 25, { amplifier: GRID.slow, showParticles: false });
  } catch {
    // gone
  }
}

function toHand(player) {
  hands.add(player.id);
  if (ballSlot(player, FOOTBALL_ITEM) >= 0) return true;
  if (handBall(player, FOOTBALL_ITEM)) return true;
  say(player, "§cThere is no free slot for the ball: empty one, or you cannot throw it.", "slot", 100);
  return false;
}

function fromHand(player) {
  if (!player) return;
  hands.delete(player.id);
  takeBall(player, FOOTBALL_ITEM);
  try {
    player.removeEffect("slowness");
  } catch {
    // gone
  }
}

// ---------------------------------------------------------------------------------------------------------------
// With no game on: a ball lies on the field, to pick up and throw.

function layBall() {
  const d = sportsDimension();
  if (!d || game) return;
  if (play?.ball) dropBall(play.ball);
  const ball = restBall(d, "football", W({ x: MID.x, y: FOOTBALL.radius, z: MID.z }), court, {});
  play = ball ? { ball, state: "lying", holder: undefined, by: undefined, thrownAt: -99 } : undefined;
}

function removeLoose() {
  if (play?.ball) dropBall(play.ball);
  if (play?.holder) fromHand(world.getAllPlayers().find((p) => p.id === play.holder));
  play = undefined;
}

function tickLoose() {
  const p = play;
  const now = system.currentTick;
  if (p.state === "held") {
    const holder = playerOf(p.holder);
    if (holder && ballSlot(holder, FOOTBALL_ITEM) >= 0) return;
    // gone from the bowl with it, or it has gone from their pockets
    if (now % 10 === 0) {
      fromHand(holder ?? world.getAllPlayers().find((x) => x.id === p.holder));
      play = undefined;
      layBall();
    }
    return;
  }
  if (!p.ball?.e?.isValid) {
    if (now % 40 === 0) layBall();
    return;
  }
  const c = P(p.ball.c);
  if (!inBowl(c) || c.y < -2) {
    layBall();
    return;
  }
  // picked up where it lies, or caught as it comes down (not by whoever has just thrown it)
  for (const pl of near) {
    if (!pl.isValid || hands.has(pl.id)) continue;
    if (p.state === "air" && (pl.id === p.by ? now - p.thrownAt < 20 : now - p.thrownAt < GRID.early)) continue;
    const l = P(pl.location);
    if (flatDist(l, c) > GRID.reachYou || c.y - l.y < -0.5 || c.y - l.y > GRID.high) continue;
    if (!toHand(pl)) continue;
    dropBall(p.ball);
    play = { ball: undefined, state: "held", holder: pl.id, by: undefined, thrownAt: now };
    sound("random.pop", pl.location, 0.6, 1.2);
    say(pl, "§7A football. Use it to throw it where you look. The lectern by the way in starts a game.", "loose", 6000);
    return;
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The athletes: the player's three partners, and the four across the line.

function spawnAthlete(id, side, at, tier) {
  const d = sportsDimension();
  const e = d.spawnEntity(ATHLETE, W({ x: at.x, y: 0, z: at.z }));
  const yaw = yawTo(at, MID);
  e.setRotation({ x: 0, y: yaw });
  try {
    e.setProperty("zoocraft:team", KIT[side]);
    e.setProperty("zoocraft:pose", FPOSE.stand);
  } catch (error) {
    reportError("football kit", error);
  }
  return { e, id, side, tier, v: { x: 0, z: 0 }, yaw, pose: FPOSE.stand, has: false, state: undefined };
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

// Whether an athlete is shown with the ball.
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
  for (const m of game?.men ?? []) {
    try {
      if (m.e?.isValid) m.e.remove();
    } catch {
      // gone
    }
  }
}

/** An athlete's move this tick: towards `o.go` (a point of the plan), turned as it should be. */
function move(m, at, o) {
  m.v = steer(m.v, at, o.go, o.speed ?? m.tier.speed, o.accel ?? m.tier.accel);
  const gv = m.e.getVelocity();
  const kept = m.e.isOnGround ? KEPT.floor : KEPT.air;
  m.e.applyImpulse({ x: m.v.x - gv.x * kept, y: 0, z: m.v.z - gv.z * kept });
  const moving = Math.hypot(m.v.x, m.v.z) > 0.03;
  const want = o.look && o.face ? yawTo(at, o.face) : moving ? yawTo({ x: 0, z: 0 }, m.v) : o.face ? yawTo(at, o.face) : m.yaw;
  m.yaw = turnTo(m.yaw, want, 30);
  m.e.setRotation({ x: 0, y: m.yaw });
  return moving;
}

// Athletes and balls left by a game that ended without its script (the world was closed mid-game).
function sweep() {
  try {
    const d = sportsDimension();
    const at = W({ x: MID.x, y: 0, z: MID.z });
    const mine = new Set((game?.men ?? []).map((m) => m.e?.id));
    const balls = new Set([game?.fly?.id, play?.ball?.id]);
    // only the bowl's own: other halls stand near
    for (const e of d.getEntities({ type: ATHLETE, location: at, maxDistance: 50 })) if (!mine.has(e.id) && inBowl(P(e.location))) e.remove();
    for (const e of d.getEntities({ type: "zoocraft:ball", location: at, maxDistance: 50 })) if (!balls.has(e.id) && inBowl(P(e.location))) e.remove();
  } catch {
    // unloaded
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The game.

const count = () => ({ home: 0, away: 0 });
const slotOf = (g, m) => SLOTS[g.g.has][m.human ? "p" : m.id];

/** Where the ball lies, as the player hears it: "your 20", "their 35", "midfield". */
function spotText(side, f) {
  let y = yardOf(f);
  // a hair short of midfield is not at it: the 49
  if (y.half === "mid" && Math.abs(f - LEN / 2) > 0.01) y = { n: 49, half: f < LEN / 2 ? "own" : "their" };
  if (y.half === "mid") return "midfield";
  return `${(side === "home") === (y.half === "own") ? "your" : "their"} ${y.n}`;
}

/** The down and how far there is to go. */
function situation(g) {
  const n = Math.max(1, yards(g.gain - g.at)); // never "0 yards to go": short of the line by anything is a yard
  return `${ORD[g.down]} down at ${spotText(g.has, g.at)}, ${n} ${n === 1 ? "yard" : "yards"} to ${g.gain >= LEN ? "the goal line" : "midfield"}`;
}

function start(player, tier) {
  if (game) return;
  const d = sportsDimension();
  if (!d) return;
  removeLoose();
  for (const p of near) if (hands.has(p.id)) fromHand(p);
  const g = newGame();
  game = { tier, player: player.id, g, phase: "huddle", since: system.currentTick, men: [], mem: {}, call: undefined, routes: undefined, ball: { state: "dead" }, fly: undefined, prev: undefined, landed: false, note: undefined, pending: undefined, snapAt: undefined, setAt: undefined, until: 0, next: undefined, cheer: undefined, downed: undefined, begun: false, away: 0, over: 0, won: undefined, st: { plays: 0, passes: count(), caught: count(), picks: count(), sacks: count(), runs: count(), tds: count(), firsts: count(), drops: 0, knocks: 0, away: 0, offside: 0, delay: 0 } };
  sweep();
  try {
    const at = lineup(g.has, g.at);
    game.men = [
      ...["m0", "m1", "m2"].map((id) => spawnAthlete(id, "home", at[SLOTS[g.has][id]], MATES)),
      ...["a0", "a1", "a2", "aq"].map((id) => spawnAthlete(id, "away", at[SLOTS[g.has][id]], tier)),
    ];
  } catch (error) {
    reportError("football sides", error);
    removeAthletes();
    game = undefined;
    return;
  }
  message(player, `§6Football against ${tier.squad}: three drives each, and a touchdown is 7. §fYou attack the far end. Your side has the ball first and you are its quarterback: stand behind your centre, the one crouched over the ball on the blue line. The ball is snapped to you when you are set. Look at a receiver and use the ball to throw it to them. Four downs to reach the yellow line at midfield, then four more to score.`);
  huddle();
  const call = /** @type {any} */ (game).call;
  message(player, `§f${cap(situation(g))}. §7Left: ${call.wl}. Right: ${call.wr}.`);
  log(`football: ${tier.id} started`);
}

// Everybody to their places for the next down; the centre has the ball.
function huddle() {
  const g = game;
  const now = system.currentTick;
  const player = playerOf(g.player);
  if (g.fly) dropBall(g.fly);
  g.fly = undefined;
  fromHand(player);
  for (const m of g.men) setHas(m, false);
  g.phase = "huddle";
  g.since = now;
  g.mem = {};
  g.ball = { state: "dead" };
  g.pending = undefined;
  g.setAt = undefined;
  g.cheer = undefined;
  g.downed = undefined;
  g.landed = false;
  const off = g.g.has;
  if (!g.call) g.call = callRoutes();
  g.routes = { wl: routeFor(off, g.g.at, "wl", g.call.wl), wr: routeFor(off, g.g.at, "wr", g.call.wr) };
  const centre = g.men.find((m) => SLOTS[off][m.id] === "c");
  if (centre) setHas(centre, true);
  drawLines({ scrimmage: lineColumn(off, g.g.at), gain: g.g.gain < LEN ? lineColumn(off, g.g.gain) : undefined });
  draw();
}

function finish(who) {
  const g = game;
  if (!g || g.phase === "over") return;
  const player = playerOf(g.player);
  g.phase = "over";
  g.over = GRID.over;
  g.won = who;
  fromHand(player);
  if (g.fly) dropBall(g.fly);
  g.fly = undefined;
  for (const m of g.men) setHas(m, false);
  drawLines(undefined);
  draw();
  sound("raid.horn", W({ x: MID.x, y: 3, z: MID.z }), 0.6, 1.2);
  const tier = g.tier;
  if (who === "home") {
    const rec = record();
    const first = !rec.won.includes(tier.id);
    if (first) {
      db.put(COL, { ...rec, won: [...rec.won, tier.id] });
      trophyDue = true;
    }
    if (player) {
      const next = SIDES[SIDES.indexOf(tier) + 1];
      message(player, `§6You win, ${g.g.home} to ${g.g.away}!${first ? ` §fA ${tier.medal} trophy stands on the Football plinth in the clubhouse.${next ? ` ${cap(next.squad)} will play you now.` : " There is nobody left to beat."}` : ""}`);
      sound("random.levelup", player.location, 0.8, 1);
    }
  } else if (player) message(player, who === "away" ? `§7${cap(tier.squad)} win, ${g.g.away} to ${g.g.home}. The scorer's table will start another.` : `§7A draw, ${g.g.home} all. The scorer's table will start another.`);
  log(`football: ${tier.id} ended ${who} ${g.g.home}-${g.g.away} ${JSON.stringify(g.st)}`);
}

function stop(why) {
  if (!game) return;
  const player = playerOf(game.player) ?? world.getAllPlayers().find((p) => p.id === game.player);
  if (player && why) message(player, why);
  fromHand(player);
  if (game.fly) dropBall(game.fly);
  removeAthletes();
  game = undefined;
  drawLines(undefined);
  if (active) layBall();
  draw();
}

/** The bodies the rules see: the player and the athletes, each in the place they play this down. */
function bodiesOf(player) {
  const g = game;
  /** @type {any[]} */
  const out = [];
  if (player) {
    const l = P(player.location);
    let v = { x: 0, z: 0 };
    let look = { x: 1, z: 0 };
    try {
      v = player.getVelocity();
      look = player.getViewDirection();
    } catch {
      // gone
    }
    const me = { id: player.id, side: "home", human: true, x: l.x, z: l.z, up: l.y, vx: v.x, vz: v.z, look: { x: look.x, y: look.y, z: look.z }, player };
    me.slot = slotOf(g, me);
    out.push(me);
  }
  for (const m of g.men) {
    const l = P(m.e.location);
    out.push({ id: m.id, side: m.side, slot: SLOTS[g.g.has][m.id], x: l.x, z: l.z, vx: m.v.x, vz: m.v.z, tier: m.tier, man: m });
  }
  return out;
}

// The athletes do as they are told this tick.
function obey(orders, bodies) {
  const g = game;
  for (const m of g.men) {
    let o = orders[m.id] ?? {};
    const at = bodies.find((x) => x.id === m.id);
    if (g.pending?.id === m.id) o = { go: undefined, speed: 0, face: g.pending.th.T, look: true, pose: FPOSE.windup };
    m.state = o.state;
    const moving = move(m, at, o);
    let pose = o.pose ?? FPOSE.stand;
    if (g.phase === "dead" || g.phase === "over") pose = g.downed === m.id ? FPOSE.down : g.cheer === m.side ? FPOSE.cheer : FPOSE.stand;
    else if (pose === FPOSE.stand && moving) pose = FPOSE.run;
    else if (pose === FPOSE.aim && moving) pose = FPOSE.hold;
    setPose(m, pose);
  }
}

// A pass leaves a hand.
function passIt(by, side, from, th) {
  const g = game;
  const d = sportsDimension();
  const now = system.currentTick;
  const ball = d ? throwBall(d, "football", W(from), th.v, court, {}) : undefined;
  g.st.passes[side] += 1;
  if (!ball) {
    whistle({ kind: "incomplete" }, "§7The pass is lost.");
    return;
  }
  try {
    ball.e.setRotation({ x: 0, y: yawTo({ x: 0, z: 0 }, th.v) });
  } catch {
    // gone
  }
  g.fly = ball;
  g.prev = { ...from };
  g.landed = false;
  g.ball = { state: "air", carrier: undefined, free: false, T: th.T, due: now + th.n, to: th.to, thrownAt: now };
  g.note = { to: th.to, side, by, at: now };
  sound("random.bow", W(from), 0.6, 0.8);
}

/** The ball in a player's hand is used: thrown, if they may throw it. */
function letFly(player) {
  if (!player.isValid || !hands.has(player.id)) {
    // a ball item with no ball behind it (the game was reloaded, or they carried it off): it is nothing
    takeBall(player, FOOTBALL_ITEM);
    return;
  }
  const l = P(player.location);
  const look = player.getViewDirection();
  const from = { x: l.x, y: l.y + GRID.hand, z: l.z };
  const g = game;
  if (g) {
    if (g.player !== player.id || g.phase !== "live" || g.ball.state !== "held" || g.ball.carrier !== player.id) return;
    if (g.ball.free) {
      say(player, g.g.has === "home" ? "§7You are past the blue line: no pass from here. Run!" : "§7It is yours now: run it back!", "nopass", 60);
      return;
    }
    const mates = bodiesOf(player).filter((m) => !m.human && m.side === "home" && (m.slot === "wl" || m.slot === "wr"));
    const th = throwOf(from, look, mates);
    fromHand(player);
    passIt(player.id, "home", from, th);
    return;
  }
  if (play?.state !== "held" || play.holder !== player.id) {
    fromHand(player);
    return;
  }
  fromHand(player);
  const d = sportsDimension();
  const th = throwOf(from, look, []);
  const ball = d ? throwBall(d, "football", W(from), th.v, court, {}) : undefined;
  if (!ball) {
    play = undefined;
    return;
  }
  try {
    ball.e.setRotation({ x: 0, y: yawTo({ x: 0, z: 0 }, th.v) });
  } catch {
    // gone
  }
  play = { ball, state: "air", holder: undefined, by: player.id, thrownAt: system.currentTick };
  sound("random.bow", W(from), 0.6, 0.8);
}

/** The whistle: the play is over. `r` is how it ended (footballRules.afterPlay), `text` what the player is told of it. */
function whistle(r, text) {
  const g = game;
  const now = system.currentTick;
  const player = playerOf(g.player);
  const before = g.g;
  const o = afterPlay(before, r);
  g.g = o.g;
  g.phase = "dead";
  g.next = o.over;
  g.pending = undefined;
  g.call = callRoutes();
  g.st.plays += 1;
  const scoredBy = o.what === "td" ? before.has : o.what === "pickTd" ? other(before.has) : undefined;
  g.until = now + (scoredBy ? 90 : GRID.dead);
  g.cheer = scoredBy;
  if (scoredBy) g.st.tds[scoredBy] += 1;
  if (o.what === "first") g.st.firsts[before.has] += 1;
  fromHand(player);
  sound("note.flute", W({ x: MID.x, y: 3, z: MID.z }), 1, 2);
  draw();
  if (!player) return;
  const parts = [];
  if (text) parts.push(text);
  const squad = cap(g.tier.squad);
  if (o.what === "td" || o.what === "pickTd") {
    parts.push(scoredBy === "home" ? `§aTouchdown! §f${o.g.home} to ${o.g.away}.` : `§cTouchdown to ${g.tier.squad}. §f${o.g.home} to ${o.g.away}.`);
    sound(scoredBy === "home" ? "random.levelup" : "note.bass", player.location, 0.7, scoredBy === "home" ? 1.4 : 0.6);
  } else if (o.what === "first") parts.push(before.has === "home" ? "§aFirst down!" : `§7${squad} reach midfield: first down.`);
  else if (o.what === "downs") parts.push(before.has === "home" ? "§7Four downs and short of the line: the ball goes over." : `§a${squad} are stopped on fourth down!`);
  else if (o.what === "offside") parts.push("§cOffside: you crossed the blue line before the count was done. §fThe ball moves up 5 yards and the down is played again.");
  if (o.over) {
    if (parts.length) message(player, parts.join(" "));
    return;
  }
  if (o.extra) parts.push(`§6Level at ${o.g.home} all after three drives each: one more each.`);
  const mine = o.g.has === "home";
  if (o.drive) parts.push(mine ? "§fYour ball." : `§f${squad}' ball: you are the safety now, the last one back.`);
  parts.push(`§f${cap(situation(o.g))}.${mine ? ` §7Left: ${g.call.wl}. Right: ${g.call.wr}.` : ""}`);
  message(player, parts.join(" "));
}

// The ball goes from the centre to the quarterback: the play is on.
function snap(player) {
  const g = game;
  const now = system.currentTick;
  const off = g.g.has;
  g.phase = "live";
  g.snapAt = now;
  g.begun = true;
  g.setAt = undefined;
  for (const m of g.men) setHas(m, false);
  if (off === "home") {
    g.ball = { state: "held", carrier: player.id, free: false };
    toHand(player);
  } else {
    const qb = g.men.find((m) => SLOTS[off][m.id] === "qb");
    g.ball = { state: "held", carrier: qb.id, free: false };
    setHas(qb, true);
  }
  sound("note.snare", W(spot(off, g.g.at, 0)), 1, 1.1);
}

// Waiting for the snap: their places first, then the player set where they should be.
function tickSet(player, bodies) {
  const g = game;
  const now = system.currentTick;
  const off = g.g.has;
  const at = g.g.at;
  const me = bodies.find((m) => m.human);
  const plan = footballPlan({ now, phase: g.phase, has: off, at, bodies, routes: g.routes, mem: g.mem, ball: g.ball });
  g.mem = plan.mem;
  obey(plan.orders, bodies);
  if (g.phase === "huddle") {
    const places = lineup(off, at);
    const there = bodies.every((m) => m.human || flatDist(m, places[m.slot]) < 0.6);
    if (!there && now - g.since < GRID.huddle) return;
    g.phase = "set";
    g.since = now;
  }
  const waited = now - g.since;
  let ready;
  if (off === "home") {
    ready = atSnap(off, at, me);
    if (!ready && waited > 60) say(player, "§7Stand behind your centre to take the snap: on your own side of the blue line, a step or two back from it.", "snap", 200);
    if (!ready && waited > GRID.delay) {
      g.st.delay += 1;
      whistle({ kind: "delay" }, "§cToo long getting set: the down is lost.");
      return;
    }
  } else {
    ready = onside(off, at, me) || waited > GRID.wait;
    if (!ready && waited > 40) say(player, "§7Get back to your own side of the blue line: they snap the ball when you are, or soon anyway.", "onside", 200);
  }
  if (!ready) {
    g.setAt = undefined;
    return;
  }
  if (g.setAt === undefined) g.setAt = now + GRID.set[0] + Math.floor(Math.random() * (GRID.set[1] - GRID.set[0]));
  if (now >= g.setAt) snap(player);
}

const WHO = { c: "centre", wl: "left receiver", wr: "right receiver", qb: "quarterback", rush: "rusher", cl: "left corner", cr: "right corner", s: "safety" };
const nameOf = (m) => (m.human ? "you" : `${m.side === "home" ? "your" : "their"} ${WHO[m.slot]}`);

// A pass in the air: who it comes to, if anybody.
function tickPass(player, bodies) {
  const g = game;
  const now = system.currentTick;
  const off = g.g.has;
  if (!g.fly?.e?.isValid) {
    whistle({ kind: "incomplete" }, "§7Incomplete.");
    return;
  }
  const a = g.prev;
  const b = P(g.fly.c);
  g.prev = b;
  const got = catchOf(a, b, g.note, bodies, now);
  if (!got) {
    if (g.landed || b.y <= 0.25 || fieldOut(b) > 1.5) whistle({ kind: "incomplete" }, "§7Incomplete.");
    return;
  }
  const m = bodies.find((x) => x.id === got.id);
  const at = W(b);
  if (got.kind === "catch" || got.kind === "pick") {
    dropBall(g.fly);
    g.fly = undefined;
    g.ball = { state: "held", carrier: m.id, free: true };
    if (m.human) toHand(m.player);
    else setHas(m.man, true);
    sound("random.pop", at, 0.9, got.kind === "catch" ? 1.2 : 0.7);
    if (got.kind === "catch") g.st.caught[off] += 1;
    else {
      g.st.picks[other(off)] += 1;
      if (player) message(player, m.human ? "§aYou picked it off! §fRun it back the other way." : off === "home" ? `§cIntercepted by ${nameOf(m)}! §fBring them down.` : `§aIntercepted by ${nameOf(m)}!`);
    }
    return;
  }
  // it came off somebody's hands: the ball drops where it is
  if (got.kind === "drop") g.st.drops += 1;
  else g.st.knocks += 1;
  send(g.fly, { x: (b.x - a.x) * 0.25, y: 0.05, z: (b.z - a.z) * 0.25 });
  sound("note.hat", at, 0.8, 0.7);
  whistle({ kind: "incomplete" }, got.kind === "drop" ? `§7Dropped by ${nameOf(m)}.` : `§7Knocked down by ${nameOf(m)}.`);
}

// Somebody has the ball: are they in, out, or brought down?
function tickCarrier(player, bodies, t) {
  const g = game;
  const off = g.g.has;
  const at = g.g.at;
  const ball = g.ball;
  const carrier = bodies.find((m) => m.id === ball.carrier);
  if (!carrier) {
    whistle({ kind: "incomplete" }, undefined);
    return;
  }
  if (carrier.human && system.currentTick % 10 === 0) slow(carrier.player);
  if (!ball.free && fw(off, carrier).f > at + 0.4) {
    ball.free = true;
    g.st.runs[off] += 1;
    if (carrier.human) say(carrier.player, "§7You are past the blue line: no pass now. Run!", "past", 100);
  }
  const mine = carrier.side === off;
  const f = deadAt(off, carrier);
  const down = () => (mine ? { kind: "gain", f } : { kind: "turnover" });
  const gain = () => {
    const to = Math.min(Math.max(f, 0.5), LEN - 0.5);
    const n = yards(to - at);
    const lost = yards(at - to);
    return n > 0 ? `a gain of ${n}` : lost > 0 ? `a loss of ${lost}` : "no gain";
  };
  if (ball.free && scored(carrier.side, carrier)) {
    whistle({ kind: mine ? "td" : "pickTd" }, undefined);
    return;
  }
  if (steppedOut(carrier)) {
    whistle(down(), mine ? `§7${cap(nameOf(carrier))} ${carrier.human ? "are" : "is"} out of bounds: ${gain()}.` : `§7${cap(nameOf(carrier))} ${carrier.human ? "step" : "steps"} out.`);
    return;
  }
  const foes = bodies.filter((m) => m.side !== carrier.side);
  const by = tackledBy(carrier, foes, g.mem, Math.random, !ball.free);
  const touch = by === undefined ? foes.find((m) => m.human && flatDist(m, carrier) <= GRID.touch && (ball.free || t >= GRID.count)) : undefined;
  if (by === undefined && !touch) return;
  const tackler = touch ?? bodies.find((m) => m.id === by);
  const sack = mine && !ball.free;
  if (sack) g.st.sacks[other(off)] += 1;
  if (!carrier.human) g.downed = carrier.id;
  sound("dig.grass", W({ x: carrier.x, y: 0.5, z: carrier.z }), 1, 0.7);
  const what = sack ? `§7${cap(nameOf(carrier))} ${carrier.human ? "are" : "is"} sacked by ${nameOf(tackler)}: ${gain()}.` : mine ? `§7${cap(nameOf(carrier))} ${carrier.human ? "are" : "is"} brought down by ${nameOf(tackler)}: ${gain()}.` : `§7${cap(nameOf(carrier))} ${carrier.human ? "are" : "is"} brought down by ${nameOf(tackler)}.`;
  whistle(down(), what);
}

function tickLive(player, bodies) {
  const g = game;
  const now = system.currentTick;
  const off = g.g.has;
  const at = g.g.at;
  const t = now - g.snapAt;
  const me = bodies.find((m) => m.human);
  const ball = g.ball;
  // --- across the line too soon
  if (off === "away" && t < GRID.count && ball.state === "held" && !ball.free && fw(off, me).f < at - 0.3) {
    g.st.offside += 1;
    whistle({ kind: "offside" }, undefined);
    return;
  }
  // --- the count: two clicks, and a tone when the rush may come
  if (ball.state === "held" && !ball.free) {
    const mid = W({ ...spot(off, at, 0), y: 1 });
    if (t === Math.round(GRID.count / 3) || t === Math.round((GRID.count * 2) / 3)) sound("random.click", mid, 1, 1);
    else if (t === GRID.count) sound("note.pling", mid, 0.8, 1.6);
  }
  if (t > 900) {
    whistle({ kind: "incomplete" }, "§7The play is whistled dead.");
    return;
  }
  // --- what the athletes want
  const plan = footballPlan({ now, phase: "live", has: off, at, snapAt: g.snapAt, ball, bodies, routes: g.routes, mem: g.mem, ballAt: ball.state === "air" && g.fly ? P(g.fly.c) : undefined });
  g.mem = plan.mem;
  obey(plan.orders, bodies);
  // --- their quarterback's throw: the arm goes back, then the ball goes
  if (ball.state === "held" && !ball.free) {
    const qb = bodies.find((m) => m.id === ball.carrier && !m.human);
    if (qb) {
      const o = plan.orders[qb.id] ?? {};
      if (g.pending) {
        if (now >= g.pending.at) {
          const th = g.pending.th;
          g.pending = undefined;
          const from = { x: qb.x, y: GRID.hand, z: qb.z };
          setHas(qb.man, false);
          passIt(qb.id, qb.side, from, { ...th, v: lobIn(from, { x: th.T.x, y: GRID.chest, z: th.T.z }, th.n, FOOTBALL) });
          return;
        }
      } else if (o.throw) g.pending = { id: qb.id, th: o.throw, at: now + WIND };
      else if (o.away) {
        // nobody open and the rush on them: out of bounds with it
        const from = { x: qb.x, y: GRID.hand, z: qb.z };
        const side = qb.z >= MIDZ ? 1 : -1;
        const d = sportsDimension();
        setHas(qb.man, false);
        g.st.away += 1;
        g.st.passes[qb.side] += 1;
        g.fly = d ? throwBall(d, "football", W(from), { x: (off === "home" ? 1 : -1) * 0.25, y: 0.3, z: side * 0.75 }, court, {}) : undefined;
        whistle({ kind: "incomplete" }, `§7${cap(nameOf(qb))} throws it away.`);
        return;
      }
    }
  }
  if (ball.state === "air") tickPass(player, bodies);
  else if (ball.state === "held") tickCarrier(player, bodies, t);
}

// Between the whistle and the next down, and when the game is over: everybody stands, the scorers cheer.
function tickIdle(player) {
  const g = game;
  const bodies = bodiesOf(player);
  const plan = footballPlan({ now: system.currentTick, phase: g.phase, has: g.g.has, at: g.g.at, bodies, routes: g.routes, mem: g.mem, ball: g.ball });
  g.mem = plan.mem;
  obey(plan.orders, bodies);
}

function tickGame() {
  const g = game;
  const now = system.currentTick;
  if (g.phase === "over") {
    if (g.men.every((m) => m.e?.isValid)) {
      g.cheer = g.won === "draw" ? undefined : g.won;
      tickIdle(playerOf(g.player));
    }
    if (--g.over <= 0) stop();
    return;
  }
  const player = playerOf(g.player);
  if (!player || g.men.some((m) => !m.e?.isValid)) {
    stop(player ? "§7The game is called off." : undefined);
    return;
  }
  // walked off (or never came on): the game is called. Before the first snap they have 45 seconds to get onto the
  // field from the table; once it has begun, ten seconds off it ends it.
  const out = fieldOut(P(player.location));
  if (out <= (g.begun ? 4 : 0)) g.away = 0;
  else {
    if (!g.begun && g.phase === "set") g.since = now;
    if (++g.away > (g.begun ? 200 : 900)) {
      stop("§7You are not on the field: the game is called off.");
      return;
    }
  }
  if (now % 40 === 0) {
    try {
      player.addEffect("saturation", 60, { showParticles: false });
    } catch {
      // none
    }
  }
  if (g.phase === "dead") {
    tickIdle(player);
    if (now < g.until) return;
    if (g.next) finish(g.next);
    else huddle();
    return;
  }
  const bodies = bodiesOf(player);
  if (g.phase === "live") tickLive(player, bodies);
  else tickSet(player, bodies);
}

// ---------------------------------------------------------------------------------------------------------------
// The scorer's table.

/** The lectern by the way in is the scorer's table (main.js asks before anything else uses the block). */
export function footballUseBefore(e) {
  const b = e.block;
  if (b?.typeId !== "minecraft:lectern" || b.dimension.id !== SPORTS) return false;
  const t = W(BOWL.table);
  if (b.x !== t.x || b.y !== t.y || b.z !== t.z) return false;
  if (!e.isFirstEvent) return true;
  const player = e.player;
  system.run(() => scorerMenu(player).catch((error) => reportError("bowl table", error)));
  return true;
}

const HOW = [
  "Four against four. Each side has the ball three times; a touchdown is 7, and there are no kicks. Level after that: one more drive each, and still level is a draw.",
  "A drive starts on your own 20. You have four downs to reach the yellow line at midfield, and then four more to reach the far goal line. The ball lies on the blue line.",
  "With the ball your side is in black, and you are the quarterback. Stand behind your centre, who crouches over the ball: it is snapped to you a moment after you are set.",
  "Your two receivers run the routes you were told at the whistle: a go runs straight, a slant and a post cut in, an out and a corner cut to the sideline, a curl and a hitch stop and turn, a cross runs over the middle.",
  "Look at a receiver, or at where they are going, and use the ball: it is thrown to where they will be. Throw when they have a step on whoever covers them, best just after they cut. A pass thrown at nobody goes where you look.",
  "After the snap you hear two clicks and then a tone. Until the tone nobody rushes you. After it their rusher comes; your centre holds them up for a while, not for ever.",
  "You are brought down only by a dive, and a dive shows first: the tackler crouches, then dives straight down the line they chose. Step out of that line. Past the blue line you may run, but not pass.",
  "Without the ball you are the safety, the last one back. Stay on your side of the blue line until the tone. Run into whoever has the ball to bring them down. A pass that comes to you while you look at it is yours: run it back.",
].join("\n\n");

async function scorerMenu(player) {
  const rec = record();
  const open = SIDES.filter((t, i) => i === 0 || rec.won.includes(SIDES[i - 1].id));
  const body = [];
  if (game) body.push(game.player === player.id ? `§7Your game against ${game.tier.squad} is under way.` : "§7A game is under way.");
  else body.push("§7Four against four on the gridiron. Three drives each, and a touchdown is 7.");
  for (const t of SIDES) {
    const won = rec.won.includes(t.id);
    body.push(open.includes(t) ? `§f${cap(t.squad)}§7: ${won ? `beaten (${t.medal} trophy)` : "not beaten yet"}` : `§8${cap(t.squad)}: beat ${SIDES[SIDES.indexOf(t) - 1].squad} first`);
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
        if (!inBowl(P(player.location))) return;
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
  const won = record().won;
  const best = SIDES.filter((t) => won.includes(t.id)).pop();
  if (!best) {
    trophyDue = false;
    return;
  }
  try {
    const d = sportsDimension();
    const s = hubSigns().find((x) => x.game === "football");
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
    reportError("football trophy", error);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The bowl's clocks.

/** Twice a second: who is in the bowl, and whether its ball and its game still make sense. */
export function tickBowl() {
  const d = sportsDimension();
  let here = [];
  try {
    if (d) here = d.getPlayers().filter((p) => inBowl(P(p.location)));
  } catch {
    here = [];
  }
  near = here;
  if (trophyDue && d && d.getPlayers().length) setTrophy();
  // a ball taken out of the bowl is nothing
  if (hands.size) {
    for (const id of [...hands]) {
      if (here.some((p) => p.id === id)) continue;
      fromHand(world.getAllPlayers().find((x) => x.id === id));
      hands.delete(id);
    }
  }
  if (!here.length) {
    if (active) {
      active = false;
      if (game) stop("§7You left the Lantern Bowl: the game is called off.");
      removeLoose();
      sweep();
    } else if (game) stop(); // started with nobody here: it never begins
    return;
  }
  if (!active) {
    active = true;
    sweep();
    draw();
  }
  if (!game && !play) layBall();
  if (!game) for (const p of here) say(p, "§7The Lantern Bowl: football. Use the lectern by the way in to start a game, or pick up the ball at midfield and throw it about.", "bowl", 6000);
}

/** Every tick while someone is in the bowl: the ball and the game. */
export function tickFootball() {
  if (!active) return;
  if (game) tickGame();
  else if (play) tickLoose();
}

/** For the bench: what the bowl thinks. */
export function footballDebug() {
  const g = game;
  let fly;
  try {
    fly = g?.fly?.e?.isValid ? P(g.fly.c) : undefined;
  } catch {
    fly = undefined;
  }
  return {
    active,
    near: near.length,
    hands: [...hands],
    lines,
    play: play ? { state: play.state, holder: play.holder, c: play.ball?.e?.isValid ? P(play.ball.c) : undefined } : undefined,
    game: g
      ? {
          tier: g.tier.id,
          g: g.g,
          phase: g.phase,
          since: g.since,
          snapAt: g.snapAt,
          setAt: g.setAt,
          until: g.until,
          next: g.next,
          call: g.call,
          ball: g.ball,
          fly,
          pending: g.pending ? { id: g.pending.id, at: g.pending.at } : undefined,
          begun: g.begun,
          away: g.away,
          st: g.st,
          men: g.men.map((m) => ({ id: m.id, side: m.side, slot: SLOTS[g.g.has][m.id], at: m.e?.isValid ? P(m.e.location) : undefined, pose: m.pose, has: m.has, state: m.state, yaw: m.yaw, v: m.v })),
          lunges: g.mem?.l,
          shed: g.mem?.shed,
          player: g.player,
        }
      : undefined,
    won: record().won,
    board,
  };
}

/** For the bench: start a game without the form, and hand over internals. */
export const benchFootball = { start: (player, id) => start(player, sideById(id)), stop: () => stop(), game: () => game, play: () => play, end: (r) => (game?.phase === "live" ? whistle(r, undefined) : undefined) };
