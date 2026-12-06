// How the athletes of the Sports dimension move and think (0.1.408; pure). An athlete is a body the script steers:
// it keeps a speed of its own, changed a little each tick (so it leans into a run and out of a turn instead of
// snapping), and the game is asked each tick for exactly that move. The rival of a game of one on one decides here
// what it wants: where to go, what to face, when to jump and when to shoot.

/** The poses an athlete's body can hold (the entity's zoocraft:pose). */
export const POSE = { stand: 0, run: 1, drive: 2, aim: 3, guard: 4, reach: 5, hold: 6, cheer: 7 };

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const CLEAR = 4.5; // a ball picked up nearer the ring than this is taken out past it before a lay-up

/**
 * An athlete's next move: from its speed `vel` at `pos`, towards `go` (or to a stop, with none) at `speed` at most,
 * changing by `accel` at most. It slows as it arrives, so it stops on the spot rather than circling it.
 */
export function steer(vel, pos, go, speed, accel) {
  let wx = 0;
  let wz = 0;
  if (go) {
    const dx = go.x - pos.x;
    const dz = go.z - pos.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.08) {
      const s = Math.min(speed, d * 0.45 + 0.02);
      wx = (dx / d) * s;
      wz = (dz / d) * s;
    }
  }
  const ax = wx - vel.x;
  const az = wz - vel.z;
  const a = Math.hypot(ax, az);
  if (a <= accel) return { x: wx, z: wz };
  return { x: vel.x + (ax / a) * accel, z: vel.z + (az / a) * accel };
}

/** The yaw (as the game counts it: 0 south, 90 west) that faces from one point to another. */
export function yawTo(from, to) {
  return (Math.atan2(-(to.x - from.x), to.z - from.z) * 180) / Math.PI;
}

/** A yaw turned towards another by `max` degrees at most. */
export function turnTo(yaw, want, max) {
  let d = want - yaw;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  if (Math.abs(d) <= max) return want;
  return yaw + Math.sign(d) * max;
}

/** A point held inside a box { x0, x1, z0, z1 } (points, not columns). */
export function held(p, box) {
  return { x: Math.min(box.x1, Math.max(box.x0, p.x)), z: Math.min(box.z1, Math.max(box.z0, p.z)) };
}

/**
 * The spot the rival will shoot from this time it has the ball: `tier.range` blocks from the ring it shoots at, out
 * towards the middle of the court, on the side away from its defender.
 */
export function pickSpot(goal, mid, foe, tier, rand, box) {
  const r = tier.range[0] + rand() * (tier.range[1] - tier.range[0]);
  const out = Math.sign(mid.x - goal.x) || 1; // the way from the ring to the middle of the court
  const side = foe && foe.z > goal.z ? -1 : 1; // away from the defender's side
  const a = (0.15 + rand() * 0.75) * side; // radians off straight out
  return held({ x: goal.x + Math.cos(a) * r * out, z: goal.z + Math.sin(a) * r }, box);
}

/**
 * What the rival wants this tick.
 *   s.now          the tick
 *   s.me           { x, z, ground }           its feet
 *   s.foe          { x, z, air, ball }        the player: where, off the floor, holding the ball
 *   s.seen         { x, z }                   where the player was a moment ago (the rival's reactions are not instant)
 *   s.ball         { x, y, z, vx, vz, free, mine, shield, high }   the ball: loose, in my hands, not mine to touch yet, too high to reach
 *   s.goal         the ring it shoots at, s.home the ring it guards, s.mid the middle of the court, s.box where it may stand
 *   s.mem          what it remembers between ticks (returned, changed, as mem)
 * Returns { go, speed, face, jump, act, pose, mem }: act is "shoot" | "layup" | "grab" | undefined.
 */
export function rivalThink(s, tier, rand = Math.random) {
  const mem = { ...s.mem };
  const { me, foe, ball, goal, home } = s;
  const out = { go: undefined, speed: tier.speed, face: undefined, jump: false, act: undefined, pose: POSE.stand, mem };
  if (ball.mine) {
    // --- it has the ball: to its spot, round the defender, and up for the shot
    const dGoal = dist(me, goal);
    if (mem.got === undefined) {
      mem.got = s.now;
      mem.spot = pickSpot(goal, s.mid, foe, tier, rand, s.box);
      mem.wind = undefined;
      mem.drove = dGoal > CLEAR; // picked up under the ring, it takes the ball out before it shoots
    }
    if (dGoal > CLEAR) mem.drove = true;
    out.face = goal;
    if (mem.wind !== undefined) {
      // set, ball up: nothing moves it now
      out.pose = POSE.aim;
      if (s.now >= mem.wind) {
        out.act = mem.close ? "layup" : "shoot";
        mem.got = undefined;
        mem.wind = undefined;
      }
      return out;
    }
    const held2 = s.now - mem.got;
    const dFoe = dist(me, foe);
    const atSpot = dist(me, mem.spot) < 0.7;
    const open = dFoe > 4 && dGoal <= tier.range[1] && dGoal >= tier.range[0] - 0.5; // nobody near, and neither too far nor under the ring
    if (dGoal < 2.3 && mem.drove) {
      mem.wind = s.now + Math.round(tier.windup * 0.5);
      mem.close = true;
      out.pose = POSE.aim;
      return out;
    }
    if (atSpot || (open && held2 > 20) || held2 > 150) {
      mem.wind = s.now + tier.windup;
      mem.close = false;
      out.pose = POSE.aim;
      return out;
    }
    // on the way: if the defender stands in the path, a step round them on their far side
    let go = mem.spot;
    const dx = go.x - me.x;
    const dz = go.z - me.z;
    const d = Math.hypot(dx, dz) || 1;
    const fx = foe.x - me.x;
    const fz = foe.z - me.z;
    const ahead = (fx * dx + fz * dz) / d; // how far along the path the defender is
    const off = (fx * dz - fz * dx) / d; // and how far to its side
    if (ahead > 0 && ahead < 2.6 && Math.abs(off) < 1.3) {
      const turn = off >= 0 ? 1 : -1; // pass on the side they are not
      go = held({ x: me.x + (dx / d) * 1.2 + (-dz / d) * 1.6 * turn, z: me.z + (dz / d) * 1.2 + (dx / d) * 1.6 * turn }, s.box);
    }
    out.go = go;
    out.speed = tier.speed * 0.94;
    out.pose = POSE.drive;
    return out;
  }
  mem.got = undefined;
  mem.wind = undefined;
  if (foe.ball) {
    // --- the player has it: between them and the ring it guards, a step off, and up when they go up
    const dx = home.x - s.seen.x;
    const dz = home.z - s.seen.z;
    const d = Math.hypot(dx, dz) || 1;
    // far from the ring it sags off; near it, a step away; and a player who stands still with the ball is crowded
    const idle = dist(foe, s.seen) < 0.04 * Math.max(1, tier.react);
    const gap = Math.min(d * 0.5, d > 10 ? 3.2 : idle ? 0.8 : 1.5);
    out.go = held({ x: s.seen.x + (dx / d) * gap, z: s.seen.z + (dz / d) * gap }, s.box);
    out.face = foe;
    out.pose = dist(me, foe) < 4 ? POSE.guard : POSE.run;
    if (foe.air && me.ground && dist(me, foe) < 2.6) {
      if (mem.jumpFor !== foe.air) {
        mem.jumpFor = foe.air; // one answer to each jump of theirs, a moment after it (its reactions are not instant)
        mem.jumps = rand() < tier.jumps;
        mem.jumpAt = s.now + Math.round(tier.react / 2);
      }
      if (mem.jumps && s.now >= mem.jumpAt) {
        out.jump = true;
        mem.jumps = false;
      }
    }
    if (!me.ground) out.pose = POSE.reach;
    return out;
  }
  if (ball.free && !ball.shield) {
    // --- loose: to where it is going
    const lead = ball.high ? 10 : 5;
    out.go = held({ x: ball.x + ball.vx * lead, z: ball.z + ball.vz * lead }, s.box);
    out.face = ball;
    out.pose = POSE.run;
    if (!ball.high && dist(me, ball) < s.pick) out.act = "grab";
    return out;
  }
  // --- not its ball to touch (the player's after a basket, or before the start): back to its own end
  const back = held({ x: home.x + Math.sign(s.mid.x - home.x) * 5.5, z: home.z }, s.box);
  out.go = back;
  out.face = ball.free ? ball : foe;
  out.pose = dist(me, back) > 0.6 ? POSE.run : POSE.stand;
  return out;
}
