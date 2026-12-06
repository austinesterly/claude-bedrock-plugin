// Capture the flag in the game (0.1.411; the plan and the rules are sports/flagRules.js). The Vale stands at the end of
// the clubhouse's purple tunnel: a wooded valley with a fort at each end and a shining brook across its middle. The
// lectern by the way in starts a game: the player and a keeper against a band of three. Take their gold flag from the
// far fort and bring it home; on their side of the brook they can tag you, on yours you can tag them.
import { world, system, BlockPermutation, ListBlockVolume } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { BALANCE } from "../data/balance.js";
import { db } from "../persistence/db.js";
import { log, reportError } from "../core/log.js";
import { message } from "../platform/mc.js";
import { addSite, sportsDimension } from "./hub.js";
import { SPORTS, hubSigns } from "./hubRules.js";
import { sound, sayOnce } from "./kit.js";
import { restBall, carryBall, dropBall } from "./ball.js";
import { BALL } from "./ballRules.js";
import { steer, yawTo, turnTo } from "./athleteRules.js";
import { VALE, VALE_V, CTF, BANDS, POSTS, STAND, FPOSE, valeArea, valeBatches, valeClears, valeRows, valeBoardChanges, valeGrid, route, inVale, sideOf, openBands, bestBand, bandById, flagPlan, tagsOf, ahead2 } from "./flagRules.js";

const COL = "sports";
const KEY = "flag";
const ATHLETE = "zoocraft:athlete";
const BAND = 4; // the kits (the athlete's zoocraft:team): the band in gold, the player's keeper in purple
const KEEPER = 5;
const O = () => BALANCE.sports.origin;
const W = (p) => ({ x: O().x + p.x, y: O().y + (p.y ?? 0), z: O().z + p.z }); // a point of the plan, in the world
const P = (l) => ({ x: l.x - O().x, y: l.y - O().y, z: l.z - O().z }); // a point of the world, in the plan
const flatDist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const record = () => db.get(COL, KEY) ?? { id: KEY, won: [] };
const cap = (s) => `${s.charAt(0).toUpperCase()}${s.slice(1)}`;
const DRAG = { floor: 0.546, air: 0.91 }; // of a body's sideways speed kept from one tick to the next (measured: basketball.js)
const MID = { x: (VALE.box.x0 + VALE.box.x1) / 2, y: 0, z: (VALE.box.z0 + VALE.box.z1) / 2 };
const CARRY = 2.35; // how far over a carrier's feet a flag's foot rides
const ON_STAND = 1; // a stand's top

let active = false; // someone is in the Vale
let near = []; // the players in it (refreshed twice a second)
let game; // the game under way, or undefined
let board; // the picture the board shows
let trophyDue = true; // the plinth in the clubhouse may not show the best trophy yet
const flags = { home: undefined, away: undefined }; // the two flags' bodies
const told = new Map();
const say = (player, text, key, every) => sayOnce(told, player, text, key, every);

const court = { rims: [], on: onFlag };

// ---------------------------------------------------------------------------------------------------------------
// The Vale, built with the clubhouse.

function afterBuilt(d, at) {
  try {
    const block = d.getBlock(at(VALE.sign));
    block?.setPermutation(BlockPermutation.resolve("minecraft:standing_sign", { ground_sign_direction: VALE.sign.turn }));
    const sign = block?.getComponent("minecraft:sign");
    sign?.setText("Scorer's table\nUse the lectern\nto start a game");
    sign?.setWaxed(true);
  } catch (error) {
    reportError("vale sign", error);
  }
  board = undefined;
  trophyDue = true;
}

/** The Vale joins the clubhouse's plans (main.js, once at start). */
export function wireFlag() {
  addSite({ key: "vale", v: VALE_V, area: valeArea, batches: valeBatches, clears: valeClears, after: afterBuilt });
}

// ---------------------------------------------------------------------------------------------------------------
// The flags: each a body that rests on its stand, or rides over whoever carries it.

function playerOf(id) {
  return near.find((p) => p.id === id && p.isValid && p.dimension.id === SPORTS);
}

function onFlag(b, what) {
  if (what !== "lost") return;
  for (const side of ["home", "away"]) if (flags[side] === b) flags[side] = undefined;
}

/** A flag put down at a point of the plan (its foot). */
function putFlag(side, foot) {
  const d = sportsDimension();
  if (!d) return;
  if (flags[side]) dropBall(flags[side]);
  flags[side] = restBall(d, side === "home" ? "flag" : "flag_away", W({ x: foot.x, y: foot.y + BALL.radius, z: foot.z }), court, { side });
}

const onStand = (side) => ({ x: STAND[side].x, y: ON_STAND, z: STAND[side].z });

/** A flag back on its stand. */
function homeFlag(side) {
  putFlag(side, onStand(side));
  if (game) game.flags[side] = undefined;
}

/** A carried flag's move this tick: over its carrier (a place in the world), turned as they are. */
function rideFlag(side, loc, yaw) {
  const b = flags[side];
  const c = { x: loc.x, y: loc.y + CARRY + BALL.radius, z: loc.z };
  let ok = false;
  try {
    ok = b ? carryBall(b, c, yaw) : false;
  } catch {
    ok = false;
  }
  if (!ok) putFlag(side, P({ x: loc.x, y: loc.y + CARRY, z: loc.z }));
}

function removeFlags() {
  for (const side of ["home", "away"]) {
    if (flags[side]) dropBall(flags[side]);
    flags[side] = undefined;
  }
}

function draw() {
  const d = sportsDimension();
  if (!d) return;
  const rows = game ? valeRows(game.you, game.them, Math.max(0, game.t)) : valeRows(0, 0).map((r) => r.replace(/[hac]/g, "."));
  try {
    for (const c of valeBoardChanges(board, rows)) d.fillBlocks(new ListBlockVolume(c.cells.map(W)), c.id);
    board = rows;
  } catch (error) {
    reportError("vale board", error);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The athletes: the band of three, and the player's keeper.

function spawnAthlete(at, team, face) {
  const d = sportsDimension();
  const e = d.spawnEntity(ATHLETE, W({ x: at.x, y: 0, z: at.z }));
  const yaw = yawTo(at, face);
  e.setRotation({ x: 0, y: yaw });
  try {
    e.setProperty("zoocraft:team", team);
  } catch (error) {
    reportError("flag kit", error);
  }
  return { e, v: { x: 0, z: 0 }, yaw, pose: -1, out: false, has: false, way: undefined, wayAt: -99 };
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

function everyone() {
  return game ? [...game.men, ...(game.keeper ? [game.keeper] : [])] : [];
}

function removeAthletes() {
  for (const m of everyone()) {
    try {
      if (m.e?.isValid) m.e.remove();
    } catch {
      // gone
    }
  }
}

/** An athlete's move this tick: towards `go` (a point of the plan) by the way round whatever stands between. */
function move(m, n, at, go, speed, accel, face) {
  const now = system.currentTick;
  let aim;
  if (go) {
    if (!m.way || now - m.wayAt >= 4 || (now + n) % 4 === 0) {
      m.way = route(valeGrid(), at, go);
      m.wayAt = now;
    }
    aim = m.way;
    if (!aim.last) {
      // a corner to round, not a place to stop: keep the pace through it
      const d = flatDist(at, aim) || 1;
      aim = { x: at.x + ((aim.x - at.x) / d) * 3, z: at.z + ((aim.z - at.z) / d) * 3 };
    } else aim = go;
  }
  m.v = steer(m.v, at, aim, speed, accel);
  const gv = m.e.getVelocity();
  const kept = m.e.isOnGround ? DRAG.floor : DRAG.air;
  m.e.applyImpulse({ x: m.v.x - gv.x * kept, y: 0, z: m.v.z - gv.z * kept });
  const moving = Math.hypot(m.v.x, m.v.z) > 0.03;
  const want = moving ? yawTo({ x: 0, z: 0 }, m.v) : face ? yawTo({ x: 0, z: 0 }, face) : m.yaw;
  m.yaw = turnTo(m.yaw, want, 28);
  m.e.setRotation({ x: 0, y: m.yaw });
  return moving;
}

// Athletes and flags left by a game that ended without its script (the world was closed mid-game).
function sweep() {
  try {
    const d = sportsDimension();
    const at = W(MID);
    const mine = new Set(everyone().map((m) => m.e?.id));
    const own = new Set([flags.home?.id, flags.away?.id]);
    // only the Vale's own: other halls stand near
    for (const e of d.getEntities({ type: ATHLETE, location: at, maxDistance: 45 })) if (!mine.has(e.id) && inVale(P(e.location))) e.remove();
    for (const e of d.getEntities({ type: "zoocraft:ball", location: at, maxDistance: 45 })) if (!own.has(e.id) && inVale(P(e.location))) e.remove();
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
  sweep();
  game = { tier, player: player.id, you: 0, them: 0, t: CTF.clock, phase: "count", count: CTF.count, extra: false, away: 0, men: [], keeper: undefined, flags: { home: undefined, away: undefined }, mem: {}, trail: [], pOut: false, over: 0, won: undefined };
  try {
    game.men = [POSTS.guard, POSTS.rover, POSTS.runner].map((at) => spawnAthlete(at, BAND, STAND.home));
    game.keeper = spawnAthlete(POSTS.keeper, KEEPER, STAND.away);
  } catch (error) {
    reportError("flag band", error);
    removeAthletes();
    game = undefined;
    return;
  }
  homeFlag("home");
  homeFlag("away");
  draw();
  message(player, `§6Capture the flag against ${tier.squad}. §fTake their gold flag from the far fort and bring it home to your purple one: ${CTF.need} captures wins. Across the brook they tag you with a lunge: they crouch first, so step off their line. On your side, touch them to tag them.`);
  log(`flag: ${tier.id} started`);
}

function finish(who) {
  const g = game;
  if (!g || g.phase === "over") return;
  const player = playerOf(g.player);
  g.phase = "over";
  g.over = 100;
  g.won = who;
  homeFlag("home");
  homeFlag("away");
  if (player) calm(player);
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
      const next = BANDS[BANDS.indexOf(tier) + 1];
      message(player, `§6You win, ${g.you} to ${g.them}!${first ? ` §fA ${tier.medal} trophy stands on the Capture the Flag plinth in the clubhouse.${next ? ` ${cap(next.squad)} will play you now.` : " There is nobody left to beat."}` : ""}`);
      sound("random.levelup", player.location, 0.8, 1);
    }
  } else if (player) {
    if (who === "away") message(player, `§7${cap(tier.squad)} win, ${g.them} to ${g.you}. The scorer's table will start another.`);
    else message(player, `§7Nobody could win it: ${g.you} each. The scorer's table will start another.`);
  }
  log(`flag: ${tier.id} ended ${who} ${g.you}-${g.them}`);
}

function stop(why) {
  if (!game) return;
  const player = playerOf(game.player) ?? world.getAllPlayers().find((p) => p.id === game.player);
  if (player) calm(player);
  if (player && why) message(player, why);
  removeAthletes();
  game = undefined;
  homeFlag("home");
  homeFlag("away");
  draw();
}

/** A flag weighs on whoever carries it: the player with one runs a little slower. */
function weigh(player) {
  try {
    player.addEffect("slowness", 25, { amplifier: 0, showParticles: false });
  } catch {
    // none
  }
}

function calm(player) {
  try {
    player.removeEffect("slowness");
  } catch {
    // none
  }
}

function score(side, player) {
  const g = game;
  if (side === "home") g.you += 1;
  else g.them += 1;
  draw();
  if (player) sound(side === "home" ? "random.levelup" : "note.bass", player.location, 0.8, side === "home" ? 1.3 : 0.6);
  if (g.extra || g.you >= CTF.need || g.them >= CTF.need) finish(side);
}

function tickGame() {
  const g = game;
  const d = sportsDimension();
  if (!d) return;
  const now = system.currentTick;
  const player = playerOf(g.player);
  if (g.phase === "over") {
    for (const [n, m] of everyone().entries()) {
      if (!m.e?.isValid) continue;
      move(m, n, P(m.e.location), undefined, 0.1, 0.05);
      const band = n < g.men.length;
      setPose(m, (g.won === "away") === band && g.won !== "draw" ? FPOSE.cheer : FPOSE.stand);
    }
    if (--g.over <= 0) stop();
    return;
  }
  if (!player || everyone().some((m) => !m.e?.isValid)) {
    stop(player ? "§7The game is called off." : undefined);
    return;
  }
  const at = P(player.location);
  // walked off: the game is called
  if (inVale(at)) g.away = 0;
  else if (++g.away > 100) {
    stop("§7You left the Vale: the game is called off.");
    return;
  }
  if (now % 40 === 0) {
    try {
      player.addEffect("saturation", 60, { showParticles: false });
    } catch {
      // none
    }
  }
  if (g.phase === "count") {
    for (const [n, m] of everyone().entries()) {
      move(m, n, P(m.e.location), undefined, 0.1, 0.05);
      setPose(m, FPOSE.stand);
    }
    if (g.count % 20 === 0 && g.count > 0) sound("note.pling", player.location, 0.7, 0.8);
    if (--g.count <= 0) {
      g.phase = "play";
      sound("note.pling", player.location, 0.9, 1.6);
      message(player, "§6Go!");
    }
    return;
  }
  // --- the clock
  g.t -= 1;
  if (g.t % 20 === 0) draw();
  if (g.t <= 0 && !g.extra) {
    const lead = ahead2(g.you, g.them);
    if (lead) {
      finish(lead);
      return;
    }
    g.extra = true;
    g.t = CTF.extra;
    message(player, `§6Time, and level at ${g.you}: §fthe next capture wins.`);
  } else if (g.t <= 0) {
    finish("draw");
    return;
  }
  // --- what everybody wants
  const pv = player.getVelocity();
  g.trail.push({ x: at.x, z: at.z });
  if (g.trail.length > 24) g.trail.shift();
  const seen = g.trail[Math.max(0, g.trail.length - 1 - g.tier.react)];
  const men = g.men.map((m) => {
    const l = P(m.e.location);
    return { x: l.x, z: l.z, vx: m.v.x, vz: m.v.z, out: m.out, has: m.has };
  });
  const kl = P(g.keeper.e.location);
  const s = { now, men, keeper: { x: kl.x, z: kl.z }, player: { x: at.x, z: at.z, vx: pv.x, vz: pv.z, out: g.pOut, has: g.flags.away === "player" }, seen, flags: { home: g.flags.home === undefined, away: g.flags.away === undefined }, mem: g.mem };
  const plan = flagPlan(s, g.tier);
  g.mem = plan.mem;
  const act = (m, n, at, o, accel) => {
    const moving = move(m, n, at, o.go, o.speed, o.accel ?? accel, o.face);
    // a lunge is seen and heard: the crouch, then the rush
    if (o.state !== m.state) {
      if (o.state === "tell") sound("mob.horse.leather", m.e.location, 0.8, 0.7);
      else if (o.state === "dash") sound("mob.bat.takeoff", m.e.location, 0.5, 1.3);
      m.state = o.state;
    }
    setPose(m, m.out ? FPOSE.reach : o.state === "tell" ? FPOSE.ready : moving ? FPOSE.run : FPOSE.stand);
  };
  g.men.forEach((m, n) => act(m, n, men[n], plan.orders[n], g.tier.accel));
  act(g.keeper, 3, s.keeper, plan.keeper, CTF.keeper.accel);
  // --- tags
  const tags = tagsOf(s);
  if (tags.player) {
    const had = g.flags.away === "player";
    g.pOut = true;
    if (had) {
      homeFlag("away");
      calm(player);
    }
    sound("note.bass", player.location, 0.9, 0.6);
    message(player, `§cTagged! §f${had ? "Their flag goes back. " : ""}Touch your own fort to get back in.`);
  }
  for (const t of tags.men) {
    const m = g.men[t.n];
    const had = m.has;
    m.out = true;
    m.has = false;
    if (had) homeFlag("home");
    sound("random.pop", m.e.location, 0.9, 0.7);
    if (t.by === "player") message(player, had ? "§aTagged! §fYour flag is back on its stand." : "§aTagged! §fThat one must run home.");
    else if (had) message(player, "§aYour keeper tagged the runner: §fyour flag is back on its stand.");
  }
  // --- back in, at one's own fort
  if (g.pOut && flatDist(at, STAND.home) <= CTF.back) {
    g.pOut = false;
    sound("random.orb", player.location, 0.7, 1.2);
    message(player, "§aYou are back in.");
  }
  g.men.forEach((m, n) => {
    if (m.out && flatDist(men[n], STAND.away) <= CTF.back) m.out = false;
  });
  // --- flags taken
  if (!g.pOut && g.flags.away === undefined && flatDist(at, STAND.away) <= CTF.grab) {
    g.flags.away = "player";
    sound("random.orb", player.location, 0.9, 0.8);
    message(player, "§6You have their flag! §fRun it home.");
  }
  g.men.forEach((m, n) => {
    if (n === 0 || m.out || m.has || g.flags.home !== undefined || flatDist(men[n], STAND.home) > CTF.grab) return;
    m.has = true;
    g.flags.home = n;
    sound("note.bassattack", player.location, 0.9, 0.7);
    message(player, "§cThey have your flag! §fTag the runner before the brook.");
  });
  // --- flags carried, and brought home
  if (g.flags.away === "player") {
    if (now % 10 === 0) weigh(player);
    rideFlag("away", player.location, player.getRotation().y);
    if (flatDist(at, STAND.home) <= CTF.score) {
      homeFlag("away");
      calm(player);
      message(player, `§6Captured! §f${g.you + 1} to ${g.them}.`);
      score("home", player);
      if (game !== g || g.phase !== "play") return;
    }
  }
  if (g.flags.home !== undefined) {
    const n = g.flags.home;
    const m = g.men[n];
    rideFlag("home", m.e.location, m.yaw);
    if (flatDist(men[n], STAND.away) <= CTF.score) {
      m.has = false;
      homeFlag("home");
      message(player, `§cThey captured your flag. §f${g.you} to ${g.them + 1}.`);
      score("away", player);
    }
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The scorer's table.

/** The lectern by the way in is the scorer's table (main.js asks before anything else uses the block). */
export function flagUseBefore(e) {
  const b = e.block;
  if (b?.typeId !== "minecraft:lectern" || b.dimension.id !== SPORTS) return false;
  const t = W(VALE.table);
  if (b.x !== t.x || b.y !== t.y || b.z !== t.z) return false;
  if (!e.isFirstEvent) return true;
  const player = e.player;
  system.run(() => scorerMenu(player).catch((error) => reportError("vale table", error)));
  return true;
}

const HOW = [
  "Two forts, two flags. Yours is the purple one by the way in; theirs is the gold one at the far end of the valley.",
  "Walk up to their flag to take it, and carry it back to your own fort: that is a capture. Three captures wins, or the most when five minutes are up.",
  "The brook across the middle is the line. On their side of it their guard and their rover can tag you: you drop their flag, and must touch your own fort before you can do anything more.",
  "None of them can outrun you, so they tag only by a lunge. One who means to crouches first, facing the line it will take, then rushes straight down it and cannot turn. Step off that line as it crouches and it goes by. Walking or standing they cannot tag you at all, and for a moment after a lunge they stand out of breath: that is when to go past.",
  "On your side it is the other way round, and easier: touch one of them and they must run home, and your flag goes back to its stand if they had it. Nobody is tagged on the brook itself.",
  "A flag is heavy: you run a little slower with it. They cannot jump, so the hay walls are yours to leap and theirs to go round.",
  "Your keeper in purple guards your flag while you are away the same way, and does not always catch them.",
].join("\n\n");

async function scorerMenu(player) {
  const rec = record();
  const open = openBands(rec.won);
  const body = [];
  if (game) body.push(game.player === player.id ? `§7Your game against ${game.tier.squad} is under way.` : "§7A game is under way.");
  else body.push("§7You and a keeper against a band of three. Take their flag home three times.");
  for (const t of BANDS) {
    const won = rec.won.includes(t.id);
    body.push(open.includes(t) ? `§f${cap(t.squad)}§7: ${won ? `beaten (${t.medal} trophy)` : "not beaten yet"}` : `§8${cap(t.squad)}: beat ${BANDS[BANDS.indexOf(t) - 1].squad} first`);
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
        if (!inVale(P(player.location))) return;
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
  const best = bestBand(record().won);
  if (!best) {
    trophyDue = false;
    return;
  }
  try {
    const d = sportsDimension();
    const s = hubSigns().find((x) => x.game === "flag");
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
    reportError("flag trophy", error);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The Vale's clocks.

/** Twice a second: who is in the Vale, and whether its flags and its game still make sense. */
export function tickVale() {
  const d = sportsDimension();
  let here = [];
  try {
    if (d) here = d.getPlayers().filter((p) => inVale(P(p.location)));
  } catch {
    here = [];
  }
  near = here;
  if (trophyDue && d && d.getPlayers().length) setTrophy();
  if (!here.length) {
    if (active) {
      active = false;
      if (game) stop("§7You left the Vale: the game is called off.");
      removeFlags();
      sweep();
    }
    return;
  }
  if (!active) {
    active = true;
    sweep();
    draw();
  }
  // a flag that is gone (its ground was not loaded, or something took it) stands again
  for (const side of ["home", "away"]) {
    if (flags[side] && !flags[side].e.isValid) flags[side] = undefined;
    if (!flags[side] && (!game || game.flags[side] === undefined)) putFlag(side, onStand(side));
  }
  if (!game) for (const p of here) say(p, "§7The Vale: capture the flag. Use the lectern by the way in to start a game.", "vale", 6000);
}

/** Every tick while someone is in the Vale: the game. */
export function tickFlag() {
  if (!active || !game) return;
  tickGame();
}

/** For the bench: what the Vale thinks. */
export function flagDebug() {
  return {
    active,
    near: near.length,
    flags: { home: flags.home ? { c: flags.home.c } : undefined, away: flags.away ? { c: flags.away.c } : undefined },
    game: game
      ? {
          tier: game.tier.id,
          you: game.you,
          them: game.them,
          phase: game.phase,
          t: game.t,
          extra: game.extra,
          pOut: game.pOut,
          flags: game.flags,
          men: game.men.map((m) => ({ at: m.e?.isValid ? m.e.location : undefined, out: m.out, has: m.has, pose: m.pose, state: m.state, ground: m.e?.isValid ? m.e.isOnGround : undefined })),
          keeper: game.keeper?.e?.isValid ? game.keeper.e.location : undefined,
          mem: game.mem,
        }
      : undefined,
    won: record().won,
    board,
  };
}

/** For the bench: start a game without the form, and hand over internals. */
export const benchFlag = { start: (player, id) => start(player, bandById(id)), stop: () => stop() };
