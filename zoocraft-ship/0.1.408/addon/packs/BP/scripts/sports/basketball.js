// Basketball in the game (0.1.408; the plan and the rules are sports/basketballRules.js). The Lions' Den stands at the
// end of the clubhouse's orange tunnel. With nobody at the scorer's table it is a court to shoot around on: walk into
// the ball to pick it up, use it to throw it, and looking at a hoop the throw is a shot. The lectern by the gate starts
// a game of one on one against a rival, full court, two minutes on the scoreboards.
import { world, system, ItemStack, ItemLockMode, BlockPermutation, ListBlockVolume } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { BALANCE } from "../data/balance.js";
import { db } from "../persistence/db.js";
import { log, reportError } from "../core/log.js";
import { message } from "../platform/mc.js";
import { addSite, sportsDimension } from "./hub.js";
import { SPORTS, hubSigns } from "./hubRules.js";
import { throwBall, send, dropBall } from "./ball.js";
import { BALL, SHOT, releaseQuality, shotScatter, shotTarget, shotArc, yawOff, canDunk, throwAlong } from "./ballRules.js";
import { POSE, steer, yawTo, turnTo, rivalThink } from "./athleteRules.js";
import { DEN, DEN_V, HOOP, BALL_ITEM, RIMS, GAME, TIERS, SPOTS, denArea, denBatches, denClears, denHoops, inCage, inDen, intoCage, boardRows, boardChanges, blockChance, openTiers, trophyFor, pointsFrom, leader, tierById } from "./basketballRules.js";

const COL = "sports";
const KEY = "basketball";
const ATHLETE = "zoocraft:athlete";
const O = () => BALANCE.sports.origin;
const W = (p) => ({ x: O().x + p.x, y: O().y + p.y, z: O().z + p.z }); // a point of the plan, in the world
const P = (l) => ({ x: l.x - O().x, y: l.y - O().y, z: l.z - O().z }); // a point of the world, in the plan
const flatDist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const record = () => db.get(COL, KEY) ?? { id: KEY, won: [] };

let active = false; // someone is in the den
let near = []; // the players in the den (refreshed twice a second)
let ball; // the loose ball, when nobody holds it
let holder; // { player } | { rival: true } | undefined
let game; // the game of one on one under way, or undefined
let board; // the picture the scoreboards show
let swish; // { rim, until }: a net kicked out by a basket
let trophyDue = true; // the plinth in the clubhouse may not show the best trophy yet
const told = new Map(); // player id -> ticks: things said once in a while
const airs = new Map(); // player id -> { n, up }: their jumps, numbered
const carriers = new Set(); // ids of players handed a ball this session

// The court as the balls know it: its rings (in the world), and what a ball's doings mean here.
const court = {
  get rims() {
    return (this._rims ??= Object.values(RIMS).map((r) => ({ ...r, ...W(r) })));
  },
  on: onBall,
};
const rimOf = (id) => court.rims.find((r) => r.id === id);

function sound(id, at, volume = 1, pitch = 1) {
  try {
    sportsDimension()?.playSound(id, at, { volume, pitch });
  } catch {
    // unloaded
  }
}

function say(player, text, key, every = 0) {
  if (key) {
    const k = `${player.id}:${key}`;
    const now = system.currentTick;
    if (now - (told.get(k) ?? -1e9) < every) return;
    told.set(k, now);
  }
  message(player, text);
}

// ---------------------------------------------------------------------------------------------------------------
// The den, built with the clubhouse.

function afterBuilt(d, at) {
  for (const h of denHoops()) {
    try {
      d.getBlock(at(h))?.setPermutation(BlockPermutation.resolve(HOOP, { "zoocraft:face": h.face, "zoocraft:swish": false }));
    } catch (error) {
      reportError("hoop", error);
    }
  }
  try {
    const block = d.getBlock(at(DEN.sign));
    block?.setPermutation(BlockPermutation.resolve("minecraft:standing_sign", { ground_sign_direction: DEN.sign.turn }));
    const sign = block?.getComponent("minecraft:sign");
    sign?.setText("Scorer's table\nUse the lectern\nto start a game");
    sign?.setWaxed(true);
  } catch (error) {
    reportError("den sign", error);
  }
  board = undefined;
  trophyDue = true;
}

/** The den joins the clubhouse's plans (main.js, once at start). */
export function wireBasketball() {
  addSite({ key: "den", v: DEN_V, area: denArea, batches: denBatches, clears: denClears, after: afterBuilt });
  world.afterEvents.entityHitEntity.subscribe((e) => {
    try {
      if (game?.rival?.e && e.hitEntity?.id === game.rival.e.id && e.damagingEntity?.id === game.player) reachIn(e.damagingEntity);
    } catch (error) {
      reportError("basketball steal", error);
    }
  });
  // a ball carried out of the world with its game (the world was closed with it in hand) is nothing when they come back
  world.afterEvents.playerSpawn.subscribe((e) => {
    try {
      if (e.initialSpawn && holder?.player !== e.player.id) takeItem(e.player);
    } catch (error) {
      reportError("basketball spawn", error);
    }
  });
}

// ---------------------------------------------------------------------------------------------------------------
// The ball in a player's hands: an item, locked to them, that goes back to being a ball the moment it leaves.

function container(player) {
  return player.getComponent("minecraft:inventory")?.container;
}

function hasBallItem(player) {
  const inv = container(player);
  if (!inv) return -1;
  for (let i = 0; i < inv.size; i++) if (inv.getItem(i)?.typeId === BALL_ITEM) return i;
  return -1;
}

function takeItem(player) {
  try {
    const inv = container(player);
    for (let i = 0; inv && i < inv.size; i++) if (inv.getItem(i)?.typeId === BALL_ITEM) inv.setItem(i, undefined);
  } catch {
    // gone
  }
}

/** A player picks the ball up: into the hand they are using, what was there moved aside. */
function handTo(player) {
  const inv = container(player);
  if (!inv) return false;
  const slot = player.selectedSlotIndex;
  if (inv.getItem(slot)) {
    const free = inv.firstEmptySlot();
    if (free === undefined) {
      say(player, "§7Your hands are full: there is no room in your pockets for what you are holding. Empty a slot to pick the ball up.", "full", 100);
      return false;
    }
    inv.moveItem(slot, free, inv);
  }
  const stack = new ItemStack(BALL_ITEM, 1);
  stack.lockMode = ItemLockMode.inventory;
  inv.setItem(slot, stack);
  carriers.add(player.id);
  return true;
}

function floorY() {
  return O().y;
}

/** The ball put down, still, somewhere in the cage (the middle with nowhere given). */
function placeBall(at = SPOTS.ball, v = { x: 0, y: 0, z: 0 }, meta = {}) {
  const d = sportsDimension();
  if (!d) return undefined;
  dropBall(ball);
  const c = W({ x: at.x, y: (at.y ?? 0) + BALL.radius + 0.02, z: at.z });
  ball = throwBall(d, "basketball", c, v, court, meta);
  return ball;
}

function looseFrom(c, v, meta) {
  const d = sportsDimension();
  if (!d) return undefined;
  dropBall(ball);
  ball = throwBall(d, "basketball", c, v, court, meta);
  return ball;
}

function playerOf(id) {
  return near.find((p) => p.id === id && p.isValid && p.dimension.id === SPORTS);
}

// ---------------------------------------------------------------------------------------------------------------
// A throw. The item's use (main.js registers the component) reads the thrower's own rise or fall at once, since the
// timing of a jump shot is the whole skill, and lets go on the next tick.

export function gameBallComponent() {
  return {
    onUse(e) {
      const player = e.source;
      if (player?.typeId !== "minecraft:player") return;
      let release;
      try {
        release = { vy: player.getVelocity().y, air: !player.isOnGround, run: Math.hypot(player.getVelocity().x, player.getVelocity().z) };
      } catch {
        return;
      }
      system.runTimeout(() => {
        try {
          letGo(player, release);
        } catch (error) {
          reportError("basketball throw", error);
        }
      }, 1);
    },
  };
}

function rivalNear(pos, reach) {
  const r = game?.rival;
  if (!r?.e?.isValid) return undefined;
  const at = r.e.location;
  return flatDist(at, pos) <= reach ? { at, air: !r.e.isOnGround, up: at.y - floorY() } : undefined;
}

function letGo(player, release) {
  if (!player.isValid || holder?.player !== player.id) {
    // a ball item with no ball behind it (the game was reloaded, or they carried it off): it is nothing
    if (hasBallItem(player) >= 0 && holder?.player !== player.id) takeItem(player);
    return;
  }
  const d = player.dimension;
  const loc = player.location;
  if (d.id !== SPORTS || !inCage(P(loc), 0.3)) return;
  const rot = player.getRotation();
  const dir = player.getViewDirection();
  const h = Math.hypot(dir.x, dir.z) || 1;
  // let go from over the head, a little in front, and never from inside the cage's wall
  const from = W(intoCage(P({ x: loc.x + (dir.x / h) * 0.45, y: loc.y + 1.95, z: loc.z + (dir.z / h) * 0.45 }), 0.3));
  const now = system.currentTick;
  takeItem(player);
  holder = undefined;
  const meta = { noPick: { id: player.id, until: now + GAME.again } };
  // which ring, if any, they are looking at: in a game only their own
  let rim;
  let off = 0;
  if (rot.x < 40) {
    for (const r of court.rims) {
      if (game && r.id !== "east") continue;
      const o = yawOff(loc, rot.y, r);
      const far = flatDist(loc, r);
      if (Math.abs(o) <= SHOT.cone && far <= SHOT.far && far > 0.3 && (!rim || Math.abs(o) < Math.abs(off))) {
        rim = r;
        off = o;
      }
    }
  }
  if (!rim) {
    looseFrom(from, throwAlong(dir, 0.7), meta);
    sound("random.bow", from, 0.5, 0.8);
    return;
  }
  const dist = flatDist(loc, rim);
  meta.shot = { by: "home", from: { x: loc.x, z: loc.z }, points: pointsFrom(loc, rim), at: now };
  if (release.air && canDunk(loc, floorY(), rim)) {
    meta.shot.points = GAME.dunkPoints;
    meta.shot.dunk = true;
    looseFrom({ x: rim.x, y: rim.y + 0.3, z: rim.z }, { x: 0, y: -0.32, z: 0 }, meta);
    sound("random.anvil_land", rim, 0.35, 0.7);
    return;
  }
  const quality = releaseQuality(release.vy, release.air);
  const guard = rivalNear(loc, GAME.block);
  const inFront = guard && (guard.at.x - loc.x) * (rim.x - loc.x) + (guard.at.z - loc.z) * (rim.z - loc.z) > -0.2 * dist;
  if (guard?.air && inFront && Math.random() < blockChance(guard.up)) {
    // a hand on it: the ball comes off the defender, loose
    looseFrom(from, { x: (Math.random() - 0.5) * 0.3 - (dir.x / h) * 0.12, y: 0.22, z: (Math.random() - 0.5) * 0.3 - (dir.z / h) * 0.12 }, { noPick: meta.noPick });
    sound("note.snare", from, 0.9, 0.7);
    say(player, "§7Blocked!", "blocked", 20);
    return;
  }
  const scatter = shotScatter({ quality, run: release.run, guarded: Boolean(guard), dist });
  const target = shotTarget({ from: loc, rim, off, scatter });
  looseFrom(from, shotArc(from, target).v, meta);
  if (quality >= 1) sound("random.orb", from, 0.35, 1.7); // the sound of a release timed just right
  else sound("random.bow", from, 0.45, 1.1);
}

// ---------------------------------------------------------------------------------------------------------------
// What the ball does, heard here.

function onBall(b, what, data) {
  if (b !== ball) return;
  if (what === "lost") {
    ball = undefined;
    return;
  }
  if (what === "floor" || what === "land") {
    sound("note.bd", b.c, Math.min(1, 0.25 + (data?.speed ?? 0) * 1.6), 0.9);
    endShot(b);
  } else if (what === "wall" || what === "roof") {
    sound("note.bd", b.c, Math.min(0.8, 0.2 + (data?.speed ?? 0)), 1.3);
  } else if (what === "rim" || what === "under") {
    b.meta.rimmed = true;
    sound("random.anvil_land", b.c, 0.22, 1.9);
  } else if (what === "score") {
    scored(b, data.rim, data.clean);
  } else if (what === "stopped") {
    endShot(b);
  }
}

// A shot that has come down without going in is over: who shot it no longer matters, and a game waiting on it at the
// buzzer can end.
function endShot(b) {
  if (b.meta.shot) b.meta.shot = undefined;
  if (game?.phase === "buzzer") finish();
}

function setNet(rim, on) {
  try {
    const d = sportsDimension();
    const block = d?.getBlock(W(RIMS[rim.id].block));
    if (block?.typeId === HOOP) block.setPermutation(BlockPermutation.resolve(HOOP, { "zoocraft:face": RIMS[rim.id].face, "zoocraft:swish": on }));
  } catch {
    // unloaded
  }
}

function scored(b, rim, inMiddle) {
  const shot = b.meta.shot;
  const clean = inMiddle && !b.meta.rimmed; // nothing but net
  b.meta.shot = undefined;
  sound(clean ? "dig.cloth" : "random.anvil_land", rim, clean ? 1 : 0.25, clean ? 0.7 : 1.6);
  sound("random.orb", rim, 0.6, clean ? 1.3 : 1);
  if (swish) setNet(swish.rim, false);
  setNet(rim, true);
  swish = { rim, until: system.currentTick + 8 };
  if (!game || game.phase === "tip" || game.phase === "over") return;
  // the east ring is the player's to score in, the west the rival's
  const side = rim.id === "east" ? "home" : "away";
  const points = shot && shot.by === side ? shot.points : 2;
  game[side] += points;
  draw();
  const player = playerOf(game.player);
  const tier = game.tier;
  if (player) {
    if (side === "home") message(player, `§6${shot?.dunk ? "A dunk! " : points === 3 ? "Three! " : clean ? "Swish. " : ""}§fYou ${game.home}, ${tier.rival} ${game.away}.`);
    else message(player, `§7${cap(tier.rival)} scores. §fYou ${game.home}, ${tier.rival} ${game.away}.`);
  }
  // the one scored on takes the ball out: the scorer leaves it be for a moment
  b.meta.shield = { side, until: system.currentTick + GAME.shield };
  if (game.phase === "sudden" || game.phase === "buzzer") finish();
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------------------------------------------------------------------------------------------------------------
// The scoreboards.

function draw() {
  const d = sportsDimension();
  if (!d) return;
  const rows = game ? boardRows(game.home, game.away, game.left) : boardRows(0, 0, undefined).map((r) => r.replace(/[ha]/g, "."));
  try {
    for (const c of boardChanges(board, rows)) d.fillBlocks(new ListBlockVolume(c.cells.map(W)), c.id);
    board = rows;
  } catch (error) {
    reportError("scoreboard", error);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The rival: one athlete, steered from here.

function spawnRival(tier) {
  const d = sportsDimension();
  const at = W(SPOTS.rival);
  const e = d.spawnEntity(ATHLETE, at);
  e.nameTag = tier.name;
  e.setRotation({ x: 0, y: SPOTS.rival.ry });
  return { e, v: { x: 0, z: 0 }, yaw: SPOTS.rival.ry, pose: -1, has: false, mem: {}, seen: [], poke: 0, tried: -1000, got: 0 };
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
  if (has) r.got = system.currentTick;
  try {
    r.e.setProperty("zoocraft:ball", has ? 1 : 0);
  } catch {
    // gone
  }
}

function removeRival() {
  const r = game?.rival;
  try {
    if (r?.e?.isValid) r.e.remove();
  } catch {
    // gone
  }
}

// Athletes left by a game that ended without its script (the world was closed mid-game).
function sweepAthletes() {
  try {
    const d = sportsDimension();
    for (const e of d.getEntities({ type: ATHLETE, location: W({ x: DEN.mid.x, y: 0, z: DEN.mid.z }), maxDistance: 60 })) {
      if (e.id !== game?.rival?.e?.id) e.remove();
    }
    for (const e of d.getEntities({ type: "zoocraft:ball", location: W({ x: DEN.mid.x, y: 0, z: DEN.mid.z }), maxDistance: 60 })) {
      if (e.id !== ball?.id) e.remove();
    }
  } catch {
    // unloaded
  }
}

const DRAG = { floor: 0.546, air: 0.91 }; // of a body's sideways speed kept from one tick to the next
const CAGE_BOX = { x0: DEN.cage.x0 + 1.6, x1: DEN.cage.x1 - 0.6, z0: DEN.cage.z0 + 1.6, z1: DEN.cage.z1 - 0.6 };

function rivalShoots(r, close) {
  const tier = game.tier;
  const at = r.e.location;
  const goal = rimOf("west");
  const f = { x: goal.x - at.x, z: goal.z - at.z };
  const h = Math.hypot(f.x, f.z) || 1;
  const from = W(intoCage(P({ x: at.x + (f.x / h) * 0.45, y: at.y + 2.05, z: at.z + (f.z / h) * 0.45 }), 0.3));
  const now = system.currentTick;
  setHas(r, false);
  holder = undefined;
  const meta = { noPick: { id: "rival", until: now + GAME.again }, shot: { by: "away", from: { x: at.x, z: at.z }, points: pointsFrom(at, goal), at: now } };
  // the player in its face, off the floor: a hand on the shot
  const player = playerOf(game.player);
  if (player) {
    const pl = player.location;
    const toward = ((pl.x - at.x) * f.x + (pl.z - at.z) * f.z) / h;
    const close2 = flatDist(pl, at) <= GAME.block;
    if (close2 && toward > -0.2 && !player.isOnGround && Math.random() < blockChance(pl.y - floorY())) {
      looseFrom(from, { x: (Math.random() - 0.5) * 0.3 - (f.x / h) * 0.12, y: 0.22, z: (Math.random() - 0.5) * 0.3 - (f.z / h) * 0.12 }, { noPick: meta.noPick });
      sound("note.snare", from, 0.9, 0.7);
      message(player, "§6You blocked it!");
      return;
    }
    const dist = flatDist(at, goal);
    const scatter = shotScatter({ quality: close ? 0.95 : tier.quality, guarded: close2 && toward > 0, dist });
    looseFrom(from, shotArc(from, shotTarget({ from: at, rim: goal, scatter })).v, meta);
  } else {
    looseFrom(from, shotArc(from, goal).v, meta);
  }
  sound("random.bow", from, 0.45, 1);
}

function tickRival(player) {
  const r = game.rival;
  const tier = game.tier;
  if (!r.e.isValid) {
    game.rival = spawnRival(tier);
    return;
  }
  const now = system.currentTick;
  const at = r.e.location;
  const ground = r.e.isOnGround;
  const pl = player.location;
  r.seen.push({ x: pl.x, z: pl.z });
  if (r.seen.length > tier.react + 1) r.seen.shift();
  const air = airs.get(player.id);
  const playerHas = holder?.player === player.id;
  const b = ball;
  const shield = b?.meta.shield;
  const live = game.phase === "live" || game.phase === "sudden";
  const s = {
    now,
    me: { x: at.x, z: at.z, ground },
    foe: { x: pl.x, z: pl.z, air: air?.up ? air.n : 0, ball: playerHas },
    seen: r.seen[0],
    ball: b
      ? { x: b.c.x, y: b.c.y, z: b.c.z, vx: b.asleep ? 0 : b.asked.x, vz: b.asleep ? 0 : b.asked.z, free: true, mine: false, high: b.c.y - floorY() > GAME.reach, shield: !live || (shield && shield.side === "away" && now < shield.until) || (b.meta.noPick?.id === "rival" && now < b.meta.noPick.until) || Boolean(game.first) }
      : { x: at.x, y: at.y, z: at.z, vx: 0, vz: 0, free: false, mine: r.has },
    goal: rimOf("west"),
    home: rimOf("east"),
    mid: W({ x: DEN.mid.x, y: 0, z: DEN.mid.z }),
    box: { x0: O().x + CAGE_BOX.x0, x1: O().x + CAGE_BOX.x1, z0: O().z + CAGE_BOX.z0, z1: O().z + CAGE_BOX.z1 },
    pick: GAME.pick,
    mem: r.mem,
  };
  const out = rivalThink(s, tier);
  r.mem = out.mem;
  if (!live) {
    out.act = undefined;
    out.jump = false;
  }
  // its move: its own speed, leaned towards what it wants, asked of the game
  r.v = steer(r.v, at, out.go, out.speed, tier.accel);
  // MEASURED (Mojang's server 1.26.66): a body's getVelocity() is the move it has just made; what it carries into its
  // next move is that less the floor's (or the air's) drag. So the push that makes the next move exactly r.v is this.
  const gv = r.e.getVelocity();
  const kept = ground ? DRAG.floor : DRAG.air;
  r.e.applyImpulse({ x: r.v.x - gv.x * kept, y: out.jump && ground ? 0.42 : 0, z: r.v.z - gv.z * kept });
  const moving = Math.hypot(r.v.x, r.v.z) > 0.03;
  const want = out.face ? yawTo(at, out.face) : moving ? yawTo({ x: 0, z: 0 }, r.v) : r.yaw;
  r.yaw = turnTo(r.yaw, want, 24);
  r.e.setRotation({ x: 0, y: r.yaw });
  let pose = out.pose;
  if (pose === POSE.run && !moving) pose = POSE.stand;
  if (pose === POSE.drive && !moving) pose = POSE.hold;
  if (r.has && pose === POSE.stand) pose = POSE.hold;
  setPose(r, pose);
  if (out.act === "grab" && b && ground) {
    dropBall(b);
    ball = undefined;
    setHas(r, true);
    holder = { rival: true };
    game.first = false;
    sound("random.pop", at, 0.4, 0.8);
  } else if (out.act === "shoot" || out.act === "layup") {
    if (r.has) rivalShoots(r, out.act === "layup");
  }
  // reaching in: a rival close to the one with the ball, long enough, pokes it away
  if (live && playerHas && flatDist(at, pl) <= GAME.poke) {
    r.poke += 1;
    if (r.poke > tier.steal * 0.4 && r.poke % 8 === 0) sound("note.hat", pl, 0.5, 1 + r.poke / tier.steal);
    if (r.poke >= tier.steal) {
      r.poke = 0;
      takeItem(player);
      holder = undefined;
      const away = { x: pl.x - at.x, z: pl.z - at.z };
      const h = Math.hypot(away.x, away.z) || 1;
      looseFrom({ x: pl.x, y: pl.y + 1.1, z: pl.z }, { x: (-away.z / h) * 0.2 - (away.x / h) * 0.1, y: 0.2, z: (away.x / h) * 0.2 - (away.z / h) * 0.1 }, { noPick: { id: player.id, until: now + 18 } });
      sound("random.pop", pl, 0.7, 0.6);
      message(player, `§7${cap(tier.rival)} knocks the ball loose!`);
    }
  } else if (r.poke > 0) r.poke = Math.max(0, r.poke - 2);
}

// A player's hit on the rival is a reach for the ball it holds.
function reachIn(player) {
  const r = game.rival;
  const now = system.currentTick;
  if (!r.has || (game.phase !== "live" && game.phase !== "sudden") || now - r.tried < GAME.stealWait) return;
  r.tried = now;
  const at = r.e.location;
  if (Math.random() >= game.tier.loses) {
    // reached and missed: off balance for a moment, and the rival is past
    sound("note.bass", at, 0.5, 0.6);
    try {
      player.addEffect("slowness", GAME.missed, { amplifier: 2, showParticles: false });
    } catch {
      // gone
    }
    return;
  }
  setHas(r, false);
  holder = undefined;
  r.mem = {};
  const pl = player.location;
  const to = { x: pl.x - at.x, z: pl.z - at.z };
  const h = Math.hypot(to.x, to.z) || 1;
  looseFrom({ x: at.x, y: at.y + 1.1, z: at.z }, { x: (to.x / h) * 0.12 + (Math.random() - 0.5) * 0.2, y: 0.22, z: (to.z / h) * 0.12 + (Math.random() - 0.5) * 0.2 }, { noPick: { id: "rival", until: now + 25 } });
  sound("random.pop", at, 0.7, 1.2);
  message(player, "§6A steal!");
}

// ---------------------------------------------------------------------------------------------------------------
// The game.

function start(player, tier) {
  if (game) return;
  const d = sportsDimension();
  if (!d) return;
  sweepAthletes();
  for (const p of near) takeItem(p);
  holder = undefined;
  game = { player: player.id, tier, home: 0, away: 0, left: GAME.length, phase: "tip", t: GAME.tip, rival: undefined, first: true, out: 0 };
  game.rival = spawnRival(tier);
  placeBall();
  board = undefined;
  draw();
  message(player, `§6One on one against ${tier.rival}: two minutes. §fYou shoot at the hoop on the east side, to your right as you came in. The ball is in the middle, and it is yours first.`);
  log(`basketball: ${player.name} plays ${tier.id}`);
}

function finish() {
  if (!game || game.phase === "over") return;
  const player = playerOf(game.player);
  const who = leader(game.home, game.away);
  if (who === "tie") {
    game.phase = "sudden";
    if (player) message(player, "§6All square at the buzzer. §fThe next basket wins.");
    sound("note.pling", W({ x: DEN.mid.x, y: 3, z: DEN.mid.z }), 1, 0.7);
    return;
  }
  game.phase = "over";
  game.t = 100;
  game.left = 0;
  draw();
  const mid = W({ x: DEN.mid.x, y: 3, z: DEN.mid.z });
  sound("raid.horn", mid, 0.6, 1.2);
  const tier = game.tier;
  if (who === "home") {
    const rec = record();
    const first = !rec.won.includes(tier.id);
    if (first) {
      db.put(COL, { ...rec, won: [...rec.won, tier.id] });
      trophyDue = true;
    }
    if (player) {
      const next = TIERS[TIERS.indexOf(tier) + 1];
      message(player, `§6You win, ${game.home} to ${game.away}!${first ? ` §fA ${tier.medal} trophy stands on the basketball plinth in the clubhouse.${next ? ` ${cap(next.rival)} will play you now.` : " There is nobody left to beat."}` : ""}`);
      sound("random.levelup", player.location, 0.8, 1);
    }
    if (game.rival) setPose(game.rival, POSE.stand);
  } else {
    if (player) message(player, `§7${cap(tier.rival)} wins, ${game.away} to ${game.home}. The scorer's table will start another.`);
    if (game.rival) setPose(game.rival, POSE.cheer);
  }
  log(`basketball: ${tier.id} ended ${game.home}-${game.away}`);
}

function stop(why) {
  if (!game) return;
  const player = playerOf(game.player) ?? world.getAllPlayers().find((p) => p.id === game.player);
  if (player && why) message(player, why);
  removeRival();
  if (holder?.rival) holder = undefined;
  game = undefined;
  draw();
  if (!ball && !holder) placeBall();
}

function tickGame() {
  const g = game;
  const player = playerOf(g.player);
  const now = system.currentTick;
  if (g.phase === "over") {
    if (--g.t <= 0) stop();
    return;
  }
  if (!player) {
    stop();
    return;
  }
  // walked off: the game is called
  if (inCage(P(player.location), 0.4)) g.out = 0;
  else if (++g.out > GAME.away) {
    takeItem(player);
    if (holder?.player === player.id) holder = undefined;
    stop("§7You left the court: the game is called off.");
    return;
  }
  if (g.phase === "tip") {
    if (g.t % 20 === 0 && g.t > 0) sound("note.pling", W({ x: DEN.mid.x, y: 2, z: DEN.mid.z }), 0.8, 1);
    if (--g.t <= 0) {
      g.phase = "live";
      g.firstUntil = now + GAME.firstWait;
      sound("note.pling", W({ x: DEN.mid.x, y: 2, z: DEN.mid.z }), 1, 2);
    }
  } else if (g.phase === "live") {
    if (g.first && now >= g.firstUntil) g.first = false; // the ball left lying is anybody's
    g.left -= 1;
    if (g.left % 20 === 0) draw();
    if (g.left <= 200 && g.left > 0 && g.left % 20 === 0) sound("note.hat", player.location, 0.5, g.left <= 60 ? 1.6 : 1);
    if (g.left <= 0) {
      // a shot in the air at the buzzer still counts
      if (ball?.meta.shot && !ball.asleep && !ball.grounded) {
        g.phase = "buzzer";
        g.t = 100;
      } else finish();
    }
  } else if (g.phase === "buzzer") {
    if (--g.t <= 0) finish();
  }
  // ten seconds with the ball is as long as the player may keep it
  if (holder?.player === player.id && (g.phase === "live" || g.phase === "sudden")) {
    const kept = now - holder.since;
    if (kept >= GAME.hold - GAME.holdWarn && kept < GAME.hold && (GAME.hold - kept) % 20 === 0) sound("note.pling", player.location, 0.6, 0.6);
    if (kept >= GAME.hold) {
      takeItem(player);
      holder = undefined;
      const pl = player.location;
      looseFrom({ x: pl.x, y: pl.y + 1.2, z: pl.z }, { x: 0, y: 0.15, z: 0 }, { noPick: { id: player.id, until: now + 60 } });
      message(player, `§7Ten seconds! The ball goes to ${g.tier.rival}.`);
    }
  }
  if (g.rival) tickRival(player);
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

/** A use on the den's lectern opens the scorer's table (main.js, before the game's own use). */
export function scorerUseBefore(e) {
  const b = e.block;
  if (b?.typeId !== "minecraft:lectern" || b.dimension.id !== SPORTS) return false;
  const t = W(DEN.table);
  if (b.x !== t.x || b.y !== t.y || b.z !== t.z) return false;
  if (!e.isFirstEvent) return true;
  const player = e.player;
  system.run(() => scorerMenu(player).catch((error) => reportError("scorer's table", error)));
  return true;
}

const HOW = [
  "Walk into the ball to pick it up. Use it to throw it where you look.",
  "Look at a hoop and the throw is a shot. The arc is worked out for you; your timing decides how true it is. Best of all: jump, and let go at the very top.",
  "Close to the ring and high in the air, you dunk.",
  "In a game the rival reaches for the ball when it stands close to you, so keep moving. Hit the rival to try for a steal: a miss leaves you slow for a moment.",
  "A defender who is up in the air in a shooter's face can block the shot. The rival jumps a moment after you do, so let go early at the top of your jump. You can block its shots the same way.",
  "Nobody may hold the ball longer than ten seconds.",
  "Past the white arc a basket is worth three, inside it two.",
].join("\n\n");

async function scorerMenu(player) {
  const rec = record();
  const open = openTiers(rec.won);
  const body = [];
  if (game) body.push(game.player === player.id ? `§7Your game against ${game.tier.rival} is under way.` : "§7A game is under way.");
  else body.push("§7One on one, full court, two minutes. You shoot at the east hoop: the one on your right as you walk in.");
  for (const t of TIERS) {
    const won = rec.won.includes(t.id);
    body.push(open.includes(t) ? `§f${t.name}§7: ${won ? `beaten (${t.medal} trophy)` : "not beaten yet"}` : `§8${t.name}: beat ${TIERS[TIERS.indexOf(t) - 1].rival} first`);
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
      form.button(`Play ${t.rival}`);
      acts.push(() => {
        if (!inDen(P(player.location))) return;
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
  const best = trophyFor(record().won);
  if (!best) {
    trophyDue = false;
    return;
  }
  try {
    const d = sportsDimension();
    const s = hubSigns().find((x) => x.game === "basketball");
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
    reportError("basketball trophy", error);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The den's clocks.

/** Twice a second: who is in the den, and whether its ball and its game still make sense. */
export function tickDen() {
  const d = sportsDimension();
  let here = [];
  try {
    if (d) here = d.getPlayers().filter((p) => inDen(P(p.location)));
  } catch {
    here = [];
  }
  near = here;
  if (trophyDue && d && d.getPlayers().length) setTrophy();
  // a ball item anywhere but in its holder's hands is nothing
  for (const id of [...carriers]) {
    if (holder?.player === id) continue;
    const p = world.getAllPlayers().find((x) => x.id === id);
    if (p) takeItem(p);
    carriers.delete(id);
  }
  if (!here.length) {
    if (active) {
      active = false;
      if (game) stop();
      dropBall(ball);
      ball = undefined;
      holder = undefined;
      sweepAthletes();
    }
    return;
  }
  if (!active) {
    active = true;
    sweepAthletes();
    for (const p of here) takeItem(p);
    draw();
  }
  if (!ball && !holder) placeBall();
}

/** Every tick while someone is in the den: the ball's holder, the pick-ups, the game. */
export function tickBasketball() {
  if (!active) return;
  const now = system.currentTick;
  if (swish && now >= swish.until) {
    setNet(swish.rim, false);
    swish = undefined;
  }
  // jumps, numbered: a rival answers each one once
  for (const p of near) {
    if (!p.isValid) continue;
    let a = airs.get(p.id);
    if (!a) airs.set(p.id, (a = { n: 0, up: false }));
    const up = !p.isOnGround;
    if (up && !a.up) a.n += 1;
    a.up = up;
  }
  // the one holding the ball still has it, and is still on the court
  if (holder?.player) {
    const p = playerOf(holder.player);
    if (!p || hasBallItem(p) < 0 || !inCage(P(p.location), 0.5)) {
      if (p) takeItem(p);
      holder = undefined;
    }
  }
  if (!ball && !holder && (!game || game.phase !== "over")) placeBall();
  // a loose ball out of the cage, or lying where nobody can reach it, goes back to the middle
  if (ball) {
    const c = P(ball.c);
    if (!inCage(c, 0.2) || c.y < -1 || c.y > DEN.cage.top + 1) placeBall();
    else if (ball.asleep && c.y > GAME.reach) {
      if (++ball.still > GAME.rest) placeBall();
    }
  }
  // picking the ball up
  if (ball && (!game || game.phase !== "tip") && (!game || game.phase !== "over")) {
    const b = ball;
    const shield = b.meta.shield;
    for (const p of near) {
      if (!p.isValid || (game && p.id !== game.player)) continue;
      const l = p.location;
      if (flatDist(l, b.c) > GAME.pick || b.c.y < l.y - 0.4 || b.c.y > l.y + GAME.reach) continue;
      if (b.meta.noPick?.id === p.id && now < b.meta.noPick.until) continue;
      if (game && shield && shield.side === "home" && now < shield.until) continue;
      if (!inCage(P(l), 0.3)) continue;
      if (!handTo(p)) continue;
      dropBall(b);
      ball = undefined;
      holder = { player: p.id, since: now };
      if (game) game.first = false;
      sound("random.pop", l, 0.4, 1);
      say(p, "§7You have the ball. Use it to throw it where you look; looking at a hoop, the throw is a shot. Jump, and let go at the very top, for the truest one.", "how", 24000);
      break;
    }
  }
  if (game) tickGame();
}

/** For the bench. */
export function basketballDebug() {
  return {
    active,
    near: near.length,
    ball: ball ? { c: ball.c, asleep: ball.asleep, grounded: ball.grounded, shot: ball.meta.shot, shield: ball.meta.shield } : undefined,
    holder,
    game: game ? { tier: game.tier.id, home: game.home, away: game.away, left: game.left, phase: game.phase, first: game.first, rival: game.rival?.e?.isValid ? { at: game.rival.e.location, has: game.rival.has, pose: game.rival.pose, v: game.rival.v, poke: game.rival.poke, mem: game.rival.mem } : undefined } : undefined,
    won: record().won,
    board,
  };
}

/** For the bench: start a game without the form, and hand over internals. */
export const benchHooks = { start: (player, id) => start(player, tierById(id)), stop: () => stop(), letGo, placeBall, court, intoCage };
