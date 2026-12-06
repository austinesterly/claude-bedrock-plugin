// The balls of the Sports dimension in the game (0.1.408; the rules are sports/ballRules.js). A ball is one entity,
// zoocraft:ball, with no gravity of its own: every tick this gives each ball in play the move it wants and reads back
// what the game let it do. A game owns its balls: it throws them, is told what happens to them, and takes them away.
import { system } from "@minecraft/server";
import { reportError } from "../core/log.js";
import { BALL, BALLS, ballStep, rimMeet, capped } from "./ballRules.js";

export const BALL_ENTITY = "zoocraft:ball";
const balls = new Map(); // entity id -> ball

const flat = (v) => Math.hypot(v.x, v.z);

function setSpin(ball, speed) {
  const spin = Math.round(Math.min(4, speed * 5) * 4) / 4;
  if (spin === ball.spin) return;
  ball.spin = spin;
  try {
    ball.e.setProperty("zoocraft:spin", spin);
  } catch {
    // gone
  }
}

/**
 * A ball put into play: `c` is where its middle starts, `v` its first move. `court` is told what happens to it:
 *   court.rims            the rings it can meet (each { x, y, z })
 *   court.on(ball, what, data)   what: "floor" "wall" "roof" "land" "rim" "score" "under" "stopped" "lost"
 * `meta` is the game's own notes on the ball. Returns the ball, or undefined if it could not be made.
 */
export function throwBall(d, name, c, v, court, meta = {}) {
  const kind = BALLS[name];
  let e;
  try {
    e = d.spawnEntity(BALL_ENTITY, { x: c.x, y: c.y - BALL.radius, z: c.z });
    if (kind.kind) e.setProperty("zoocraft:kind", kind.kind);
  } catch (error) {
    reportError("ball", error);
    return undefined;
  }
  const k = { ...BALL, ...kind };
  const ball = { e, id: e.id, name, k, court, meta, c: { ...c }, last: e.location, asked: { x: 0, y: 0, z: 0 }, grounded: false, asleep: false, pending: undefined, spin: 0, born: system.currentTick, still: 0 };
  balls.set(ball.id, ball);
  send(ball, v);
  return ball;
}

/** A ball sent off anew (a kick, a deflection): whatever it was doing, it now makes this move. */
export function send(ball, v) {
  ball.asked = capped(v, ball.k.max);
  ball.pending = undefined;
  ball.grounded = false;
  ball.asleep = false;
  ball.still = 0;
  ball.sent = true;
  ball.sentAt = system.currentTick;
  try {
    ball.e.clearVelocity();
    ball.e.applyImpulse(ball.asked);
    ball.last = ball.e.location;
  } catch {
    // gone: the next tick finds out
  }
  setSpin(ball, Math.hypot(v.x, v.y, v.z));
}

/** A thing that lies where it is put and goes only where it is carried (a flag): no fall, no bounce. */
export function restBall(d, name, c, court, meta = {}) {
  const ball = throwBall(d, name, c, { x: 0, y: 0, z: 0 }, court, meta);
  if (!ball) return undefined;
  ball.asleep = true;
  try {
    ball.e.clearVelocity();
  } catch {
    // gone: the next tick finds out
  }
  return ball;
}

/**
 * A carried thing's move this tick: to `c` (its middle), turned to `yaw`. False when that is further than one move
 * can take it (the carrier was moved, or it was held up): put it there anew.
 */
export function carryBall(ball, c, yaw) {
  const e = ball.e;
  if (!e.isValid) return false;
  const at = e.location;
  const v = { x: c.x - at.x, y: c.y - ball.k.radius - at.y, z: c.z - at.z };
  if (Math.hypot(v.x, v.y, v.z) > ball.k.max) return false;
  ball.asleep = true;
  e.clearVelocity();
  e.applyImpulse(v);
  if (yaw !== undefined) e.setRotation({ x: 0, y: yaw });
  return true;
}

/** How fast a carried ball turns as it rolls (0.1.413: one at somebody's feet): `speed` is its move over the ground. */
export function spinBall(ball, speed) {
  setSpin(ball, speed);
}

/** A ball taken out of play. */
export function dropBall(ball) {
  if (!ball) return;
  balls.delete(ball.id);
  try {
    if (ball.e.isValid) ball.e.remove();
  } catch {
    // gone already
  }
}

/** The balls in play (a game looks for its own). */
export const ballsInPlay = () => balls.values();

function tell(ball, what, data) {
  try {
    ball.court?.on?.(ball, what, data);
  } catch (error) {
    reportError(`ball ${what}`, error);
  }
}

// The game is told, and may answer by taking the ball away or sending it off anew: then its move is already made.
function told(ball, what, data) {
  ball.sent = false;
  tell(ball, what, data);
  return !balls.has(ball.id) || ball.sent;
}

function step(ball) {
  const e = ball.e;
  if (!e.isValid) {
    balls.delete(ball.id);
    tell(ball, "lost");
    return;
  }
  const at = e.location;
  ball.c = { x: at.x, y: at.y + ball.k.radius, z: at.z };
  if (ball.asleep) return;
  // sent off earlier this very tick (by something that ran before this did): the game has not moved it yet
  if (ball.sentAt === system.currentTick) return;
  const moved = { x: at.x - ball.last.x, y: at.y - ball.last.y, z: at.z - ball.last.z };
  ball.last = at;
  let v;
  if (ball.pending) {
    // last tick's move was cut short at a ring: it goes on from there as the ring sent it
    v = { x: ball.pending.x, y: ball.pending.y - ball.k.g, z: ball.pending.z };
    ball.pending = undefined;
  } else {
    const was = ball.grounded;
    const r = ballStep(ball.asked, moved, was, ball.k);
    v = r.v;
    ball.grounded = r.grounded;
    if (r.hit) {
      setSpin(ball, flat(v));
      if (told(ball, r.hit, { speed: r.speed })) return;
    }
    if (r.stopped) {
      ball.asleep = true;
      setSpin(ball, 0);
      try {
        e.clearVelocity();
      } catch {
        // gone
      }
      tell(ball, "stopped");
      return;
    }
  }
  for (const rim of ball.court?.rims ?? []) {
    const m = rimMeet(ball.c, v, rim, ball.k);
    if (!m) continue;
    ball.pending = m.v;
    v = { x: v.x * m.f, y: v.y * m.f, z: v.z * m.f };
    if (told(ball, m.kind, { rim, clean: m.clean })) return;
    break;
  }
  ball.asked = v;
  e.clearVelocity();
  e.applyImpulse(v);
}

/** Every tick: each ball in play makes its move. */
export function tickBalls() {
  if (!balls.size) return;
  for (const ball of [...balls.values()]) {
    try {
      step(ball);
    } catch (error) {
      balls.delete(ball.id);
      reportError("ball step", error);
      tell(ball, "lost");
    }
  }
}

/** For the bench: what the balls are doing. */
export function ballsDebug() {
  return [...balls.values()].map((b) => ({ id: b.id, c: b.c, asked: b.asked, grounded: b.grounded, asleep: b.asleep, meta: b.meta }));
}
