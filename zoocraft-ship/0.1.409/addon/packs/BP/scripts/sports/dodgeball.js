// Dodgeball in the game (0.1.409; the plan and the rules are sports/dodgeballRules.js). The Crucible stands at the end
// of the clubhouse's red tunnel: a glass court over lava. With nobody at the scorer's table it is a court to throw
// around on: walk into a ball to pick it up, use it to throw it where you look. The lectern by the gate starts a game
// against a squad of three: hit them all before they hit you three times.
import { world, system, BlockPermutation, ListBlockVolume } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { BALANCE } from "../data/balance.js";
import { db } from "../persistence/db.js";
import { log, reportError } from "../core/log.js";
import { message } from "../platform/mc.js";
import { addSite, sportsDimension } from "./hub.js";
import { SPORTS, hubSigns } from "./hubRules.js";
import { onBallUse, ballSlot, takeBall, handBall, sound, sayOnce } from "./kit.js";
import { throwBall, send, dropBall } from "./ball.js";
import { BALL, BALLS, throwAlong, lobIn, capped, yawOff } from "./ballRules.js";
import { steer, yawTo, turnTo } from "./athleteRules.js";
import { PIT, PIT_V, DODGE_ITEM, DODGE, SQUADS, START, AWAY_BOX, DPOSE, pitArea, pitBatches, pitClears, pitRows, pitBoardChanges, inCourt, inPit, intoCourt, openSquads, bestSquad, squadById, ahead, strikes, dodgerThink, aimAt } from "./dodgeballRules.js";

const COL = "sports";
const KEY = "dodgeball";
const ATHLETE = "zoocraft:athlete";
const TEAM = 1; // the squad's kit (the athlete's zoocraft:team)
const K = { ...BALL, ...BALLS.dodgeball };
const O = () => BALANCE.sports.origin;
const W = (p) => ({ x: O().x + p.x, y: O().y + p.y, z: O().z + p.z }); // a point of the plan, in the world
const P = (l) => ({ x: l.x - O().x, y: l.y - O().y, z: l.z - O().z }); // a point of the world, in the plan
const flatDist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const record = () => db.get(COL, KEY) ?? { id: KEY, won: [] };
const floorY = () => O().y;

let active = false; // someone is in the Crucible
let near = []; // the players in it (refreshed twice a second)
const loose = new Map(); // ball id -> ball: the balls not in anyone's hands
const hands = new Set(); // ids of the players holding a ball
let game; // the game under way, or undefined
let board; // the picture the board shows
let trophyDue = true; // the plinth in the clubhouse may not show the best trophy yet
const told = new Map();
const carriers = new Set(); // ids of players handed a ball this session

const court = { rims: [], on: onBall };
const say = (player, text, key, every) => sayOnce(told, player, text, key, every);

// ---------------------------------------------------------------------------------------------------------------
// The Crucible, built with the clubhouse.

function afterBuilt(d, at) {
  try {
    const block = d.getBlock(at(PIT.sign));
    block?.setPermutation(BlockPermutation.resolve("minecraft:standing_sign", { ground_sign_direction: PIT.sign.turn }));
    const sign = block?.getComponent("minecraft:sign");
    sign?.setText("Scorer's table\nUse the lectern\nto start a game");
    sign?.setWaxed(true);
  } catch (error) {
    reportError("crucible sign", error);
  }
  board = undefined;
  trophyDue = true;
}

/** The Crucible joins the clubhouse's plans (main.js, once at start). */
export function wireDodgeball() {
  addSite({ key: "pit", v: PIT_V, area: pitArea, batches: pitBatches, clears: pitClears, after: afterBuilt });
  onBallUse(DODGE_ITEM, letFly);
  // a ball carried out of the world with its game (the world was closed with it in hand) is nothing when they come back
  world.afterEvents.playerSpawn.subscribe((e) => {
    try {
      if (e.initialSpawn && !hands.has(e.player.id)) takeBall(e.player, DODGE_ITEM);
    } catch (error) {
      reportError("dodgeball spawn", error);
    }
  });
}

// ---------------------------------------------------------------------------------------------------------------
// The balls.

function playerOf(id) {
  return near.find((p) => p.id === id && p.isValid && p.dimension.id === SPORTS);
}

/** A ball put into play at a point of the world. */
function ballFrom(c, v, meta = {}) {
  const d = sportsDimension();
  if (!d) return undefined;
  const b = throwBall(d, "dodgeball", c, v, court, meta);
  if (b) loose.set(b.id, b);
  return b;
}

/** A ball laid down, still, at a point of the plan. */
function layBall(at) {
  return ballFrom(W({ x: at.x, y: (at.y ?? 0) + K.radius + 0.02, z: at.z }), { x: 0, y: 0, z: 0 }, {});
}

function removeBall(b) {
  loose.delete(b.id);
  dropBall(b);
}

function clearBalls() {
  for (const b of [...loose.values()]) removeBall(b);
  for (const id of [...hands]) {
    const p = world.getAllPlayers().find((x) => x.id === id);
    if (p) takeBall(p, DODGE_ITEM);
  }
  hands.clear();
}

function held() {
  let n = hands.size;
  for (const r of game?.squad ?? []) if (r.alive && r.has) n++;
  return n;
}

/** Five balls, always: one that is lost is put back, on the half with fewer in a game. */
function topUp() {
  let guard = 0;
  while (loose.size + held() < DODGE.balls && guard++ < DODGE.balls) {
    let spot;
    if (game && game.phase !== "wait" && game.phase !== "tip") {
      let home = hands.size;
      let away = held() - hands.size;
      for (const b of loose.values()) {
        if (P(b.c).x >= PIT.line) home++;
        else away++;
      }
      spot = { x: home <= away ? PIT.court.x1 - 2.5 : PIT.court.x0 + 3.5, y: 0, z: PIT.mid.z + (Math.random() - 0.5) * 8 };
    } else {
      spot = START.balls.find((s) => ![...loose.values()].some((b) => flatDist(P(b.c), s) < 0.8)) ?? START.balls[2];
    }
    if (!layBall(spot)) break;
  }
}

function onBall(b, what, data) {
  if (what === "lost") {
    loose.delete(b.id);
    return;
  }
  if (what === "floor" || what === "wall" || what === "roof" || what === "land") {
    b.meta.live = false; // it has touched something: it can hit nobody now
    if (what !== "land") sound("note.bd", b.c, Math.min(0.7, 0.15 + (data?.speed ?? 0)), 1.6);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// A throw: the ball's use in a hand (sports/kit.js calls this on the next tick).

function letFly(player) {
  if (!player.isValid || !hands.has(player.id)) {
    // a ball item with no ball behind it (the game was reloaded, or they carried it off): it is nothing
    takeBall(player, DODGE_ITEM);
    return;
  }
  const loc = player.location;
  hands.delete(player.id);
  takeBall(player, DODGE_ITEM);
  if (player.dimension.id !== SPORTS || !inCourt(P(loc), 0.3)) return;
  const dir = player.getViewDirection();
  const from = W(intoCourt(P({ x: loc.x + dir.x * 0.5, y: loc.y + 1.5 + dir.y * 0.3, z: loc.z + dir.z * 0.5 }), 0.3));
  const now = system.currentTick;
  const live = Boolean(game && game.player === player.id && (game.phase === "live" || game.phase === "sudden"));
  ballFrom(from, throwAlong(dir, DODGE.throw, DODGE.loft), { live, by: "home", thrower: player.id, prev: from, noPick: { id: player.id, until: now + DODGE.again } });
  sound("random.bow", from, 0.5, 0.9);
}

// ---------------------------------------------------------------------------------------------------------------
// The board.

function draw() {
  const d = sportsDimension();
  if (!d) return;
  const rows = game ? pitRows(game.lives, game.squad.filter((r) => r.alive).length, game.phase === "wait" ? DODGE.length : game.left) : pitRows(0, 0, undefined).map((r) => r.replace(/[ha]/g, "."));
  try {
    for (const c of pitBoardChanges(board, rows)) d.fillBlocks(new ListBlockVolume(c.cells.map(W)), c.id);
    board = rows;
  } catch (error) {
    reportError("crucible board", error);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The squad: three athletes, steered from here.

function spawnSquad(tier) {
  const d = sportsDimension();
  return START.squad.map((s, i) => {
    const e = d.spawnEntity(ATHLETE, W(s));
    e.nameTag = tier.name;
    e.setRotation({ x: 0, y: s.ry });
    try {
      e.setProperty("zoocraft:team", TEAM);
    } catch (error) {
      reportError("squad kit", error);
    }
    return { e, i, v: { x: 0, z: 0 }, yaw: s.ry, pose: -1, has: false, got: 0, mem: {}, lane: START.lanes[i], phase: i * 47, alive: true };
  });
}

function setPose(r, pose) {
  if (r.pose === pose) return;
  r.pose = pose;
  try {
    r.e.setProperty("zoocraft:pose", pose);
  } catch {
    // gone
  }
}

function setHas(r, has) {
  r.has = has;
  try {
    r.e.setProperty("zoocraft:ball", has ? 1 : 0);
  } catch {
    // gone
  }
}

function removeSquad() {
  for (const r of game?.squad ?? []) {
    try {
      if (r.e?.isValid) r.e.remove();
    } catch {
      // gone
    }
  }
}

// Athletes and balls left by a game that ended without its script (the world was closed mid-game).
function sweep() {
  try {
    const d = sportsDimension();
    const at = W({ x: PIT.mid.x, y: 0, z: PIT.mid.z });
    const mine = new Set((game?.squad ?? []).map((r) => r.e?.id));
    // only the Crucible's own: other halls stand near
    for (const e of d.getEntities({ type: ATHLETE, location: at, maxDistance: 40 })) if (!mine.has(e.id) && inPit(P(e.location))) e.remove();
    for (const e of d.getEntities({ type: "zoocraft:ball", location: at, maxDistance: 40 })) if (!loose.has(e.id) && inPit(P(e.location))) e.remove();
  } catch {
    // unloaded
  }
}

const DRAG = { floor: 0.546, air: 0.91 }; // of a body's sideways speed kept from one tick to the next (measured: basketball.js)

/** One of the squad put out: it falls, and the board shows one fewer. */
function putOut(r, why) {
  if (!r.alive) return;
  r.alive = false;
  const at = r.e.isValid ? r.e.location : undefined;
  if (r.has && at) {
    // the ball it held drops where it stood
    r.has = false;
    ballFrom({ x: at.x, y: at.y + 1, z: at.z }, { x: 0, y: 0.1, z: 0 }, {});
  }
  try {
    r.e.kill();
  } catch {
    try {
      r.e.remove();
    } catch {
      // gone
    }
  }
  if (at) sound("random.pop", at, 0.9, 0.7);
  const player = playerOf(game.player);
  const left = game.squad.filter((x) => x.alive).length;
  if (player) {
    message(player, `§6${why} §f${left === 0 ? "That is all of them." : left === 1 ? "One to go." : `${left} to go.`}`);
    sound("random.orb", player.location, 0.5, 1.2);
  }
  draw();
}

/** The player loses a life. */
function loseLife(player, why) {
  const now = system.currentTick;
  game.lives -= 1;
  game.safeUntil = now + DODGE.safe;
  sound("game.player.hurt", player.location, 0.8, 1);
  message(player, `§c${why} §f${game.lives === 0 ? "No lives left." : game.lives === 1 ? "One life left." : `${game.lives} lives left.`}`);
  draw();
}

function squadThrows(r, player) {
  const tier = game.tier;
  const at = r.e.location;
  const pl = player.location;
  const pv = player.getVelocity();
  const f = { x: pl.x - at.x, z: pl.z - at.z };
  const h = Math.hypot(f.x, f.z) || 1;
  const from = W(intoCourt(P({ x: at.x + (f.x / h) * 0.5, y: at.y + 1.7, z: at.z + (f.z / h) * 0.5 }), 0.3));
  const aim = aimAt(from, { x: pl.x, y: pl.y, z: pl.z, vx: pv.x, vz: pv.z }, tier);
  setHas(r, false);
  ballFrom(from, capped(lobIn(from, aim.to, aim.ticks, K), K.max), { live: true, by: "away", thrower: r.i, prev: from, noPick: { id: `r${r.i}`, until: system.currentTick + DODGE.again } });
  sound("random.bow", from, 0.5, 0.75);
}

function tickSquad(player) {
  const g = game;
  const tier = g.tier;
  const now = system.currentTick;
  const live = g.phase === "live" || g.phase === "sudden";
  const pl = player.location;
  const pv = player.getVelocity();
  const balls = [...loose.values()].map((b) => ({ id: b.id, x: b.c.x, y: b.c.y, z: b.c.z, vx: b.asleep ? 0 : b.asked.x, vy: b.asleep ? 0 : b.asked.y, vz: b.asleep ? 0 : b.asked.z, live: Boolean(b.meta.live), by: b.meta.by, noPick: b.meta.noPick }));
  const box = { x0: O().x + AWAY_BOX.x0, x1: O().x + AWAY_BOX.x1, z0: O().z + AWAY_BOX.z0, z1: O().z + AWAY_BOX.z1 };
  const winding = g.squad.some((r) => r.alive && r.mem.wind !== undefined);
  // whose throw it is: of those with a ball, whoever has held theirs longest
  let turn;
  for (const r of g.squad) {
    if (!r.alive || !r.has || !r.e.isValid) continue;
    if (!turn || r.got < turn.got) turn = r;
  }
  for (const r of g.squad) {
    if (!r.alive) continue;
    if (!r.e.isValid) {
      // lost with its chunk: it is out of the game without a word
      r.alive = false;
      draw();
      continue;
    }
    const at = r.e.location;
    const ground = r.e.isOnGround;
    let out;
    if (live) {
      const s = {
        now,
        me: { x: at.x, y: at.y, z: at.z },
        has: r.has,
        lane: O().z + r.lane,
        phase: r.phase,
        foe: { x: pl.x, y: pl.y, z: pl.z, vx: pv.x, vz: pv.z, has: hands.has(player.id) },
        balls: balls.filter((b) => !(b.noPick?.id === `r${r.i}` && now < b.noPick.until)),
        mates: g.squad.filter((m) => m !== r && m.alive && m.e.isValid).map((m) => ({ x: m.e.location.x, z: m.e.location.z, going: m.mem.going })),
        mayThrow: !winding && turn === r && now - g.lastWind >= tier.every,
        box,
        g: K.g,
        pick: DODGE.pick,
        reach: DODGE.reach,
        mem: r.mem,
      };
      const before = r.mem.wind;
      out = dodgerThink(s, tier);
      r.mem = out.mem;
      if (before === undefined && r.mem.wind !== undefined) g.lastWind = now;
    } else {
      // before the start, and after the end: at its mark
      const home = W(START.squad[r.i]);
      out = { go: flatDist(at, home) > 0.3 ? home : undefined, speed: tier.speed, accel: undefined, act: undefined, face: pl, pose: g.phase === "over" && g.won === "away" ? DPOSE.cheer : DPOSE.stand };
    }
    // its move: its own speed, leaned towards what it wants, asked of the game (measured: basketball.js)
    r.v = steer(r.v, at, out.go, out.speed, out.accel ?? tier.accel);
    const gv = r.e.getVelocity();
    const kept = ground ? DRAG.floor : DRAG.air;
    r.e.applyImpulse({ x: r.v.x - gv.x * kept, y: 0, z: r.v.z - gv.z * kept });
    const moving = Math.hypot(r.v.x, r.v.z) > 0.03;
    const want = out.face ? yawTo(at, out.face) : moving ? yawTo({ x: 0, z: 0 }, r.v) : r.yaw;
    r.yaw = turnTo(r.yaw, want, 28);
    r.e.setRotation({ x: 0, y: r.yaw });
    let pose = out.pose;
    if (pose === DPOSE.run && !moving) pose = DPOSE.stand;
    if (pose === DPOSE.carry && !moving) pose = DPOSE.ready;
    setPose(r, pose);
    if (out.act === "throw" && r.has) squadThrows(r, player);
    else if (out.act?.grab && !r.has) {
      const b = loose.get(out.act.grab);
      if (b && !b.meta.live) {
        removeBall(b);
        setHas(r, true);
        r.got = now;
        sound("random.pop", at, 0.4, 0.8);
      }
    }
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The game.

function start(player, tier) {
  if (game) return;
  const d = sportsDimension();
  if (!d) return;
  sweep();
  clearBalls();
  game = { tier, player: player.id, lives: DODGE.lives, left: DODGE.length, phase: "wait", t: 400, out: 0, over: 0, squad: [], lastWind: -1000, safeUntil: 0, sneak: { on: false, since: -1000 }, won: undefined };
  try {
    game.squad = spawnSquad(tier);
  } catch (error) {
    reportError("dodgeball squad", error);
    removeSquad();
    game = undefined;
    topUp();
    return;
  }
  for (const s of START.balls) layBall(s);
  draw();
  message(player, `§6Dodgeball against ${tier.squad}. §fStep onto your half of the glass, by the gate. Hit all three before they hit you three times. Never cross the red line.`);
  log(`dodgeball: ${tier.id} started`);
}

function finish(who) {
  const g = game;
  if (!g || g.phase === "over") return;
  const player = playerOf(g.player);
  g.phase = "over";
  g.t = 100;
  g.won = who;
  draw();
  sound("raid.horn", W({ x: PIT.mid.x, y: 3, z: PIT.mid.z }), 0.6, 1.2);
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
      message(player, `§6You win!${first ? ` §fA ${tier.medal} trophy stands on the dodgeball plinth in the clubhouse.${next ? ` ${next.squad.charAt(0).toUpperCase()}${next.squad.slice(1)} will play you now.` : " There is nobody left to beat."}` : ""}`);
      sound("random.levelup", player.location, 0.8, 1);
    }
  } else if (player) message(player, `§7${tier.squad.charAt(0).toUpperCase()}${tier.squad.slice(1)} win. The scorer's table will start another.`);
  log(`dodgeball: ${tier.id} ended ${who} lives ${g.lives} left ${g.squad.filter((r) => r.alive).length}`);
}

function stop(why) {
  if (!game) return;
  const player = playerOf(game.player) ?? world.getAllPlayers().find((p) => p.id === game.player);
  if (player && why) message(player, why);
  removeSquad();
  game = undefined;
  clearBalls();
  draw();
  topUp();
}

/** The balls in the air, against the bodies they may reach. */
function tickHits(player) {
  const g = game;
  const now = system.currentTick;
  for (const b of [...loose.values()]) {
    const prev = b.meta.prev ?? b.c;
    b.meta.prev = { ...b.c };
    if (!b.meta.live) continue;
    if (b.meta.by === "home") {
      for (const r of g.squad) {
        if (!r.alive || !r.e.isValid || !strikes(prev, b.c, r.e.location, DODGE.hit, DODGE.tall)) continue;
        if (!r.has && r.mem.wind === undefined && r.mem.threat?.id === b.id && r.mem.threat.noticed && Math.random() < g.tier.catches) {
          // it saw the ball all the way, and holds on to it
          removeBall(b);
          setHas(r, true);
          r.got = now;
          sound("random.pop", r.e.location, 0.8, 0.6);
          loseLife(player, "Caught! That costs you a life.");
        } else {
          b.meta.live = false;
          send(b, { x: -b.asked.x * 0.25, y: 0.22, z: -b.asked.z * 0.25 + (Math.random() - 0.5) * 0.1 });
          putOut(r, "Hit!");
        }
        break;
      }
    } else if (b.meta.by === "away" && now >= g.safeUntil) {
      const loc = player.location;
      if (!strikes(prev, b.c, loc, DODGE.hit, player.isSneaking ? DODGE.duck : DODGE.tall)) continue;
      // facing it: looking back along the way it came (by now the ball itself may be past their middle)
      const facing = Math.abs(yawOff(loc, player.getRotation().y, { x: loc.x - b.asked.x, z: loc.z - b.asked.z })) <= DODGE.catchCone;
      if (!hands.has(player.id) && g.sneak.on && now - g.sneak.since <= DODGE.catchFor && facing) {
        // crouched into it at the right moment, empty handed: a catch, and the thrower is out
        removeBall(b);
        if (handBall(player, DODGE_ITEM)) {
          hands.add(player.id);
          carriers.add(player.id);
        }
        g.safeUntil = now + 10;
        const thrower = g.squad[b.meta.thrower];
        if (thrower?.alive) putOut(thrower, "Caught!");
        else message(player, "§6Caught!");
      } else {
        b.meta.live = false;
        send(b, { x: -b.asked.x * 0.25, y: 0.22, z: -b.asked.z * 0.25 + (Math.random() - 0.5) * 0.1 });
        loseLife(player, "Hit!");
      }
    }
  }
}

function tickGame() {
  const g = game;
  const player = playerOf(g.player);
  const now = system.currentTick;
  if (g.phase === "over") {
    if (player && g.squad.some((r) => r.alive)) tickSquad(player);
    if (--g.t <= 0) stop();
    return;
  }
  if (!player) {
    stop();
    return;
  }
  const at = P(player.location);
  const onHalf = inCourt(at, 0.3) && at.x >= PIT.line - DODGE.cross;
  if (g.phase === "wait") {
    // nothing starts until the player stands on their half
    if (onHalf) {
      g.phase = "tip";
      g.t = DODGE.tip;
    } else if (--g.t <= 0) {
      stop("§7Nobody came onto the court: the game is called off.");
      return;
    }
  } else {
    // walked off: the game is called
    if (inCourt(at, 0.4)) g.out = 0;
    else if (++g.out > DODGE.away) {
      stop("§7You left the court: the game is called off.");
      return;
    }
  }
  if (g.phase === "tip") {
    if (g.t % 20 === 0 && g.t > 0) sound("note.pling", W({ x: PIT.mid.x, y: 2, z: PIT.mid.z }), 0.8, 1);
    if (--g.t <= 0) {
      g.phase = "live";
      sound("note.pling", W({ x: PIT.mid.x, y: 2, z: PIT.mid.z }), 1, 2);
    }
  }
  const live = g.phase === "live" || g.phase === "sudden";
  if (live) {
    // a crouch, timed: the start of each one is remembered
    const sneaking = player.isSneaking;
    if (sneaking && !g.sneak.on) g.sneak.since = now;
    g.sneak.on = sneaking;
    // over the red line
    if (inCourt(at, 0.4) && at.x < PIT.line - DODGE.cross) {
      if (g.over === 0) sound("note.bass", player.location, 0.8, 0.6);
      if (++g.over >= DODGE.over) {
        g.over = -40;
        loseLife(player, "Over the red line!");
      }
    } else if (g.over > 0) g.over = 0;
    else if (g.over < 0) g.over += 1;
    tickHits(player);
    if (g.phase === "live") {
      g.left -= 1;
      if (g.left % 20 === 0) draw();
      if (g.left <= 200 && g.left > 0 && g.left % 20 === 0) sound("note.hat", player.location, 0.5, g.left <= 60 ? 1.6 : 1);
    }
    const rivals = g.squad.filter((r) => r.alive).length;
    if (rivals === 0) finish("home");
    else if (g.lives <= 0) finish("away");
    else if (g.phase === "sudden" && ahead(g.lives, rivals) !== g.level) finish(ahead(g.lives, rivals));
    else if (g.phase === "live" && g.left <= 0) {
      const who = ahead(g.lives, rivals);
      if (who === "tie") {
        g.phase = "sudden";
        g.level = "tie";
        message(player, "§6Level at the buzzer. §fThe next hit wins.");
        sound("note.pling", W({ x: PIT.mid.x, y: 3, z: PIT.mid.z }), 1, 0.7);
      } else finish(who);
    }
  }
  if (game !== g) return;
  tickSquad(player);
  if (now % 40 === 0) {
    try {
      player.addEffect("saturation", 60, { showParticles: false });
    } catch {
      // none
    }
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The scorer's table.

/** A use on the Crucible's lectern opens the scorer's table (main.js, before the game's own use). */
export function dodgeUseBefore(e) {
  const b = e.block;
  if (b?.typeId !== "minecraft:lectern" || b.dimension.id !== SPORTS) return false;
  const t = W(PIT.table);
  if (b.x !== t.x || b.y !== t.y || b.z !== t.z) return false;
  if (!e.isFirstEvent) return true;
  const player = e.player;
  system.run(() => scorerMenu(player).catch((error) => reportError("crucible table", error)));
  return true;
}

const HOW = [
  "Walk into a ball to pick it up. Use it to throw it hard where you look.",
  "A thrown ball that reaches someone before it touches the floor or a wall is a hit. Hit all three of the squad and you win; they need to hit you three times.",
  "They cannot dodge while they are winding up to throw. That is the moment to hit them.",
  "Dodge by moving: they aim where you are going. Crouch to duck under a high one.",
  "To catch a ball, be empty handed, face it, and crouch just before it reaches you. A catch puts the thrower out.",
  "Each side keeps to its own half. Stay behind the middle of the red line, or it costs you a life.",
  "When the three minutes run out, whoever has more left wins: your lives against their players.",
].join("\n\n");

async function scorerMenu(player) {
  const rec = record();
  const open = openSquads(rec.won);
  const body = [];
  if (game) body.push(game.player === player.id ? `§7Your game against ${game.tier.squad} is under way.` : "§7A game is under way.");
  else body.push("§7You against a squad of three, three minutes. Your half is the one by the gate.");
  for (const t of SQUADS) {
    const won = rec.won.includes(t.id);
    const name = `${t.squad.charAt(0).toUpperCase()}${t.squad.slice(1)}`;
    body.push(open.includes(t) ? `§f${name}§7: ${won ? `beaten (${t.medal} trophy)` : "not beaten yet"}` : `§8${name}: beat ${SQUADS[SQUADS.indexOf(t) - 1].squad} first`);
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
        if (!inPit(P(player.location))) return;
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
    const s = hubSigns().find((x) => x.game === "dodgeball");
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
    reportError("dodgeball trophy", error);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The Crucible's clocks.

/** Twice a second: who is in the Crucible, and whether its balls and its game still make sense. */
export function tickPit() {
  const d = sportsDimension();
  let here = [];
  try {
    if (d) here = d.getPlayers().filter((p) => inPit(P(p.location)));
  } catch {
    here = [];
  }
  near = here;
  if (trophyDue && d && d.getPlayers().length) setTrophy();
  // a ball item anywhere but in its holder's hands is nothing
  for (const id of [...carriers]) {
    if (hands.has(id)) continue;
    const p = world.getAllPlayers().find((x) => x.id === id);
    if (p) takeBall(p, DODGE_ITEM);
    carriers.delete(id);
  }
  if (!here.length) {
    if (active) {
      active = false;
      if (game) stop();
      clearBalls();
      sweep();
    }
    return;
  }
  if (!active) {
    active = true;
    sweep();
    for (const p of here) takeBall(p, DODGE_ITEM);
    draw();
  }
  topUp();
}

/** Every tick while someone is in the Crucible: who holds what, the pick-ups, the game. */
export function tickDodgeball() {
  if (!active) return;
  const now = system.currentTick;
  // someone holding a ball still has it, and is still on the court
  for (const id of [...hands]) {
    const p = playerOf(id);
    if (p && ballSlot(p, DODGE_ITEM) >= 0 && inCourt(P(p.location), 0.5)) continue;
    if (p) takeBall(p, DODGE_ITEM);
    hands.delete(id);
  }
  // a ball out of the cage goes back in
  for (const b of [...loose.values()]) {
    const c = P(b.c);
    if (!inCourt(c, 0.2) || c.y < -1 || c.y > PIT.cage.top + 1) removeBall(b);
  }
  // picking a ball up: one lying or rolling, never one still on its way to somebody
  const playing = game && (game.phase === "live" || game.phase === "sudden");
  if (!game || playing) {
    for (const p of near) {
      if (!p.isValid || hands.has(p.id) || (game && p.id !== game.player)) continue;
      const l = p.location;
      if (!inCourt(P(l), 0.3)) continue;
      for (const b of loose.values()) {
        if (b.meta.live || flatDist(l, b.c) > DODGE.pick || b.c.y < l.y - 0.4 || b.c.y > l.y + DODGE.reach) continue;
        if (b.meta.noPick?.id === p.id && now < b.meta.noPick.until) continue;
        if (!handBall(p, DODGE_ITEM)) {
          say(p, "§7Your hands are full: there is no room in your pockets for what you are holding. Empty a slot to pick a ball up.", "full", 100);
          break;
        }
        removeBall(b);
        hands.add(p.id);
        carriers.add(p.id);
        sound("random.pop", l, 0.4, 1);
        say(p, "§7You have a ball. Use it to throw it where you look.", "how", 24000);
        break;
      }
    }
  }
  if (game) tickGame();
}

/** For the bench: what the Crucible thinks. */
export function dodgeballDebug() {
  return {
    active,
    near: near.length,
    balls: [...loose.values()].map((b) => ({ id: b.id, c: b.c, v: b.asleep ? { x: 0, y: 0, z: 0 } : b.asked, live: Boolean(b.meta.live), by: b.meta.by, asleep: b.asleep })),
    hands: [...hands],
    game: game
      ? { tier: game.tier.id, lives: game.lives, left: game.left, phase: game.phase, squad: game.squad.map((r) => ({ alive: r.alive, at: r.e?.isValid ? r.e.location : undefined, has: r.has, pose: r.pose, wind: r.mem.wind, threat: r.mem.threat })) }
      : undefined,
    won: record().won,
    board,
  };
}

/** For the bench: start a game without the form, and hand over internals. */
export const benchDodge = { start: (player, id) => start(player, squadById(id)), stop: () => stop(), layBall, court };
