// How a ball moves in the Sports dimension (0.1.408; pure). The game's own physics would drag a thrown ball to a stop
// in the air, so a ball has no gravity of its own (BP/entities/ball.json): every tick the script gives it the move it
// wants, the game makes that move as far as blocks let it, and what it was NOT let do is how a bounce is known.
// MEASURED on Mojang's server 1.26.66: an entity with has_gravity false that is given clearVelocity() and one
// applyImpulse(v) each tick moves by exactly v that tick, and stops dead against a block on the axis that met it.

/** The numbers every ball shares; a kind (BALLS) changes some. Speeds are blocks a tick. */
export const BALL = {
  g: 0.04, // the fall added to a ball's speed each tick
  radius: 0.2, // half its collision box
  floor: 0.72, // of its speed kept by a bounce off a floor
  wall: 0.6, // ... off a wall or a ceiling
  skid: 0.86, // of its sideways speed kept by a bounce off a floor
  roll: 0.955, // ... kept each tick it rolls
  settle: 0.1, // a landing slower than this stays down
  still: 0.012, // a roll slower than this has stopped
  max: 1.5, // the fastest a ball may be asked to go: under one and a half blocks a tick nothing thin is skipped
};

/** The balls: a number for the entity's kind property (its shape and skin), and what differs from BALL. */
export const BALLS = {
  basketball: { kind: 0, name: "Basketball" },
  dodgeball: { kind: 1, name: "Dodgeball", g: 0.025, floor: 0.6, wall: 0.5 }, // rubber, thrown flat and hard
  kickball: { kind: 2, name: "Kickball", g: 0.03, floor: 0.5, skid: 0.78, roll: 0.94 }, // big and light: it hangs in the air, and dies in the grass
  flag: { kind: 3, name: "Flag" }, // 0.1.411: the two flags of capture the flag are bodies of the same kind: they rest, or are carried (ball.js)
  flag_away: { kind: 4, name: "Flag" },
  volleyball: { kind: 5, name: "Volleyball", g: 0.028, floor: 0.3, wall: 0.25, skid: 0.3, roll: 0.7 }, // 0.1.412: light, and dead on the sand and in the net
  puck: { kind: 7, name: "Puck", max: 1.4 }, // 0.1.414: the hockey puck never moves on its own: its game works out its way and carries it (sports/hockey.js)
  football: { kind: 8, name: "Football", g: 0.035, floor: 0.45, wall: 0.4, skid: 0.6, roll: 0.8 }, // 0.1.415: it hangs a little in a long pass, and dies on the turf
  soccer: { kind: 6, name: "Soccer Ball", floor: 0.5, wall: 0.55, skid: 0.85, roll: 0.965 }, // 0.1.413: it runs on the turf, and comes off the boards
};

const EPS = 1e-4;
const len = (v) => Math.hypot(v.x, v.y, v.z);
const flat = (v) => Math.hypot(v.x, v.z);

/**
 * One tick of a ball in the open. `asked` is the move it was given last tick and `moved` the move the game made of it;
 * `grounded` is whether it was lying on a floor. Returns the move to ask for now, and what happened:
 * hit "floor" | "wall" | "roof" | undefined (the hardest thing met), `speed` it met it at, and `stopped` once a
 * grounded ball has rolled to rest (it then needs no more moves until something sends it off again).
 */
export function ballStep(asked, moved, grounded = false, k = BALL) {
  const v = { x: asked.x, y: asked.y, z: asked.z };
  const met = { x: Math.abs(moved.x - asked.x) > EPS, y: Math.abs(moved.y - asked.y) > EPS, z: Math.abs(moved.z - asked.z) > EPS };
  let hit;
  let speed = 0;
  let down = false;
  if (met.x) {
    speed = Math.abs(asked.x);
    v.x = -asked.x * k.wall;
    hit = "wall";
  }
  if (met.z) {
    if (Math.abs(asked.z) > speed) speed = Math.abs(asked.z);
    v.z = -asked.z * k.wall;
    hit = "wall";
  }
  if (met.y && asked.y < 0) {
    if (-asked.y <= k.settle) {
      down = true; // too slow to come up again: it lies there
    } else {
      v.y = -asked.y * k.floor;
      v.x *= k.skid;
      v.z *= k.skid;
      if (-asked.y > speed) {
        speed = -asked.y;
        hit = "floor";
      }
    }
  } else if (met.y) {
    v.y = -asked.y * k.wall;
    if (asked.y > speed) {
      speed = asked.y;
      hit = "roof";
    }
  }
  if (down) {
    v.x *= k.roll;
    v.z *= k.roll;
    // The small fall it keeps asking for is how it finds out the floor has ended.
    v.y = -k.g;
    const stopped = flat(v) < k.still;
    if (stopped) v.x = v.z = 0;
    return { v, hit: grounded ? hit : hit ?? "land", speed, grounded: true, stopped };
  }
  v.y -= k.g;
  return { v: capped(v, k.max), hit, speed, grounded: false, stopped: false };
}

/** A move no faster than `max`. */
export function capped(v, max = BALL.max) {
  const s = len(v);
  return s > max ? { x: (v.x / s) * max, y: (v.y / s) * max, z: (v.z / s) * max } : v;
}

/**
 * The throw that carries a ball from `from` to `to` in a lobbed arc that tops out `lift` above the higher of the
 * two. Returns the first move and the number of ticks the flight takes. A ball's moves are v, v - g, v - 2g ...
 * (ballStep takes the fall off after each move), so after n moves it has risen n*vy - g*n*(n-1)/2.
 */
export function arcTo(from, to, lift = 1.5, k = BALL) {
  const top = Math.max(from.y, to.y) + Math.max(0.2, lift);
  const up = Math.sqrt((2 * (top - from.y)) / k.g);
  const down = Math.sqrt((2 * (top - to.y)) / k.g);
  const n = Math.max(4, Math.round(up + down));
  return { v: { x: (to.x - from.x) / n, y: (to.y - from.y + (k.g * n * (n - 1)) / 2) / n, z: (to.z - from.z) / n }, ticks: n };
}

/** Where a ball thrown with first move `v` from `from` is after `n` moves, nothing in its way. */
export function flightAt(from, v, n, k = BALL) {
  return { x: from.x + v.x * n, y: from.y + v.y * n - (k.g * n * (n - 1)) / 2, z: from.z + v.z * n };
}

/**
 * The throw that carries a ball from `from` to `to` in exactly `n` moves: the thrower chooses how long the ball is in
 * the air (a hard flat throw, or a slow high one), and this is the first move that makes it so.
 */
export function lobIn(from, to, n, k = BALL) {
  const t = Math.max(1, Math.round(n));
  return { x: (to.x - from.x) / t, y: (to.y - from.y + (k.g * t * (t - 1)) / 2) / t, z: (to.z - from.z) / t };
}

/** A straight throw along a look direction (a unit vector) at `speed`, lifted a little so it carries. */
export function throwAlong(dir, speed, loft = 0.12) {
  return capped({ x: dir.x * speed, y: dir.y * speed + loft, z: dir.z * speed });
}

// ---------------------------------------------------------------------------------------------------------------
// A hoop's rim: a ring lying flat, `r` from its middle to the middle of its bar. The ball is a sphere against it.

/** The numbers of a rim. */
export const RIM = { r: 0.45, bar: 0.04, bounce: 0.55, clean: 0.2, step: 0.06 };

/** The nearest point of a rim's ring to a point (the ring's middle has none: any is taken). */
function ringPoint(rim, p, r) {
  const dx = p.x - rim.x;
  const dz = p.z - rim.z;
  const d = Math.hypot(dx, dz);
  return d < EPS ? { x: rim.x + r, y: rim.y, z: rim.z } : { x: rim.x + (dx / d) * r, y: rim.y, z: rim.z + (dz / d) * r };
}

/**
 * A ball's next move past a rim. `c` is the ball's middle now and `v` the move it wants. Walks the move in short
 * steps and returns the first thing that happens:
 *   { kind: "rim", f, v }    it meets the ring a fraction f of the way: make only that much of the move, then go on with v
 *   { kind: "score", f, v, clean }   its middle drops through the ring: clean when well inside (a swish)
 *   { kind: "under", f, v }  it comes up into the net from below, and is sent back down
 *   undefined                nothing
 */
export function rimMeet(c, v, rim, ball = BALL, k = RIM) {
  const far = len(v);
  if (far < EPS) return undefined;
  // Nowhere near: the usual case, answered cheaply.
  const reach = k.r + ball.radius + k.bar + far;
  if (Math.abs(c.x - rim.x) > reach || Math.abs(c.z - rim.z) > reach || Math.abs(c.y - rim.y) > ball.radius + k.bar + far) return undefined;
  const steps = Math.max(1, Math.ceil(far / k.step));
  const touch = ball.radius + k.bar;
  let py = c.y;
  for (let i = 1; i <= steps; i++) {
    const f = i / steps;
    const p = { x: c.x + v.x * f, y: c.y + v.y * f, z: c.z + v.z * f };
    const q = ringPoint(rim, p, k.r);
    const n = { x: p.x - q.x, y: p.y - q.y, z: p.z - q.z };
    const d = len(n);
    if (d < touch) {
      const along = d < EPS ? -1 : (v.x * n.x + v.y * n.y + v.z * n.z) / d;
      if (along < 0) {
        // Moving into the bar: off it, with some of the speed lost.
        const s = d < EPS ? { x: 0, y: 1, z: 0 } : { x: n.x / d, y: n.y / d, z: n.z / d };
        const j = (1 + k.bounce) * along;
        return { kind: "rim", f, v: { x: v.x - j * s.x, y: v.y - j * s.y, z: v.z - j * s.z } };
      }
    }
    const inside = Math.hypot(p.x - rim.x, p.z - rim.z);
    if (inside < k.r - k.bar) {
      if (py >= rim.y && p.y < rim.y) {
        // Through the ring and into the net, which takes most of its sideways speed.
        return { kind: "score", f, clean: inside <= k.clean, v: { x: v.x * 0.2, y: Math.max(v.y, -0.3), z: v.z * 0.2 } };
      }
      // up into the net from below: stopped short of the ring (so it never counts on its way back down)
      if (py < rim.y && p.y >= rim.y) return { kind: "under", f: (i - 1) / steps, v: { x: v.x * 0.5, y: -Math.abs(v.y) * 0.3, z: v.z * 0.5 } };
    }
    py = p.y;
  }
  return undefined;
}

// ---------------------------------------------------------------------------------------------------------------
// A shot at a hoop. Nobody steers the power: the arc is worked out, and what the shooter did decides how far from the
// middle of the ring it is aimed. A shot let go at the top of a jump, standing still, looking at the hoop, goes in.

/** The numbers of a shot. */
export const SHOT = {
  cone: 22, // degrees either side of straight at the hoop that still count as shooting at it
  far: 18, // the farthest a hoop is shot at from
  aim: 0.5, // of a look that is off to one side that the shot is off by
  best: 0.003, // the scatter, as a part of the distance, of a perfect release
  worst: 0.055, // ... added to it by the worst one
  run: 0.022, // ... added by shooting at a full run
  guarded: 0.02, // ... added with a defender in the shooter's face
  set: 0.55, // the quality of a shot from the floor
  perfect: 0.13, // a jump shot let go with this little rise or fall left is perfect (three ticks at the top of a jump)
  jump: 0.42, // the speed a jump starts with
  fullRun: 0.25, // the sideways speed that counts as a full run
  arc: 7, // the distance out to the three point line; past it the scatter grows
  dunk: 1.7, // within this of the ring, and high enough, the ball is put straight down
  dunkRise: 0.85, // how far off the floor the shooter's feet must be for that
  lift: 1.1, // the arc's top above the ring, close in
  liftPer: 0.14, // ... and more for each block of distance
};

/** How well timed a release was, 0 to 1: `vy` is the shooter's own rise or fall, `air` whether they had jumped. */
export function releaseQuality(vy, air, k = SHOT) {
  if (!air) return k.set;
  const off = Math.abs(vy);
  if (off <= k.perfect) return 1;
  return Math.max(0, 1 - (off - k.perfect) / (k.jump - k.perfect)) * 0.9;
}

/** The scatter of a shot as a part of its distance: the spread of where it comes down round where it was aimed. */
export function shotScatter({ quality, run = 0, guarded = false, dist }, k = SHOT) {
  const speed = Math.min(1, Math.max(0, run / k.fullRun));
  let s = k.best + k.worst * (1 - Math.max(0, Math.min(1, quality))) + k.run * speed + (guarded ? k.guarded : 0);
  if (dist > k.arc) s *= (dist / k.arc) ** 2;
  return s;
}

/** The chance a shot with scatter `s` (a part of the distance) from `dist` goes in clean, its aim true. */
export function makeChance(s, dist, rim = RIM) {
  const spread = s * dist;
  const hole = rim.r - rim.bar - BALL.radius + 0.03;
  return spread < EPS ? 1 : 1 - Math.exp(-(hole * hole) / (2 * spread * spread));
}

/** The angle, in degrees, a look (yaw as the game gives it: 0 is south, 90 west) is off from straight at a point. */
export function yawOff(from, yaw, to) {
  const want = (Math.atan2(-(to.x - from.x), to.z - from.z) * 180) / Math.PI;
  let off = want - yaw;
  while (off > 180) off -= 360;
  while (off < -180) off += 360;
  return off;
}

/**
 * Where a shot is aimed: the ring's middle, moved sideways by the look's error and scattered by the release.
 * `rand` gives numbers in [0, 1). Returns the point (at the ring's height) and how far off the middle it is.
 */
export function shotTarget({ from, rim, off = 0, scatter, rand = Math.random }, k = SHOT) {
  const dx = rim.x - from.x;
  const dz = rim.z - from.z;
  const dist = Math.hypot(dx, dz) || 1;
  // sideways (to the shooter's right is +) and along the line of the shot
  const side = dist * Math.sin((off * Math.PI) / 180) * k.aim;
  const spread = scatter * dist;
  const r = spread * Math.sqrt(-2 * Math.log(1 - rand() * 0.9999));
  const a = rand() * Math.PI * 2;
  const across = side + r * Math.cos(a);
  const along = r * Math.sin(a);
  const ux = dx / dist;
  const uz = dz / dist;
  const x = rim.x + ux * along - uz * across;
  const z = rim.z + uz * along + ux * across;
  return { x, y: rim.y, z, miss: Math.hypot(x - rim.x, z - rim.z) };
}

/** The first move of a shot from `from` (the ball's middle) at a target by a hoop, and its flight time in ticks. */
export function shotArc(from, target, k = SHOT) {
  const dist = Math.hypot(target.x - from.x, target.z - from.z);
  return arcTo(from, target, k.lift + k.liftPer * dist);
}

/** Whether a shooter is placed to put the ball straight down through a ring: close, and high off the floor. */
export function canDunk(feet, floorY, rim, k = SHOT) {
  return Math.hypot(feet.x - rim.x, feet.z - rim.z) <= k.dunk && feet.y - floorY >= k.dunkRise;
}
