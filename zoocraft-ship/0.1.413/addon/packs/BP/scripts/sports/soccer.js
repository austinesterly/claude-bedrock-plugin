// Soccer in the game (0.1.413; the plan and the rules are sports/soccerRules.js). The Emerald stands at the end of the
// clubhouse's lime tunnel: a stadium with a striped pitch inside boards, stands on three sides and lights on masts.
// The lectern by the gate starts a game: the player, two partners and a keeper against three and a keeper. Nobody
// holds the ball: it stays at the feet of whoever reaches it, and a jump kicks it where the player looks.
import { world, system, BlockPermutation, ListBlockVolume } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { BALANCE } from "../data/balance.js";
import { db } from "../persistence/db.js";
import { log, reportError } from "../core/log.js";
import { message } from "../platform/mc.js";
import { addSite, sportsDimension } from "./hub.js";
import { SPORTS, hubSigns } from "./hubRules.js";
import { sound, sayOnce } from "./kit.js";
import { restBall, send, dropBall, carryBall, spinBall } from "./ball.js";
import { steer, yawTo, turnTo } from "./athleteRules.js";
import { EMERALD, EMERALD_V, SOC, SBALL, SIDES, MATES, SPOSE, MID, HALF, GOAL, emeraldArea, emeraldBatches, emeraldClears, emeraldRows, emeraldBoardChanges, inEmerald, onPitch, goalAt, gateTurn, carryMove, flatOf, kickOf, takerOf, deflectOf, soccerPlan, startOf, other, openSides, bestSide, sideById } from "./soccerRules.js";

const COL = "sports";
const KEY = "soccer";
const ATHLETE = "zoocraft:athlete";
// the kits (the athlete's zoocraft:team): the home side in lime and its keeper in black, the visitors in blue and theirs in orange
const KIT = { home: { field: 8, keeper: 9 }, away: { field: 10, keeper: 11 } };
const O = () => BALANCE.sports.origin;
const W = (p) => ({ x: O().x + p.x, y: O().y + (p.y ?? 0), z: O().z + p.z }); // a point of the plan, in the world
const P = (l) => ({ x: l.x - O().x, y: l.y - O().y, z: l.z - O().z }); // a point of the world, in the plan
const record = () => db.get(COL, KEY) ?? { id: KEY, won: [] };
const cap = (s) => `${s.charAt(0).toUpperCase()}${s.slice(1)}`;
const DRAG = { floor: 0.546, air: 0.91 }; // of a body's sideways speed kept from one tick to the next (measured: basketball.js)
const JUMP = 0.42 / 0.98 + 0.08; // the impulse that gives an athlete a player's jump (measured: volley.js)
const ZERO = { x: 0, y: 0, z: 0 };
const CENTRE = { x: MID.x, y: SBALL.radius, z: MID.z };
const HANDS = 2.1; // a keeper holds the ball this far over its feet
const NET_KEEPS = 0.12; // of a ball's speed left to it once it is in a goal
const facing = (yaw) => ({ x: -Math.sin((yaw * Math.PI) / 180), z: Math.cos((yaw * Math.PI) / 180) });
const flatDist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

let active = false; // someone is in the stadium
let near = []; // the players in it (refreshed twice a second)
let game; // the game under way, or undefined
let play; // the ball and what is happening to it, while someone is in the stadium
let board; // the picture the boards show
let trophyDue = true; // the plinth in the clubhouse may not show the best trophy yet
const told = new Map();
const say = (player, text, key, every) => sayOnce(told, player, text, key, every);

const court = { rims: [], on: onBall };

// ---------------------------------------------------------------------------------------------------------------
// The stadium, built with the clubhouse.

function afterBuilt(d, at) {
  try {
    const block = d.getBlock(at(EMERALD.sign));
    block?.setPermutation(BlockPermutation.resolve("minecraft:standing_sign", { ground_sign_direction: EMERALD.sign.turn }));
    const sign = block?.getComponent("minecraft:sign");
    sign?.setText("Scorer's table\nUse the lectern\nto start a game");
    sign?.setWaxed(true);
  } catch (error) {
    reportError("emerald sign", error);
  }
  board = undefined;
  trophyDue = true;
}

/** The stadium joins the clubhouse's plans (main.js, once at start). */
export function wireSoccer() {
  addSite({ key: "emerald", v: EMERALD_V, area: emeraldArea, batches: emeraldBatches, clears: emeraldClears, after: afterBuilt });
}

function playerOf(id) {
  return near.find((p) => p.id === id && p.isValid && p.dimension.id === SPORTS);
}

function draw() {
  const d = sportsDimension();
  if (!d) return;
  const rows = game ? emeraldRows(game.you, game.them, game.phase === "over" ? undefined : game.left) : emeraldRows(0, 0).map((r) => r.replace(/[hac]/g, "."));
  try {
    for (const c of emeraldBoardChanges(board, rows)) d.fillBlocks(new ListBlockVolume(c.cells.map(W)), c.id);
    board = rows;
  } catch (error) {
    reportError("emerald board", error);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The ball: one, lying on the centre spot, at somebody's feet, or on its own way.

/** The ball laid on the centre spot for a kick-off: `taking` is the side whose it is. */
function layBall(taking) {
  const d = sportsDimension();
  if (!d) return;
  if (play?.ball) dropBall(play.ball);
  const now = system.currentTick;
  const ball = restBall(d, "soccer", W(CENTRE), court, {});
  play = { ball, phase: "kickoff", taking, since: now, dead: 0, owner: undefined, gotAt: now, guard: undefined, kicker: undefined, kickAt: -99, to: undefined, lastSide: taking, v: ZERO, out: 0 };
}

function removeBall() {
  if (play?.owner !== undefined) unslow(playerOf(play.owner));
  if (play?.ball) dropBall(play.ball);
  play = undefined;
}

// The ball met something (sports/ball.js tells the game): the boards and the turf have their sounds.
function onBall(b, what, data) {
  if (!play || play.ball !== b) return;
  if (what === "wall" && (data?.speed ?? 0) > 0.2) sound("note.bd", b.c, 0.6, 0.8);
  else if (what === "floor" && (data?.speed ?? 0) > 0.15) sound("dig.grass", b.c, 0.5, 1.2);
}

function slow(player) {
  try {
    player?.addEffect("slowness", 25, { amplifier: SOC.slow, showParticles: false });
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
// The athletes: the player's two partners and keeper, and the four across the pitch.

function spawnAthlete(id, side, role, n, tier) {
  const d = sportsDimension();
  const at = startOf(side, role === "keeper" ? "keeper" : n);
  const e = d.spawnEntity(ATHLETE, W({ x: at.x, y: 0, z: at.z }));
  const yaw = yawTo(at, CENTRE);
  e.setRotation({ x: 0, y: yaw });
  try {
    e.setProperty("zoocraft:team", KIT[side][role]);
  } catch (error) {
    reportError("soccer kit", error);
  }
  return { e, id, side, role, n, tier, v: { x: 0, z: 0 }, yaw, pose: -1, state: undefined };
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

/** An athlete's move this tick: towards `o.go` (a point of the plan), up if it is to jump, turned as it should be. */
function move(m, at, o) {
  const k = m.role === "keeper" ? m.tier.keeper : m.tier;
  m.v = steer(m.v, at, o.go, o.speed ?? k.speed, o.accel ?? k.accel);
  const gv = m.e.getVelocity();
  const ground = m.e.isOnGround;
  const kept = ground ? DRAG.floor : DRAG.air;
  m.e.applyImpulse({ x: m.v.x - gv.x * kept, y: o.jump && ground ? JUMP : 0, z: m.v.z - gv.z * kept });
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
    const at = W(CENTRE);
    const mine = new Set((game?.men ?? []).map((m) => m.e?.id));
    // only the stadium's own: other halls stand near
    for (const e of d.getEntities({ type: ATHLETE, location: at, maxDistance: 48 })) if (!mine.has(e.id) && inEmerald(P(e.location))) e.remove();
    for (const e of d.getEntities({ type: "zoocraft:ball", location: at, maxDistance: 48 })) if (e.id !== play?.ball?.id && inEmerald(P(e.location))) e.remove();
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
  game = { tier, player: player.id, you: 0, them: 0, phase: "play", men: [], mem: {}, left: SOC.time, extra: false, begun: false, away: 0, over: 0, won: undefined, st: { shots: count(), saves: count(), tackles: count(), passes: count(), steals: 0, lost: 0 } };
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
    reportError("soccer sides", error);
    removeAthletes();
    game = undefined;
    return;
  }
  layBall("home");
  draw();
  message(player, `§6Soccer against ${tier.squad}: first to ${SOC.need} goals, or the most after four minutes. §fYou attack the far goal. Go in by the gate and walk to the ball on the centre spot: the kick-off is yours. The ball stays at your feet and runs ahead the way you look. Jump to kick it where you look.`);
  log(`soccer: ${tier.id} started`);
}

function finish(who) {
  const g = game;
  if (!g || g.phase === "over") return;
  const player = playerOf(g.player);
  g.phase = "over";
  g.over = 100;
  g.won = who;
  removeBall();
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
      message(player, `§6You win, ${g.you} to ${g.them}!${first ? ` §fA ${tier.medal} trophy stands on the Soccer plinth in the clubhouse.${next ? ` ${cap(next.squad)} will play you now.` : " There is nobody left to beat."}` : ""}`);
      sound("random.levelup", player.location, 0.8, 1);
    }
  } else if (player) message(player, who === "away" ? `§7${cap(tier.squad)} win, ${g.them} to ${g.you}. The scorer's table will start another.` : `§7A draw, ${g.you} all. The scorer's table will start another.`);
  log(`soccer: ${tier.id} ended ${who} ${g.you}-${g.them} ${JSON.stringify(g.st)}`);
}

function stop(why) {
  if (!game) return;
  const player = playerOf(game.player) ?? world.getAllPlayers().find((p) => p.id === game.player);
  if (player && why) message(player, why);
  unslow(player);
  removeAthletes();
  game = undefined;
  removeBall();
  if (active) layBall("home");
  draw();
}

/** Whoever has won, if anybody has: the goals needed, or any lead in extra time. */
function wonBy(g) {
  if (g.you >= SOC.need || (g.extra && g.you > g.them)) return "home";
  if (g.them >= SOC.need || (g.extra && g.them > g.you)) return "away";
  return undefined;
}

// The clock has run out.
function timeUp() {
  const g = game;
  if (g.you !== g.them) finish(g.you > g.them ? "home" : "away");
  else if (g.extra) finish("draw");
  else {
    g.extra = true;
    g.left = SOC.extra;
    draw();
    const player = playerOf(g.player);
    if (player) message(player, `§6Level at ${g.you} all when the time ran out. §fTwo more minutes, and the next goal wins.`);
    sound("note.pling", W({ x: MID.x, y: 3, z: MID.z }), 0.8, 1);
  }
}

/** The ball is in a goal: `side` has scored. */
function goal(side) {
  const p = play;
  const g = game;
  const now = system.currentTick;
  // the net takes the pace off it: it stays in the goal (one walked in runs on into the net)
  const v = p.owner !== undefined ? p.v : p.ball.asked;
  if (p.owner !== undefined) unslow(playerOf(p.owner));
  p.owner = undefined;
  p.guard = undefined;
  send(p.ball, { x: v.x * NET_KEEPS, y: Math.min(0, v.y), z: v.z * NET_KEEPS });
  p.phase = "dead";
  p.dead = g ? SOC.dead : 50;
  p.taking = g ? other(side) : "home";
  try {
    const d = sportsDimension();
    const at = p.ball.c;
    for (let i = 0; i < 8; i++) d.spawnParticle("minecraft:villager_happy", { x: at.x + Math.cos(i * 0.8) * 0.7, y: at.y + 0.3 + (i % 3) * 0.4, z: at.z + Math.sin(i * 0.8) * 0.7 });
  } catch {
    // unloaded
  }
  sound("random.orb", p.ball.c, 0.9, 0.8);
  if (!g || g.phase !== "play") return;
  if (side === "home") g.you += 1;
  else g.them += 1;
  draw();
  const player = playerOf(g.player);
  if (player) {
    const mine = p.kicker === player.id && side === "home";
    sound(side === "home" ? "random.levelup" : "note.bass", player.location, 0.7, side === "home" ? 1.4 : 0.6);
    message(player, side === "home" ? `§aGoal! §f${mine ? "Yours. " : ""}${g.you} to ${g.them}.` : `§c${cap(g.tier.squad)} score. §f${g.you} to ${g.them}.`);
  }
  log(`soccer: goal ${side} ${g.you}-${g.them} by ${p.kicker === g.player ? "player" : p.kicker} at ${now}`);
}

/** The bodies the rules see: the players on the pitch, and the athletes. */
function bodiesOf() {
  const out = [];
  const g = game;
  const players = g ? [playerOf(g.player)].filter(Boolean) : near.filter((p) => p.isValid && onPitch(P(p.location), 1.5));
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
    setPose(m, g.won === m.side ? SPOSE.cheer : SPOSE.stand);
  }
  if (--g.over <= 0) stop();
}

// A ball at somebody's feet: it runs ahead of them the way they face, and the boards keep it in.
function carry(m, dir) {
  const p = play;
  const c = P(p.ball.c);
  const mv = carryMove(m, dir, { x: m.vx, z: m.vz }, c);
  const r = SBALL.radius;
  let x = c.x + mv.x;
  const z = Math.max(MID.z - HALF.wide + r, Math.min(MID.z + HALF.wide - r, c.z + mv.z));
  const mouth = Math.abs(z - MID.z) < GOAL.half - r;
  if (!mouth) x = Math.max(MID.x - HALF.long + r, Math.min(MID.x + HALF.long - r, x));
  const y = Math.max(r, c.y - 0.5);
  const v = { x: x - c.x, y: 0, z: z - c.z };
  const speed = Math.hypot(v.x, v.z);
  let ok = false;
  try {
    ok = carryBall(p.ball, W({ x, y, z }), speed > 0.02 ? yawTo({ x: 0, z: 0 }, v) : undefined);
  } catch {
    ok = false;
  }
  if (ok) spinBall(p.ball, speed);
  p.v = v;
  return { x, y, z };
}

// A ball in a keeper's hands: over its head.
function hold(m) {
  const p = play;
  const c = P(p.ball.c);
  const f = facing(m.man.yaw);
  const want = { x: m.x + f.x * 0.3, y: m.up + HANDS, z: m.z + f.z * 0.3 };
  const d = Math.hypot(want.x - c.x, want.y - c.y, want.z - c.z);
  const t = d > 1.2 ? 1.2 / d : 1;
  const at = { x: c.x + (want.x - c.x) * t, y: c.y + (want.y - c.y) * t, z: c.z + (want.z - c.z) * t };
  try {
    if (carryBall(p.ball, W(at), m.man.yaw)) spinBall(p.ball, 0);
  } catch {
    // gone
  }
  p.v = ZERO;
  return at;
}

const KICK_SOUND = { shot: ["random.bow", 0.6], pass: ["random.pop", 0.9], clear: ["random.bow", 0.8], throw: ["random.pop", 0.7], kick: ["random.bow", 0.7], push: ["random.pop", 1.1] };

// A kick: the ball leaves whoever had it.
function kick(m, v, to, kind) {
  const p = play;
  const now = system.currentTick;
  p.owner = undefined;
  p.guard = undefined;
  p.kicker = m.id;
  p.kickAt = now;
  p.to = to;
  p.lastSide = m.side;
  p.v = ZERO;
  send(p.ball, v);
  if (m.human) unslow(m.player);
  const [id, pitch] = KICK_SOUND[kind] ?? KICK_SOUND.kick;
  sound(id, p.ball.c, 0.8, pitch);
  const st = game?.st;
  if (st && (m.side === "home" || m.side === "away")) {
    if (kind === "shot") st.shots[m.side] += 1;
    if (kind === "pass" || (kind === "kick" && to !== undefined)) st.passes[m.side] += 1;
  }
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
    // walked off (or never came on): the game is called. Before the first kick-off nobody starts without the
    // player: the wait for their kick-off runs only while they stand on the grass, and they have 45 seconds to
    // get there from the scorer's table.
    const at = P(player.location);
    if (g.begun ? onPitch(at, 2.6) : onPitch(at, 0)) g.away = 0;
    else {
      if (!g.begun && p.phase === "kickoff") p.since = now;
      if (++g.away > (g.begun ? 200 : 900)) {
        stop("§7You are not on the pitch: the game is called off.");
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
      const taking = p.taking;
      if (p.owner !== undefined) unslow(playerOf(p.owner));
      play = undefined;
      layBall(taking);
    }
    return;
  }
  // --- the clock runs from the first kick-off to the last whistle, but not between a goal and the next kick-off
  if (g && g.begun && p.phase !== "dead") {
    g.left -= 1;
    if (g.left <= 0) {
      timeUp();
      if (!game || game.phase !== "play") return;
    } else if (g.left % 20 === 0) draw();
  }
  const bodies = bodiesOf();
  const c0 = P(p.ball.c);
  const state = { c: c0, v: p.owner !== undefined ? p.v : p.ball.asked, owner: p.owner, gotAt: p.gotAt, kicker: p.kicker, kickAt: p.kickAt, to: p.to, lastSide: p.lastSide };
  // --- what the athletes want
  let orders = {};
  if (g) {
    const plan = soccerPlan({ now, phase: p.phase, taking: p.taking, since: p.since, ball: state, bodies, mem: g.mem });
    g.mem = plan.mem;
    orders = plan.orders;
    for (const m of g.men) {
      const o = orders[m.id] ?? {};
      const at = bodies.find((x) => x.id === m.id);
      m.state = o.state;
      at.state = o.state;
      const moving = move(m, at, o);
      setPose(m, !at.ground && m.role === "keeper" ? SPOSE.reach : (o.pose ?? SPOSE.stand) === SPOSE.stand && moving ? SPOSE.run : (o.pose ?? SPOSE.stand));
    }
  }
  // --- between a goal and the kick-off: the ball lies in the net, then on the spot again
  if (p.phase === "dead") {
    if (--p.dead > 0) return;
    if (g) {
      const won = wonBy(g);
      if (won) {
        finish(won);
        return;
      }
    }
    const taking = p.taking;
    layBall(taking);
    if (g && player) say(player, taking === "home" ? "§7Your kick-off: walk to the ball on the centre spot." : `§7${cap(g.tier.squad)} kick off.`, "kickoff", 0);
    return;
  }
  // --- the ball at somebody's feet
  let c = c0;
  let ow = p.owner !== undefined ? bodies.find((m) => m.id === p.owner) : undefined;
  if (p.owner !== undefined && (!ow || flatDist(ow, c0) > 2.4)) {
    // whoever had it has gone from it
    unslow(ow?.player ?? playerOf(p.owner));
    p.owner = undefined;
    p.guard = undefined;
    send(p.ball, ZERO);
    ow = undefined;
  }
  if (ow) {
    const o = orders[ow.id];
    if (ow.human) {
      let look;
      try {
        look = ow.player.getViewDirection();
      } catch {
        look = undefined;
      }
      if (look && !ow.ground && ow.up >= SOC.air && now - p.gotAt >= 2) {
        const mates = bodies.filter((m) => m.side === ow.side && m.role === "field" && m.id !== ow.id);
        const k = kickOf(look, c0, mates);
        kick(ow, k.v, k.to, Math.hypot(k.v.x, k.v.y, k.v.z) < 0.5 ? "push" : "kick");
      } else {
        p.face = flatOf(look ?? { x: 0, y: 0, z: 0 }, p.face ?? { x: 1, z: 0 });
        c = carry(ow, p.face);
        if (now % 10 === 0) slow(ow.player);
      }
    } else if (o?.kick) kick(ow, o.kick.v, o.kick.to, o.kick.kind);
    else if (ow.held) c = hold(ow);
    else c = carry(ow, facing(ow.man.yaw));
  }
  // --- on its own way: turned back at the gate, and laid again if it ever gets out
  if (p.owner === undefined) {
    const t = gateTurn(c0, p.ball.asked);
    if (t) send(p.ball, t);
  }
  if (onPitch(c)) p.out = 0;
  else if (++p.out > 40) {
    const taking = p.taking;
    if (p.owner !== undefined) unslow(playerOf(p.owner));
    play = undefined;
    layBall(taking);
    return;
  }
  const scored = goalAt(c);
  if (scored && p.phase === "live") {
    goal(scored);
    return;
  }
  // --- who has it now
  const may = g && p.phase === "kickoff" ? bodies.filter((m) => m.side === p.taking) : bodies;
  const t = takerOf({ now, ball: { ...state, c, owner: p.owner, gotAt: p.guard ?? p.gotAt, kicker: p.kicker, kickAt: p.kickAt }, bodies: may });
  if (!t) return;
  const m = bodies.find((x) => x.id === t.id);
  if (t.how === "deflect") {
    send(p.ball, deflectOf(p.ball.asked));
    p.kicker = m.id;
    p.kickAt = now;
    p.to = undefined;
    sound("note.bd", p.ball.c, 0.6, 1.2);
    return;
  }
  const from = p.owner !== undefined ? bodies.find((x) => x.id === p.owner) : undefined;
  if (from?.human) unslow(from.player);
  const st = g?.st;
  if (st) {
    if (t.how === "tackle") {
      st.tackles[m.side] += 1;
      if (from?.human) st.lost += 1;
    }
    if (t.how === "steal") st.steals += 1;
    if (t.how === "save" && p.lastSide !== m.side && Math.hypot(state.v.x, state.v.z) > 0.3) st.saves[m.side] += 1;
  }
  const first = p.phase === "kickoff";
  p.owner = m.id;
  p.gotAt = now;
  p.guard = first && g ? now + 20 : undefined; // a kick-off is the taker's own for a moment
  p.to = undefined;
  p.lastSide = m.side;
  p.v = ZERO;
  if (first) {
    p.phase = "live";
    if (g) g.begun = true;
  }
  p.ball.asleep = true;
  try {
    p.ball.e.clearVelocity();
  } catch {
    // gone: the next tick finds out
  }
  if (m.human) slow(m.player);
  if (t.how === "save") sound("random.pop", p.ball.c, 0.9, 0.6);
  else if (t.how === "tackle" || t.how === "steal" || t.how === "smother") sound("dig.grass", p.ball.c, 0.9, 0.8);
  else sound("random.pop", p.ball.c, 0.4, 1.4);
  if (from?.human && t.how === "tackle") sound("note.bass", from.player.location, 0.5, 0.8);
}

// ---------------------------------------------------------------------------------------------------------------
// The scorer's table.

/** The lectern by the gate is the scorer's table (main.js asks before anything else uses the block). */
export function soccerUseBefore(e) {
  const b = e.block;
  if (b?.typeId !== "minecraft:lectern" || b.dimension.id !== SPORTS) return false;
  const t = W(EMERALD.table);
  if (b.x !== t.x || b.y !== t.y || b.z !== t.z) return false;
  if (!e.isFirstEvent) return true;
  const player = e.player;
  system.run(() => scorerMenu(player).catch((error) => reportError("emerald table", error)));
  return true;
}

const HOW = [
  "Four against four: you, two partners in lime and your keeper in black, against three in blue and their keeper in orange. You attack the far goal. First to three goals wins, or whoever has more when the four minutes are up. Level then: two more minutes, and the next goal wins.",
  "Nobody picks the ball up but the keepers. Reach a free ball and it is yours: it stays at your feet and runs ahead of you the way you look. With the ball you run a little slower.",
  "Jump to kick. The ball goes where you look: level is a hard drive along the turf, up is a lofted ball, well down is a soft push. Look at a partner and it goes to their feet.",
  "The boards keep the ball in. There are no throw-ins and no corners: play it off the boards.",
  "To take the ball from one of them, get to it in front of them: from behind, their body is in the way. A pass you step into is yours.",
  "They take the ball from you only by a tackle, and a tackle shows first: the tackler crouches, then rushes straight down the line it chose. Turn out of that line, or pass before it comes.",
  "A keeper who gets to the ball holds it a moment and throws it out, and comes off the line to smother a ball brought too close.",
  "After a goal, the side that let it in kicks off from the centre spot.",
].join("\n\n");

async function scorerMenu(player) {
  const rec = record();
  const open = openSides(rec.won);
  const body = [];
  if (game) body.push(game.player === player.id ? `§7Your game against ${game.tier.squad} is under way.` : "§7A game is under way.");
  else body.push("§7Four against four. First to three goals, or the most after four minutes.");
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
        if (!inEmerald(P(player.location))) return;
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
    const s = hubSigns().find((x) => x.game === "soccer");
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
    reportError("soccer trophy", error);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The stadium's clocks.

/** Twice a second: who is in the stadium, and whether its ball and its game still make sense. */
export function tickEmerald() {
  const d = sportsDimension();
  let here = [];
  try {
    if (d) here = d.getPlayers().filter((p) => inEmerald(P(p.location)));
  } catch {
    here = [];
  }
  near = here;
  if (trophyDue && d && d.getPlayers().length) setTrophy();
  if (!here.length) {
    if (active) {
      active = false;
      if (game) stop("§7You left the Emerald: the game is called off.");
      removeBall();
      sweep();
    }
    return;
  }
  if (!active) {
    active = true;
    sweep();
    draw();
  }
  if (!play && (!game || game.phase !== "over")) layBall("home");
  if (!game) for (const p of here) say(p, "§7The Emerald: soccer. Use the lectern by the gate to start a game, or go in and kick the ball about.", "emerald", 6000);
}

/** Every tick while someone is in the stadium: the ball and the game. */
export function tickSoccer() {
  if (!active) return;
  if (game?.phase === "over") tickOver();
  else if (play) tickPlay();
}

/** For the bench: what the stadium thinks. */
export function soccerDebug() {
  const p = play;
  return {
    active,
    near: near.length,
    play: p ? { phase: p.phase, taking: p.taking, owner: p.owner, gotAt: p.gotAt, kicker: p.kicker, kickAt: p.kickAt, to: p.to, lastSide: p.lastSide, out: p.out, dead: p.dead, c: p.ball?.e?.isValid ? P(p.ball.c) : undefined, v: p.owner !== undefined ? p.v : p.ball?.asked } : undefined,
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
          men: game.men.map((m) => ({ id: m.id, side: m.side, role: m.role, at: m.e?.isValid ? P(m.e.location) : undefined, pose: m.pose, state: m.state, yaw: m.yaw })),
          lunges: game.mem?.l,
          player: game.player,
        }
      : undefined,
    won: record().won,
    board,
  };
}

/** For the bench: start a game without the form, and hand over internals. */
export const benchSoccer = { start: (player, id) => start(player, sideById(id)), stop: () => stop(), game: () => game };
