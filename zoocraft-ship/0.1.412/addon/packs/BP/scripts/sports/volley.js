// Volleyball in the game (0.1.412; the plan and the rules are sports/volleyRules.js). The Cove stands at the end of the
// clubhouse's yellow tunnel: a beach between two cliffs, a net across the sand, the sea behind the far side and the
// sun going down into it. The lectern on the boardwalk starts a game: the player and a partner against two. Nobody
// holds the ball: whoever it comes within reach of plays it, on the sand a pass and in the air an attack.
import { world, system, BlockPermutation, ListBlockVolume } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { BALANCE } from "../data/balance.js";
import { db } from "../persistence/db.js";
import { log, reportError } from "../core/log.js";
import { message } from "../platform/mc.js";
import { addSite, sportsDimension } from "./hub.js";
import { SPORTS, hubSigns } from "./hubRules.js";
import { sound, sayOnce } from "./kit.js";
import { restBall, send, dropBall } from "./ball.js";
import { steer, yawTo, turnTo } from "./athleteRules.js";
import { COVE, COVE_V, VB, VBALL, NET, SQUADS, MATE, VPOSE, coveArea, coveBatches, coveClears, coveRows, coveBoardChanges, inCove, inCage, sideAt, other, spot, flightOf, contactOf, afterTouch, pointFor, inCourt, wonBy, volleyPlan, athleteHit, playerHit, openSquads, bestSquad, squadById } from "./volleyRules.js";

const COL = "sports";
const KEY = "volleyball";
const ATHLETE = "zoocraft:athlete";
const RIVALS = 6; // the kits (the athlete's zoocraft:team): the other side in coral, the player's partner in yellow
const PARTNER = 7;
const O = () => BALANCE.sports.origin;
const W = (p) => ({ x: O().x + p.x, y: O().y + (p.y ?? 0), z: O().z + p.z }); // a point of the plan, in the world
const P = (l) => ({ x: l.x - O().x, y: l.y - O().y, z: l.z - O().z }); // a point of the world, in the plan
const record = () => db.get(COL, KEY) ?? { id: KEY, won: [] };
const cap = (s) => `${s.charAt(0).toUpperCase()}${s.slice(1)}`;
const DRAG = { floor: 0.546, air: 0.91 }; // of a body's sideways speed kept from one tick to the next (measured: basketball.js)
// An impulse upward loses a tick's fall and drag before it moves a body (measured on the test server: 0.42 gave an
// athlete a jump 0.87 high, where a player's is 1.25). This one's first move is VB.jump: a player's jump.
const JUMP = VB.jump / 0.98 + 0.08;
const MID = { x: NET.x0 + (NET.x1 - NET.x0) / 2, y: 0, z: NET.z };
const markOf = (side) => ({ x: COVE.marks[side].x + 0.5, y: VBALL.radius, z: COVE.marks[side].z + 0.5 });

let active = false; // someone is in the cove
let near = []; // the players in it (refreshed twice a second)
let game; // the game under way, or undefined
let rally; // the ball and what is happening to it, while someone is in the cove
let board; // the picture the boards show
let trophyDue = true; // the plinth in the clubhouse may not show the best trophy yet
const told = new Map();
const say = (player, text, key, every) => sayOnce(told, player, text, key, every);

const court = { rims: [], on: onBall };

// ---------------------------------------------------------------------------------------------------------------
// The cove, built with the clubhouse.

function afterBuilt(d, at) {
  try {
    const block = d.getBlock(at(COVE.sign));
    block?.setPermutation(BlockPermutation.resolve("minecraft:standing_sign", { ground_sign_direction: COVE.sign.turn }));
    const sign = block?.getComponent("minecraft:sign");
    sign?.setText("Scorer's table\nUse the lectern\nto start a game");
    sign?.setWaxed(true);
  } catch (error) {
    reportError("cove sign", error);
  }
  board = undefined;
  trophyDue = true;
}

/** The cove joins the clubhouse's plans (main.js, once at start). */
export function wireVolley() {
  addSite({ key: "cove", v: COVE_V, area: coveArea, batches: coveBatches, clears: coveClears, after: afterBuilt });
}

function playerOf(id) {
  return near.find((p) => p.id === id && p.isValid && p.dimension.id === SPORTS);
}

function draw() {
  const d = sportsDimension();
  if (!d) return;
  const rows = game ? coveRows(game.you, game.them, game.phase === "over" ? undefined : rally?.serving) : coveRows(0, 0).map((r) => r.replace(/[hac]/g, "."));
  try {
    for (const c of coveBoardChanges(board, rows)) d.fillBlocks(new ListBlockVolume(c.cells.map(W)), c.id);
    board = rows;
  } catch (error) {
    reportError("cove board", error);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The ball: one, lying at a serve's mark, tossed, or in play.

/** The ball laid at a side's mark for a serve; `server` is whoever serves (nobody: whoever walks up to it). */
function layBall(side, server) {
  const d = sportsDimension();
  if (!d) return;
  if (rally?.ball) dropBall(rally.ball);
  const at = markOf(side);
  const ball = restBall(d, "volleyball", W(at), court, {});
  rally = { ball, phase: "serve", serving: side, server, settle: 0, dead: 0, touches: 0, last: undefined, lastSide: side, hitBy: side, hitAt: system.currentTick, side, prev: at, count: 0, lastKind: undefined };
}

function removeBall() {
  if (rally?.ball) dropBall(rally.ball);
  rally = undefined;
}

/** What the rally knows of the ball, as the rules want it. */
function ballOf(r) {
  const c = P(r.ball.c);
  return { prev: r.prev, c, v: r.ball.asked, side: r.side, touches: r.touches, last: r.last, hitAt: r.hitAt, hitBy: r.hitBy };
}

// The ball met something (sports/ball.js tells the game).
function onBall(b, what) {
  const r = rally;
  if (!r || r.ball !== b) return;
  if (what === "lost") return; // gone: the rally's own clock lays another, and the point is played again
  if (r.phase !== "live" && r.phase !== "toss") return;
  const c = P(b.c);
  const down = (what === "floor" || what === "land") && c.y - VBALL.radius < 0.5;
  if (r.phase === "toss") {
    if (down) layBall(r.serving, r.server); // nobody hit it: it lies at its mark again
    return;
  }
  if (down) {
    landed(c);
    return;
  }
  // the net gives the ball back; anything else it meets (the fence, the unseen walls) is out
  const atNet = Math.abs(c.z - NET.z) < 0.9 && c.x > NET.x0 - 1.2 && c.x < NET.x1 + 1.2 && c.y < NET.top + 1.5;
  if (what === "wall" && atNet) {
    sound("random.pop", b.c, 0.5, 0.6);
    return;
  }
  if (what === "wall" || what === "roof") point(other(r.lastSide), "out");
}

function landed(c) {
  const r = rally;
  const won = pointFor(c, r.lastSide);
  sound("dig.sand", r.ball.c, 0.8, 1);
  point(won, inCourt(c, other(won)) ? "in" : "out");
}

// ---------------------------------------------------------------------------------------------------------------
// The athletes: the two across the net, and the player's partner.

function spawnAthlete(at, team, face, side, tier, id) {
  const d = sportsDimension();
  const e = d.spawnEntity(ATHLETE, W({ x: at.x, y: 0, z: at.z }));
  const yaw = yawTo(at, face);
  e.setRotation({ x: 0, y: yaw });
  try {
    e.setProperty("zoocraft:team", team);
  } catch (error) {
    reportError("volleyball kit", error);
  }
  return { e, id, side, tier, v: { x: 0, z: 0 }, yaw, pose: -1 };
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
  m.v = steer(m.v, at, o.go, o.speed ?? m.tier.speed, m.tier.accel);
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
    const at = W(MID);
    const mine = new Set((game?.men ?? []).map((m) => m.e?.id));
    // only the cove's own: other halls stand near
    for (const e of d.getEntities({ type: ATHLETE, location: at, maxDistance: 40 })) if (!mine.has(e.id) && inCove(P(e.location))) e.remove();
    for (const e of d.getEntities({ type: "zoocraft:ball", location: at, maxDistance: 40 })) if (e.id !== rally?.ball?.id && inCove(P(e.location))) e.remove();
  } catch {
    // unloaded
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The game.

function start(player, tier) {
  if (game) return;
  const d = sportsDimension();
  if (!d) return;
  game = { tier, player: player.id, you: 0, them: 0, phase: "play", men: [], mem: {}, turn: 0, away: 0, over: 0, won: undefined };
  sweep();
  try {
    game.men = [
      spawnAthlete(spot("home", VB.baseU, VB.baseW), PARTNER, MID, "home", MATE, "mate"),
      spawnAthlete(spot("away", -VB.baseU, VB.baseW), RIVALS, MID, "away", tier, "a0"),
      spawnAthlete(spot("away", VB.baseU, VB.baseW), RIVALS, MID, "away", tier, "a1"),
    ];
  } catch (error) {
    reportError("volleyball sides", error);
    removeAthletes();
    game = undefined;
    return;
  }
  layBall("home", player.id);
  draw();
  message(player, `§6Volleyball against ${tier.squad}, first to ${VB.need}. §fYour serve: walk up to the ball to toss it, and meet it as it comes down. It goes where you look. On the sand you pass; jump and you hit.`);
  log(`volleyball: ${tier.id} started`);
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
      const next = SQUADS[SQUADS.indexOf(tier) + 1];
      message(player, `§6You win, ${g.you} to ${g.them}!${first ? ` §fA ${tier.medal} trophy stands on the Volleyball plinth in the clubhouse.${next ? ` ${cap(next.squad)} will play you now.` : " There is nobody left to beat."}` : ""}`);
      sound("random.levelup", player.location, 0.8, 1);
    }
  } else if (player) message(player, `§7${cap(tier.squad)} win, ${g.them} to ${g.you}. The scorer's table will start another.`);
  log(`volleyball: ${tier.id} ended ${who} ${g.you}-${g.them}`);
}

function stop(why) {
  if (!game) return;
  const player = playerOf(game.player) ?? world.getAllPlayers().find((p) => p.id === game.player);
  if (player && why) message(player, why);
  removeAthletes();
  game = undefined;
  removeBall();
  if (active) layBall("home", undefined);
  draw();
}

const WHY = { in: "", out: "Out. ", net: "" };

/** A rally is over: `side` has the point. */
function point(side, why) {
  const r = rally;
  if (!r || r.phase === "dead") return;
  r.phase = "dead";
  r.dead = VB.dead;
  r.next = side;
  const g = game;
  if (!g || g.phase !== "play") return;
  if (side === "home") g.you += 1;
  else g.them += 1;
  r.serving = side;
  draw();
  const player = playerOf(g.player);
  if (player) {
    sound(side === "home" ? "random.orb" : "note.bass", player.location, 0.8, side === "home" ? 1.2 : 0.6);
    message(player, side === "home" ? `§aYour point. §f${WHY[why] ?? ""}${g.you} to ${g.them}.` : `§cTheir point. §f${WHY[why] ?? ""}${g.you} to ${g.them}.`);
  }
  log(`volleyball: point ${side} ${why} ${g.you}-${g.them} after ${r.count} touches (${r.lastKind})`);
}

/** The bodies the rules see: the players on the sand, and the athletes. */
function bodiesOf() {
  const out = [];
  const g = game;
  const players = g ? [playerOf(g.player)].filter(Boolean) : near.filter((p) => p.isValid && inCage(P(p.location), 0.5));
  for (const p of players) {
    const l = P(p.location);
    out.push({ id: p.id, side: g ? "home" : sideAt(l.z), x: l.x, z: l.z, up: l.y, ground: p.isOnGround, human: true, player: p });
  }
  for (const m of g?.men ?? []) {
    const l = P(m.e.location);
    out.push({ id: m.id, side: m.side, x: l.x, z: l.z, up: l.y, ground: m.e.isOnGround, tier: m.tier, man: m });
  }
  return out;
}

const TOUCH_SOUND = { bump: ["random.pop", 0.9], set: ["random.pop", 1.3], lob: ["random.pop", 1.1], attack: ["random.bow", 0.7], serve: ["random.pop", 1], jumpserve: ["random.bow", 0.8], shank: ["note.bd", 0.8] };

/** Where the ball will come down, shown on the sand: a ring of sparks. */
function showLanding(d, f) {
  try {
    const at = W({ x: f.land.x, y: 0.15, z: f.land.z });
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + system.currentTick * 0.2;
      d.spawnParticle("minecraft:villager_happy", { x: at.x + Math.cos(a) * 0.5, y: at.y, z: at.z + Math.sin(a) * 0.5 });
    }
  } catch {
    // unloaded
  }
}

// The game is won: the winners cheer a while, then everybody goes.
function tickOver() {
  const g = game;
  for (const m of g.men) {
    if (!m.e?.isValid) continue;
    move(m, P(m.e.location), { go: undefined });
    setPose(m, (g.won === "away") === (m.side === "away") ? VPOSE.cheer : VPOSE.stand);
  }
  if (--g.over <= 0) stop();
}

function tickRally() {
  const r = rally;
  const g = game;
  const d = sportsDimension();
  if (!d || !r) return;
  const now = system.currentTick;
  const player = g ? playerOf(g.player) : undefined;
  if (g) {
    if (!player || g.men.some((m) => !m.e?.isValid)) {
      stop(player ? "§7The game is called off." : undefined);
      return;
    }
    // walked off: the game is called
    if (inCage(P(player.location), 1.5)) g.away = 0;
    else if (++g.away > 200) {
      stop("§7You left the sand: the game is called off.");
      return;
    }
    if (now % 40 === 0) {
      try {
        player.addEffect("saturation", 60, { showParticles: false });
      } catch {
        // none
      }
    }
  }
  if (!r.ball?.e?.isValid) {
    // gone, or never made (its ground was not loaded): another is laid, not every tick
    if (now % 40 === 0) {
      const side = r.serving;
      const server = r.server;
      rally = undefined;
      layBall(side, server);
    }
    return;
  }
  // --- between points
  if (r.phase === "dead") {
    if (g) for (const m of g.men) setPose(m, move(m, P(m.e.location), { go: spot(m.side, m.id === "a0" ? -VB.baseU : VB.baseU, VB.baseW), speed: m.tier.speed * 0.8, face: MID }) ? VPOSE.run : VPOSE.stand);
    if (--r.dead > 0) return;
    if (g) {
      const won = wonBy(g.you, g.them);
      if (won) {
        finish(won);
        return;
      }
      const side = r.next ?? r.serving;
      layBall(side, side === "home" ? g.player : g.men[1 + (g.turn++ % 2)].id);
      draw();
      if (side === "home" && player) say(player, "§7Your serve.", "serve", 0);
    } else layBall("home", undefined);
    return;
  }
  const bodies = bodiesOf();
  const ball = ballOf(r);
  // the ball has crossed the net: it is the other side's now
  const sideNow = sideAt(ball.c.z);
  if (r.phase === "live" && sideNow !== r.side) {
    r.side = sideNow;
    r.touches = 0;
    r.last = undefined;
    ball.side = sideNow;
    ball.touches = 0;
    ball.last = undefined;
  }
  const inAir = r.phase === "live" || r.phase === "toss";
  const flight = inAir ? flightOf(ball.c, ball.v) : undefined;
  if (flight && r.phase === "live" && flight.ticks > 2 && now % 3 === 0) showLanding(d, flight);
  // --- what the athletes want
  const s = { now, phase: r.phase, server: r.server, ball, flight, bodies, mem: g?.mem ?? {} };
  if (g) {
    const plan = volleyPlan(s);
    g.mem = plan.mem;
    g.taker = plan.taker;
    s.mem = plan.mem;
    for (const m of g.men) {
      const o = plan.orders[m.id];
      const at = bodies.find((x) => x.id === m.id);
      const moving = move(m, at, o);
      setPose(m, !at.ground ? VPOSE.reach : o.pose === VPOSE.stand && moving ? VPOSE.run : o.pose);
    }
  }
  // --- a serve: whoever serves walks up to the ball, and it goes up
  if (r.phase === "serve") {
    const server = r.server === undefined ? bodies.filter((m) => m.human && m.side === r.serving).sort((a, b) => Math.hypot(a.x - ball.c.x, a.z - ball.c.z) - Math.hypot(b.x - ball.c.x, b.z - ball.c.z))[0] : bodies.find((m) => m.id === r.server);
    if (!server) return;
    const d2 = Math.hypot(server.x - ball.c.x, server.z - ball.c.z);
    if (d2 <= (server.human ? VB.tossNear : 0.6)) r.settle += 1;
    else r.settle = 0;
    if (r.settle >= (server.human ? 2 : 15)) {
      r.phase = "toss";
      r.tosser = server.id;
      r.hitAt = now;
      r.prev = ball.c;
      send(r.ball, { x: 0, y: VB.toss, z: 0 });
      sound("random.pop", r.ball.c, 0.5, 1.5);
    }
    return;
  }
  // --- a touch
  const hit = contactOf({ ...s, server: r.tosser });
  r.prev = ball.c;
  if (!hit) return;
  const m = bodies.find((x) => x.id === hit.id);
  let h;
  if (m.human) {
    let dir;
    try {
      dir = m.player.getViewDirection();
    } catch {
      return;
    }
    h = playerHit(s, m, hit.kind, dir, hit.off);
  } else h = athleteHit(s, m, hit.kind);
  Object.assign(r, afterTouch(r, m, now, r.phase === "toss"));
  r.phase = "live";
  r.count += 1;
  r.lastKind = h.kind;
  r.lastUp = m.up;
  send(r.ball, h.v);
  const [id, pitch] = TOUCH_SOUND[h.kind] ?? TOUCH_SOUND.bump;
  sound(id, r.ball.c, 0.8, pitch);
}

// ---------------------------------------------------------------------------------------------------------------
// The scorer's table.

/** The lectern on the boardwalk is the scorer's table (main.js asks before anything else uses the block). */
export function volleyUseBefore(e) {
  const b = e.block;
  if (b?.typeId !== "minecraft:lectern" || b.dimension.id !== SPORTS) return false;
  const t = W(COVE.table);
  if (b.x !== t.x || b.y !== t.y || b.z !== t.z) return false;
  if (!e.isFirstEvent) return true;
  const player = e.player;
  system.run(() => scorerMenu(player).catch((error) => reportError("cove table", error)));
  return true;
}

const HOW = [
  "Two against two: you and your partner in yellow on this side of the net, the other two beyond it. A point is won when the ball comes down on the other side's sand inside the lines, or when they send it out or into the net. First to seven, two ahead.",
  "Nobody holds the ball. Be where it comes down and it is played for you: the green sparks on the sand show the spot.",
  "On the sand you pass. Your side's first touch goes up toward the net, the second is set high beside the net, and the third must go over. Nobody may touch it twice running, so you and your partner take turns.",
  "In the air you hit. Jump to meet the ball and it is sent hard over the net: the higher you meet it and the nearer the net, the harder and steeper it goes.",
  "A ball you send over goes where you look: left and right as you face, deep when you look level, short when you look down. Look past the lines and it goes out.",
  "To serve, walk up to the ball on the yellow mark behind your end line. It is tossed up: meet it as it comes down, on the sand for a soft serve or in the air for a hard one.",
  "When one of them is about to hit, it turns to look at the spot it has chosen. Read that, and be there.",
].join("\n\n");

async function scorerMenu(player) {
  const rec = record();
  const open = openSquads(rec.won);
  const body = [];
  if (game) body.push(game.player === player.id ? `§7Your game against ${game.tier.squad} is under way.` : "§7A game is under way.");
  else body.push("§7You and a partner against two. First to seven points, two ahead.");
  for (const t of SQUADS) {
    const won = rec.won.includes(t.id);
    body.push(open.includes(t) ? `§f${cap(t.squad)}§7: ${won ? `beaten (${t.medal} trophy)` : "not beaten yet"}` : `§8${cap(t.squad)}: beat ${SQUADS[SQUADS.indexOf(t) - 1].squad} first`);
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
        if (!inCove(P(player.location))) return;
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
  const best = bestSquad(record().won);
  if (!best) {
    trophyDue = false;
    return;
  }
  try {
    const d = sportsDimension();
    const s = hubSigns().find((x) => x.game === "volleyball");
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
    reportError("volleyball trophy", error);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The cove's clocks.

/** Twice a second: who is in the cove, and whether its ball and its game still make sense. */
export function tickCove() {
  const d = sportsDimension();
  let here = [];
  try {
    if (d) here = d.getPlayers().filter((p) => inCove(P(p.location)));
  } catch {
    here = [];
  }
  near = here;
  if (trophyDue && d && d.getPlayers().length) setTrophy();
  if (!here.length) {
    if (active) {
      active = false;
      if (game) stop("§7You left the Cove: the game is called off.");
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
  if (!rally && (!game || game.phase !== "over")) layBall("home", game ? game.player : undefined);
  if (!game) for (const p of here) say(p, "§7The Cove: volleyball. Use the lectern on the boardwalk to start a game, or walk up to the ball on the sand to hit it about.", "cove", 6000);
}

/** Every tick while someone is in the cove: the ball and the game. */
export function tickVolley() {
  if (!active) return;
  if (game?.phase === "over") tickOver();
  else if (rally) tickRally();
}

/** For the bench: what the cove thinks. */
export function volleyDebug() {
  const r = rally;
  return {
    active,
    near: near.length,
    rally: r ? { phase: r.phase, serving: r.serving, server: r.server, side: r.side, touches: r.touches, last: r.last, lastSide: r.lastSide, count: r.count, lastKind: r.lastKind, lastUp: r.lastUp, c: r.ball?.e?.isValid ? P(r.ball.c) : undefined, v: r.ball?.asked, hitAt: r.hitAt } : undefined,
    game: game
      ? {
          tier: game.tier.id,
          you: game.you,
          them: game.them,
          phase: game.phase,
          men: game.men.map((m) => ({ id: m.id, at: m.e?.isValid ? P(m.e.location) : undefined, pose: m.pose, ground: m.e?.isValid ? m.e.isOnGround : undefined, yaw: m.yaw })),
          aim: game.mem?.aim,
          taker: game.taker,
          player: game.player,
        }
      : undefined,
    won: record().won,
    board,
  };
}

/** For the bench: start a game without the form, and hand over internals. */
export const benchVolley = { start: (player, id) => start(player, squadById(id)), stop: () => stop() };
