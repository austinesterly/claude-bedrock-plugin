// Hockey in the game (0.1.414; the plan and the rules are sports/hockeyRules.js). Frostfall lies at the end of the
// clubhouse's light blue tunnel: a frozen lake in an ice cave, banked with snow, a frozen waterfall behind the far
// goal. The lectern on the ledge starts a game: the player, two partners and a goalie against three and a goalie.
// Nobody holds the puck: it is on the stick of whoever reaches it, and a jump shoots it where the player looks.
// The puck's whole way is worked out by the rules (the boards and the nets are lines there, not blocks); this only
// carries the puck's body to where the rules say it is.
import { world, system, BlockPermutation, ListBlockVolume } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { BALANCE } from "../data/balance.js";
import { db } from "../persistence/db.js";
import { log, reportError } from "../core/log.js";
import { message } from "../platform/mc.js";
import { addSite, sportsDimension } from "./hub.js";
import { SPORTS, hubSigns } from "./hubRules.js";
import { sound, sayOnce, handBall, takeBall, ballSlot } from "./kit.js";
import { restBall, dropBall, carryBall } from "./ball.js";
import { steer, yawTo, turnTo } from "./athleteRules.js";
import { FROST, FROST_V, HOC, PUCK, SIDES, MATES, HPOSE, MID, frostArea, frostBatches, frostClears, frostRows, frostBoardChanges, inFrost, rinkOut, atRing, startOf, other, goalBy, puckStep, carryPuck, flatOf, shotOf, takerOf, deflectOf, looseOf, reboundOf, hockeyPlan, openSides, bestSide, sideById } from "./hockeyRules.js";

const COL = "sports";
const KEY = "hockey";
const ATHLETE = "zoocraft:athlete";
export const STICK = "zoocraft:hockey_stick";
// the kits (the athlete's zoocraft:team): the home side in navy and the visitors in red; 14 and 15 are their goalies,
// the same colours under pads and a mask
const KIT = { home: { field: 12, keeper: 14 }, away: { field: 13, keeper: 15 } };
const O = () => BALANCE.sports.origin;
const W = (p) => ({ x: O().x + p.x, y: O().y + (p.y ?? 0), z: O().z + p.z }); // a point of the plan, in the world
const P = (l) => ({ x: l.x - O().x, y: l.y - O().y, z: l.z - O().z }); // a point of the world, in the plan
const record = () => db.get(COL, KEY) ?? { id: KEY, won: [] };
const cap = (s) => `${s.charAt(0).toUpperCase()}${s.slice(1)}`;
// of a body's sideways speed kept from one tick to the next: MEASURED on packed ice (the rink's lines are blue ice,
// 0.9: near enough), and in the air
const KEPT = { ice: 0.8918, air: 0.91 };
const ZERO = { x: 0, y: 0, z: 0 };
const DROP = 1.4; // a puck waiting for a face-off hangs this far over the dot, and falls at the whistle
const facing = (yaw) => ({ x: -Math.sin((yaw * Math.PI) / 180), z: Math.cos((yaw * Math.PI) / 180) });
const flatDist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const onIce = (at, slack = 0) => rinkOut(at, -slack) <= 0;

let active = false; // someone is in the cave
let near = []; // the players in it (refreshed twice a second)
let game; // the game under way, or undefined
let play; // the puck and what is happening to it, while someone is in the cave
let board; // the picture the boards show
let trophyDue = true; // the plinth in the clubhouse may not show the best trophy yet
const sticks = new Map(); // player id -> how many looks in a row they have been off the ice with a stick
const told = new Map();
const say = (player, text, key, every) => sayOnce(told, player, text, key, every);

const court = { rims: [], on: () => undefined };

// ---------------------------------------------------------------------------------------------------------------
// The cave, built with the clubhouse.

function afterBuilt(d, at) {
  try {
    const block = d.getBlock(at(FROST.sign));
    block?.setPermutation(BlockPermutation.resolve("minecraft:standing_sign", { ground_sign_direction: FROST.sign.turn }));
    const sign = block?.getComponent("minecraft:sign");
    sign?.setText("Scorer's table\nUse the lectern\nto start a game");
    sign?.setWaxed(true);
  } catch (error) {
    reportError("frost sign", error);
  }
  board = undefined;
  trophyDue = true;
}

/** The cave joins the clubhouse's plans (main.js, once at start). */
export function wireHockey() {
  addSite({ key: "frost", v: FROST_V, area: frostArea, batches: frostBatches, clears: frostClears, after: afterBuilt });
  // a stick carried out of the world (it was closed with one in hand) is nothing when they come back
  world.afterEvents.playerSpawn.subscribe((e) => {
    try {
      if (e.initialSpawn && !sticks.has(e.player.id)) takeBall(e.player, STICK);
    } catch (error) {
      reportError("hockey spawn", error);
    }
  });
}

function playerOf(id) {
  return near.find((p) => p.id === id && p.isValid && p.dimension.id === SPORTS);
}

function draw() {
  const d = sportsDimension();
  if (!d) return;
  const rows = game ? frostRows(game.you, game.them, game.phase === "over" ? undefined : game.left) : frostRows(0, 0).map((r) => r.replace(/[hac]/g, "."));
  try {
    for (const c of frostBoardChanges(board, rows)) d.fillBlocks(new ListBlockVolume(c.cells.map(W)), c.id);
    board = rows;
  } catch (error) {
    reportError("frost board", error);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The sticks: a player on the ice has one in hand, and nowhere else.

function sticksFor(here) {
  const seen = new Set();
  for (const p of here) {
    seen.add(p.id);
    const on = onIce(P(p.location), 0.6);
    if (on) {
      if (ballSlot(p, STICK) < 0) handBall(p, STICK);
      sticks.set(p.id, 0);
    } else if (sticks.has(p.id)) {
      const n = sticks.get(p.id) + 1;
      if (n >= 3 && game?.player !== p.id) {
        takeBall(p, STICK);
        sticks.delete(p.id);
      } else sticks.set(p.id, n);
    }
  }
  if (sticks.size === seen.size) return;
  // gone from the cave with one
  for (const id of [...sticks.keys()]) {
    if (seen.has(id)) continue;
    const p = world.getAllPlayers().find((x) => x.id === id);
    if (p) takeBall(p, STICK);
    sticks.delete(id);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The puck: one, hanging over the dot for a face-off, on somebody's stick, or on its own way.

/** The puck laid at the middle: hanging over the dot for a face-off, or (nobody playing a game) on the ice. */
function layPuck(faceoff) {
  const d = sportsDimension();
  if (!d) return;
  if (play?.ball) dropBall(play.ball);
  const now = system.currentTick;
  const c = { x: MID.x, y: PUCK.radius + (faceoff ? DROP : 0), z: MID.z };
  const ball = restBall(d, "puck", W(c), court, {});
  play = { ball, c, v: ZERO, phase: faceoff ? "faceoff" : "live", since: now, set: undefined, dropAt: undefined, taker: undefined, dead: 0, owner: undefined, gotAt: now, kicker: undefined, kickAt: -99, lost: undefined, lostAt: -99, to: undefined, lastSide: "home", face: undefined, miss: 0, off: 0 };
}

function removePuck() {
  if (play?.owner !== undefined) unslow(playerOf(play.owner));
  if (play?.ball) dropBall(play.ball);
  play = undefined;
}

// The puck's body brought to where the rules say the puck is.
function place(yaw) {
  const p = play;
  let ok = false;
  try {
    ok = carryBall(p.ball, W(p.c), yaw);
  } catch {
    ok = false;
  }
  if (ok) {
    p.miss = 0;
    return;
  }
  // held up, or left behind: after a moment it is put there anew
  if (++p.miss < 3) return;
  p.miss = 0;
  p.off += 1;
  const d = sportsDimension();
  if (!d) return;
  dropBall(p.ball);
  p.ball = restBall(d, "puck", W(p.c), court, {});
}

function slow(player) {
  try {
    player?.addEffect("slowness", 25, { amplifier: HOC.slow, showParticles: false });
  } catch {
    // gone
  }
}

function unslow(player) {
  try {
    player?.removeEffect("slowness");
  } catch {
    // gone
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The athletes: the player's two partners and goalie, and the four across the ice.

function spawnAthlete(id, side, role, n, tier) {
  const d = sportsDimension();
  const at = startOf(side, role === "keeper" ? "keeper" : n);
  const e = d.spawnEntity(ATHLETE, W({ x: at.x, y: 0, z: at.z }));
  const yaw = yawTo(at, MID);
  e.setRotation({ x: 0, y: yaw });
  try {
    e.setProperty("zoocraft:team", KIT[side][role]);
    e.setProperty("zoocraft:pose", HPOSE.glide);
  } catch (error) {
    reportError("hockey kit", error);
  }
  return { e, id, side, role, n, tier, v: { x: 0, z: 0 }, yaw, pose: HPOSE.glide, state: undefined };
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

function removeAthletes() {
  for (const m of game?.men ?? []) {
    try {
      if (m.e?.isValid) m.e.remove();
    } catch {
      // gone
    }
  }
}

/** An athlete's move this tick: towards `o.go` (a point of the plan), turned as it should be. On ice a body keeps most of its speed, so less is added. */
function move(m, at, o) {
  const k = m.role === "keeper" ? m.tier.keeper : m.tier;
  m.v = steer(m.v, at, o.go, o.speed ?? k.speed, o.accel ?? k.accel);
  const gv = m.e.getVelocity();
  const kept = m.e.isOnGround ? KEPT.ice : KEPT.air;
  m.e.applyImpulse({ x: m.v.x - gv.x * kept, y: 0, z: m.v.z - gv.z * kept });
  const moving = Math.hypot(m.v.x, m.v.z) > 0.03;
  const want = o.look && o.face ? yawTo(at, o.face) : moving ? yawTo({ x: 0, z: 0 }, m.v) : o.face ? yawTo(at, o.face) : m.yaw;
  m.yaw = turnTo(m.yaw, want, 30);
  m.e.setRotation({ x: 0, y: m.yaw });
  return moving;
}

// Athletes and pucks left by a game that ended without its script (the world was closed mid-game).
function sweep() {
  try {
    const d = sportsDimension();
    const at = W({ x: MID.x, y: 0, z: MID.z });
    const mine = new Set((game?.men ?? []).map((m) => m.e?.id));
    // only the cave's own: other halls stand near
    for (const e of d.getEntities({ type: ATHLETE, location: at, maxDistance: 40 })) if (!mine.has(e.id) && inFrost(P(e.location))) e.remove();
    for (const e of d.getEntities({ type: "zoocraft:ball", location: at, maxDistance: 40 })) if (e.id !== play?.ball?.id && inFrost(P(e.location))) e.remove();
  } catch {
    // unloaded
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The game.

const count = () => ({ home: 0, away: 0 });

function start(player, tier) {
  if (game) return;
  const d = sportsDimension();
  if (!d) return;
  game = { tier, player: player.id, you: 0, them: 0, phase: "play", men: [], mem: {}, left: HOC.time, extra: false, begun: false, away: 0, over: 0, won: undefined, st: { shots: count(), saves: count(), checks: count(), passes: count(), draws: count(), steals: 0, lost: 0, rebounds: 0, covers: 0, posts: 0 } };
  sweep();
  try {
    game.men = [
      spawnAthlete("m0", "home", "field", 1, MATES),
      spawnAthlete("m1", "home", "field", 2, MATES),
      spawnAthlete("hk", "home", "keeper", 0, MATES),
      spawnAthlete("a0", "away", "field", 0, tier),
      spawnAthlete("a1", "away", "field", 1, tier),
      spawnAthlete("a2", "away", "field", 2, tier),
      spawnAthlete("ak", "away", "keeper", 0, tier),
    ];
  } catch (error) {
    reportError("hockey sides", error);
    removeAthletes();
    game = undefined;
    return;
  }
  layPuck(true);
  draw();
  message(player, `§6Hockey against ${tier.squad}: first to ${HOC.need} goals, or the most after four minutes. §fYou attack the far goal, under the frozen waterfall. Go out by the gap in the snow and stand in the ring at the middle, on your own side of the dot: the puck drops when you are set. A puck you reach is on your stick and slides ahead the way you look. Jump to shoot it where you look.`);
  log(`hockey: ${tier.id} started`);
}

function finish(who) {
  const g = game;
  if (!g || g.phase === "over") return;
  const player = playerOf(g.player);
  g.phase = "over";
  g.over = 100;
  g.won = who;
  unslow(player);
  removePuck();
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
      message(player, `§6You win, ${g.you} to ${g.them}!${first ? ` §fA ${tier.medal} trophy stands on the Hockey plinth in the clubhouse.${next ? ` ${cap(next.squad)} will play you now.` : " There is nobody left to beat."}` : ""}`);
      sound("random.levelup", player.location, 0.8, 1);
    }
  } else if (player) message(player, who === "away" ? `§7${cap(tier.squad)} win, ${g.them} to ${g.you}. The scorer's table will start another.` : `§7A draw, ${g.you} all. The scorer's table will start another.`);
  log(`hockey: ${tier.id} ended ${who} ${g.you}-${g.them} ${JSON.stringify(g.st)}`);
}

function stop(why) {
  if (!game) return;
  const player = playerOf(game.player) ?? world.getAllPlayers().find((p) => p.id === game.player);
  if (player && why) message(player, why);
  unslow(player);
  removeAthletes();
  game = undefined;
  removePuck();
  if (active) layPuck(false);
  draw();
}

/** Whoever has won, if anybody has: the goals needed, or any lead in extra time. */
function wonBy(g) {
  if (g.you >= HOC.need || (g.extra && g.you > g.them)) return "home";
  if (g.them >= HOC.need || (g.extra && g.them > g.you)) return "away";
  return undefined;
}

// The clock has run out.
function timeUp() {
  const g = game;
  if (g.you !== g.them) finish(g.you > g.them ? "home" : "away");
  else if (g.extra) finish("draw");
  else {
    g.extra = true;
    g.left = HOC.extra;
    draw();
    const player = playerOf(g.player);
    if (player) message(player, `§6Level at ${g.you} all when the time ran out. §fTwo more minutes, and the next goal wins.`);
    sound("note.pling", W({ x: MID.x, y: 3, z: MID.z }), 0.8, 1);
  }
}

/** The puck is in a net: `side` has scored. */
function goal(side) {
  const p = play;
  const g = game;
  const now = system.currentTick;
  if (p.owner !== undefined) unslow(playerOf(p.owner));
  // the net takes the pace off it: it stays in the goal
  p.v = { x: p.v.x * PUCK.keeps, y: Math.min(0, p.v.y), z: p.v.z * PUCK.keeps };
  const by = p.owner ?? p.kicker;
  p.owner = undefined;
  p.phase = "dead";
  p.dead = g ? HOC.dead : 50;
  const at = W(p.c);
  try {
    const d = sportsDimension();
    for (let i = 0; i < 8; i++) d.spawnParticle("minecraft:villager_happy", { x: at.x + Math.cos(i * 0.8) * 0.7, y: at.y + 0.3 + (i % 3) * 0.4, z: at.z + Math.sin(i * 0.8) * 0.7 });
  } catch {
    // unloaded
  }
  sound("random.orb", at, 0.9, 0.8);
  if (!g || g.phase !== "play") return;
  if (side === "home") g.you += 1;
  else g.them += 1;
  draw();
  const player = playerOf(g.player);
  if (player) {
    const mine = by === player.id && side === "home";
    sound(side === "home" ? "random.levelup" : "note.bass", player.location, 0.7, side === "home" ? 1.4 : 0.6);
    message(player, side === "home" ? `§aGoal! §f${mine ? "Yours. " : ""}${g.you} to ${g.them}.` : `§c${cap(g.tier.squad)} score. §f${g.you} to ${g.them}.`);
  }
  log(`hockey: goal ${side} ${g.you}-${g.them} by ${by === g.player ? "player" : by} at ${now}`);
}

/** The bodies the rules see: the players on the ice, and the athletes. */
function bodiesOf() {
  const out = [];
  const g = game;
  const players = g ? [playerOf(g.player)].filter(Boolean) : near.filter((p) => p.isValid && onIce(P(p.location), 0.8));
  for (const p of players) {
    const l = P(p.location);
    let v = ZERO;
    try {
      v = p.getVelocity();
    } catch {
      // gone
    }
    out.push({ id: p.id, side: g ? "home" : p.id, role: "field", n: 0, x: l.x, z: l.z, vx: v.x, vz: v.z, up: l.y, ground: p.isOnGround, human: true, player: p });
  }
  for (const m of g?.men ?? []) {
    const l = P(m.e.location);
    out.push({ id: m.id, side: m.side, role: m.role, n: m.n, x: l.x, z: l.z, vx: m.v.x, vz: m.v.z, up: l.y, ground: m.e.isOnGround, tier: m.tier, held: m.role === "keeper" && play?.owner === m.id, man: m, state: m.state });
  }
  return out;
}

// The game is over: the winners cheer a while, then everybody goes.
function tickOver() {
  const g = game;
  for (const m of g.men) {
    if (!m.e?.isValid) continue;
    move(m, P(m.e.location), { go: undefined });
    setPose(m, g.won === m.side ? HPOSE.cheer : HPOSE.glide);
  }
  if (--g.over <= 0) stop();
}

const SHOT_SOUND = { shot: ["random.bow", 0.5], pass: ["note.hat", 1.2], clear: ["random.bow", 0.7], out: ["note.hat", 0.9], soft: ["note.hat", 1.5] };

// A shot or a pass: the puck leaves the stick it was on.
function shoot(m, v, to, kind) {
  const p = play;
  p.owner = undefined;
  p.kicker = m.id;
  p.kickAt = system.currentTick;
  p.to = to;
  p.lastSide = m.side;
  p.v = { x: v.x, y: v.y ?? 0, z: v.z };
  if (m.human) unslow(m.player);
  const [id, pitch] = SHOT_SOUND[kind] ?? SHOT_SOUND.shot;
  sound(id, W(p.c), 0.8, pitch);
  const st = game?.st;
  if (st && (m.side === "home" || m.side === "away")) {
    if (kind === "shot") st.shots[m.side] += 1;
    if (kind === "pass") st.passes[m.side] += 1;
  }
}

// What a free puck met this tick has its sound.
function hitSound(r) {
  if (!r.hit) return;
  const at = W(r.c);
  if (r.hit === "post") sound("random.anvil_land", at, 0.25, 2);
  else if (r.hit === "board" && r.speed > 0.12) sound("note.snare", at, 0.5, 0.7);
  else if (r.hit === "net" && r.speed > 0.1) sound("note.hat", at, 0.5, 0.6);
  else if (r.hit === "ice") sound("note.hat", at, 0.5, 1.8);
}

// A face-off: the puck hangs over the dot until whoever takes it for the player's side is set in the ring.
function tickFaceoff(bodies, player) {
  const p = play;
  const g = game;
  const now = system.currentTick;
  const me = bodies.find((m) => m.human);
  const taker = p.taker !== undefined ? bodies.find((m) => m.id === p.taker) : undefined;
  const close = me && flatDist(me, MID) < HOC.ring[1];
  let set = false;
  if (me && atRing("home", me)) {
    set = true;
    p.taker = undefined; // the player's own after all
  } else if (taker) set = atRing("home", taker) && !close; // nobody waits on the dot for it
  else if (me && onIce(me) && !close && now - p.since > HOC.wait) p.taker = "m0"; // a partner takes it
  if (close && !set && player && now - p.since > 100) say(player, "§7Face-off: stand in the ring on your own side of the dot, a step back from it. The puck drops when you are set.", "ring", 200);
  if (!set) {
    p.set = undefined;
    return;
  }
  if (p.set === undefined) p.set = now + HOC.set[0] + Math.floor(Math.random() * (HOC.set[1] - HOC.set[0]));
  if (now < p.set) return;
  // the whistle: the puck falls, and is anybody's when it lands
  p.phase = "drop";
  p.v = ZERO;
  const at = W(p.c);
  sound("note.flute", at, 1, 2);
  if (g) g.begun = true;
}

function tickPlay() {
  const p = play;
  const g = game;
  const d = sportsDimension();
  if (!d || !p) return;
  const now = system.currentTick;
  const player = g ? playerOf(g.player) : undefined;
  if (g) {
    if (!player || g.men.some((m) => !m.e?.isValid)) {
      stop(player ? "§7The game is called off." : undefined);
      return;
    }
    // walked off (or never came on): the game is called. Before the first face-off nobody starts without the player:
    // the wait for them runs only while they stand on the ice, and they have 45 seconds to get there from the table.
    const at = P(player.location);
    if (g.begun ? onIce(at, 2.2) : onIce(at)) g.away = 0;
    else {
      if (!g.begun && p.phase === "faceoff") p.since = now;
      if (++g.away > (g.begun ? 200 : 900)) {
        stop("§7You are not on the ice: the game is called off.");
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
  }
  if (!p.ball?.e?.isValid) {
    // gone, or never made (its ground was not loaded): another is laid, not every tick
    if (now % 40 === 0) {
      if (p.owner !== undefined) unslow(playerOf(p.owner));
      const faceoff = !!g;
      play = undefined;
      layPuck(faceoff);
    }
    return;
  }
  // --- the clock runs only while the puck is in play
  if (g && p.phase === "live") {
    g.left -= 1;
    if (g.left <= 0) {
      timeUp();
      if (!game || game.phase !== "play") return;
    } else if (g.left % 20 === 0) draw();
  }
  const bodies = bodiesOf();
  const state = { c: p.c, v: p.v, owner: p.owner, gotAt: p.gotAt, kicker: p.kicker, kickAt: p.kickAt, lost: p.lost, lostAt: p.lostAt, to: p.to, lastSide: p.lastSide };
  // --- what the athletes want
  let orders = {};
  if (g) {
    const plan = hockeyPlan({ now, phase: p.phase === "drop" ? "faceoff" : p.phase, dropAt: p.dropAt, taker: p.taker, puck: state, bodies, mem: g.mem });
    g.mem = plan.mem;
    orders = plan.orders;
    for (const m of g.men) {
      const o = orders[m.id] ?? {};
      const at = bodies.find((x) => x.id === m.id);
      m.state = o.state;
      at.state = o.state;
      const moving = move(m, at, o);
      const pose = o.pose ?? HPOSE.glide;
      setPose(m, pose === HPOSE.glide && moving ? HPOSE.skate : pose);
    }
  }
  // --- waiting for a face-off, and the puck's fall at the whistle
  if (p.phase === "faceoff") {
    if (g) tickFaceoff(bodies, player);
    else p.phase = "drop";
    place();
    return;
  }
  if (p.phase === "drop") {
    const vy = p.v.y - PUCK.g;
    let y = p.c.y + vy;
    if (y <= PUCK.radius) {
      y = PUCK.radius;
      p.phase = "live";
      p.dropAt = now;
      p.v = ZERO;
      sound("note.hat", W(p.c), 0.7, 1.8);
    } else p.v = { x: 0, y: vy, z: 0 };
    p.c = { x: p.c.x, y, z: p.c.z };
    place();
    return;
  }
  // --- between a goal and the face-off: the puck lies in the net, then hangs over the dot again
  if (p.phase === "dead") {
    const r = puckStep(p.c, p.v);
    p.c = r.c;
    p.v = { x: r.v.x * PUCK.netDrag, y: r.v.y, z: r.v.z * PUCK.netDrag }; // the net holds it
    place();
    if (--p.dead > 0) return;
    if (g) {
      const won = wonBy(g);
      if (won) {
        finish(won);
        return;
      }
    }
    layPuck(!!g);
    if (g && player) say(player, "§7Face-off: back to the ring.", "faceoff", 0);
    return;
  }
  // --- the puck on somebody's stick
  let ow = p.owner !== undefined ? bodies.find((m) => m.id === p.owner) : undefined;
  if (p.owner !== undefined && (!ow || flatDist(ow, p.c) > 2.4)) {
    // whoever had it has gone from it
    unslow(ow?.player ?? playerOf(p.owner));
    p.owner = undefined;
    p.v = ZERO;
    ow = undefined;
  }
  let scored;
  let yaw;
  if (ow) {
    const o = orders[ow.id];
    let r;
    if (ow.human) {
      let look;
      try {
        look = ow.player.getViewDirection();
      } catch {
        look = undefined;
      }
      if (look && !ow.ground && ow.up >= HOC.air && now - p.gotAt >= 2) {
        const mates = bodies.filter((m) => m.side === ow.side && m.role === "field" && m.id !== ow.id);
        const k = shotOf(look, p.c, mates);
        const speed = Math.hypot(k.v.x, k.v.y, k.v.z);
        shoot(ow, k.v, k.to, k.to !== undefined ? "pass" : speed < 0.6 ? "soft" : "shot");
      } else {
        p.face = flatOf(look ?? ZERO, p.face ?? { x: 1, z: 0 });
        r = carryPuck(ow, p.face, { x: ow.vx, z: ow.vz }, p.c);
        if (now % 10 === 0) slow(ow.player);
      }
    } else if (o?.kick) shoot(ow, o.kick.v, o.kick.to, o.kick.kind);
    else if (ow.held) p.v = ZERO; // under a goalie
    else r = carryPuck(ow, facing(ow.man.yaw), { x: ow.vx, z: ow.vz }, p.c);
    if (r) {
      scored = goalBy(p.c, r.c);
      p.c = r.c;
      p.v = r.v;
      if (Math.hypot(r.v.x, r.v.z) > 0.02) yaw = yawTo({ x: 0, z: 0 }, r.v);
    }
  }
  // --- on its own way
  if (p.owner === undefined) {
    const r = puckStep(p.c, p.v);
    p.c = r.c;
    p.v = r.v;
    scored = r.goal;
    hitSound(r);
    if (r.hit === "post" && g) g.st.posts += 1;
  }
  place(yaw);
  if (scored) {
    goal(scored);
    return;
  }
  // --- who has it now
  const t = takerOf({ now, puck: { c: p.c, v: p.v, owner: p.owner, gotAt: p.gotAt, kicker: p.kicker, kickAt: p.kickAt, lost: p.lost, lostAt: p.lostAt }, bodies });
  if (!t) return;
  const m = bodies.find((x) => x.id === t.id);
  const at = W(p.c);
  const st = g?.st;
  const fast = Math.hypot(p.v.x, p.v.z) > 0.3;
  if (t.how === "deflect") {
    p.v = deflectOf(p.v);
    p.kicker = m.id;
    p.kickAt = now;
    p.to = undefined;
    sound("note.hat", at, 0.6, 0.8);
    return;
  }
  if (t.how === "rebound") {
    if (st) {
      st.rebounds += 1;
      if (p.lastSide !== m.side) st.saves[m.side] += 1;
    }
    p.v = reboundOf(m.side, p.c, p.v, m.tier.keeper);
    p.kicker = m.id;
    p.kickAt = now;
    p.to = undefined;
    sound("note.bd", at, 0.8, 0.9);
    return;
  }
  const from = p.owner !== undefined ? bodies.find((x) => x.id === p.owner) : undefined;
  if (from?.human) unslow(from.player);
  if (t.how === "check") {
    if (st) {
      st.checks[m.side] += 1;
      if (from?.human) st.lost += 1;
    }
    const dir = g?.mem?.l?.[m.id]?.dir ?? { x: p.c.x - m.x, z: p.c.z - m.z };
    const l = Math.hypot(dir.x, dir.z) || 1;
    p.v = looseOf({ x: dir.x / l, z: dir.z / l });
    p.lost = p.owner;
    p.lostAt = now;
    p.owner = undefined;
    p.kicker = m.id;
    p.kickAt = now;
    p.to = undefined;
    sound("dig.snow", at, 0.9, 0.8);
    if (from?.human) sound("note.bass", from.player.location, 0.5, 0.8);
    return;
  }
  if (st) {
    if (t.how === "steal") st.steals += 1;
    if (t.how === "cover") {
      st.covers += 1;
      if (p.lastSide !== m.side && fast) st.saves[m.side] += 1;
    }
    if (p.dropAt !== undefined && p.kickAt < p.dropAt && p.gotAt < p.dropAt && (m.side === "home" || m.side === "away")) st.draws[m.side] += 1;
  }
  p.owner = m.id;
  p.gotAt = now;
  p.to = undefined;
  p.lastSide = m.side;
  p.v = ZERO;
  if (m.human) slow(m.player);
  if (t.how === "cover") sound("random.pop", at, 0.9, 0.6);
  else if (t.how === "steal") sound("dig.snow", at, 0.8, 1.1);
  else sound("note.hat", at, 0.5, 1.4);
}

// ---------------------------------------------------------------------------------------------------------------
// The scorer's table.

/** The lectern on the ledge is the scorer's table (main.js asks before anything else uses the block). */
export function hockeyUseBefore(e) {
  const b = e.block;
  if (b?.typeId !== "minecraft:lectern" || b.dimension.id !== SPORTS) return false;
  const t = W(FROST.table);
  if (b.x !== t.x || b.y !== t.y || b.z !== t.z) return false;
  if (!e.isFirstEvent) return true;
  const player = e.player;
  system.run(() => scorerMenu(player).catch((error) => reportError("frost table", error)));
  return true;
}

const HOW = [
  "Four against four: you, two partners in navy and your goalie, against three in red and theirs. You attack the far goal, under the frozen waterfall. First to three goals wins, or whoever has more when the four minutes are up. Level then: two more minutes, and the next goal wins.",
  "It is ice: you are slow to start, slow to turn and slow to stop. Set your line early and let the glide carry you.",
  "Nobody holds the puck. Reach a free one and it is on your stick: it slides ahead of you the way you look. With the puck you skate a little slower.",
  "Jump to shoot. The puck goes where you look: level is a hard shot along the ice, a little up lifts it, well down is a soft push. Look at a partner and it goes onto their stick.",
  "The snow banks keep the puck in, and it runs round the corners. The nets stand out from the ends: you can skate behind them, and so can the puck.",
  "A face-off starts play: stand in the ring at the middle, on your own side of the dot and a step back from it. The puck hangs over the dot, falls at the whistle, and is anybody's when it lands.",
  "To take the puck from one of them, get your stick to it in front of them: from behind, their body is in the way. A pass you skate into is yours.",
  "They take the puck from you only by a check, and a check shows first: the checker crouches, then rushes straight down the line it chose. It knocks the puck loose and wins it for nobody. Turn out of that line, or pass before it comes.",
  "A goalie turns a hard shot aside, so follow your shot in for what comes back off the pads. A slow puck it covers, and sends out along the ice.",
].join("\n\n");

async function scorerMenu(player) {
  const rec = record();
  const open = openSides(rec.won);
  const body = [];
  if (game) body.push(game.player === player.id ? `§7Your game against ${game.tier.squad} is under way.` : "§7A game is under way.");
  else body.push("§7Four against four on the ice. First to three goals, or the most after four minutes.");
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
        if (!inFrost(P(player.location))) return;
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
  const best = bestSide(record().won);
  if (!best) {
    trophyDue = false;
    return;
  }
  try {
    const d = sportsDimension();
    const s = hubSigns().find((x) => x.game === "hockey");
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
    reportError("hockey trophy", error);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The cave's clocks.

/** Twice a second: who is in the cave, who has a stick, and whether its puck and its game still make sense. */
export function tickFrost() {
  const d = sportsDimension();
  let here = [];
  try {
    if (d) here = d.getPlayers().filter((p) => inFrost(P(p.location)));
  } catch {
    here = [];
  }
  near = here;
  if (trophyDue && d && d.getPlayers().length) setTrophy();
  if (here.length || sticks.size) sticksFor(here);
  if (!here.length) {
    if (active) {
      active = false;
      if (game) stop("§7You left Frostfall: the game is called off.");
      removePuck();
      sweep();
    } else if (game) stop(); // started with nobody here: it never begins
    return;
  }
  if (!active) {
    active = true;
    sweep();
    draw();
  }
  if (!play && (!game || game.phase !== "over")) layPuck(!!game);
  if (!game) for (const p of here) say(p, "§7Frostfall: hockey. Use the lectern on the ledge to start a game, or go out on the ice and push the puck about.", "frost", 6000);
}

/** Every tick while someone is in the cave: the puck and the game. */
export function tickHockey() {
  if (!active) return;
  if (game?.phase === "over") tickOver();
  else if (play) tickPlay();
}

/** For the bench: what the cave thinks. */
export function hockeyDebug() {
  const p = play;
  let body;
  try {
    body = p?.ball?.e?.isValid ? P(p.ball.e.location) : undefined;
  } catch {
    body = undefined;
  }
  return {
    active,
    near: near.length,
    sticks: [...sticks.keys()].length,
    play: p ? { phase: p.phase, taker: p.taker, since: p.since, set: p.set, dropAt: p.dropAt, owner: p.owner, gotAt: p.gotAt, kicker: p.kicker, kickAt: p.kickAt, lost: p.lost, to: p.to, lastSide: p.lastSide, dead: p.dead, c: p.c, v: p.v, body, off: p.off } : undefined,
    game: game
      ? {
          tier: game.tier.id,
          you: game.you,
          them: game.them,
          phase: game.phase,
          left: game.left,
          extra: game.extra,
          begun: game.begun,
          st: game.st,
          men: game.men.map((m) => ({ id: m.id, side: m.side, role: m.role, at: m.e?.isValid ? P(m.e.location) : undefined, pose: m.pose, state: m.state, yaw: m.yaw, v: m.v })),
          lunges: game.mem?.l,
          player: game.player,
        }
      : undefined,
    won: record().won,
    board,
  };
}

/** For the bench: start a game without the form, and hand over internals. */
export const benchHockey = { start: (player, id) => start(player, sideById(id)), stop: () => stop(), game: () => game, play: () => play, other };
