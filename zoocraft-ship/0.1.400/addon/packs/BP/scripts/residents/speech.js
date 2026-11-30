// Teddy's speeches in the town (0.1.398; rules residents/speechRules.js). By day he is posted on the street of the
// neighbourhood ("speech"), never at the zoo, and speaks: villager noises while a player is near enough to hear, and a
// line in chat now and then. He turns to whoever comes near. At dusk he goes home.
import { system, world } from "@minecraft/server";
import { BALANCE } from "../data/balance.js";
import { residentById } from "../data/residents.js";
import { getResident, postResident, unpostResident, movePosted, residentHeld, gatherable, POST_STATE } from "./residents.js";
import { allHomes, getHome, homeWay } from "./homes.js";
import { bondLine } from "./bondRules.js";
import { SPEAKER, SPEECH_WHY, canSpeak, keepsSpeaking, speechSpot, speechNoise, noiseGap, faceYaw } from "./speechRules.js";
import { dim, message, onlinePlayers } from "../platform/mc.js";

// 0.1.400: once he is president he speaks from the white house (residents/election.js sets this)
export const speechHooks = { office: undefined };

const G = () => BALANCE.speech;
let s; // this day's speech: { nextNoise, nextLine }; never saved

const posted = (rec) => rec?.state === POST_STATE && rec.post?.why === SPEECH_WHY;

/** Whether he is out speaking now. */
export const speakingNow = () => posted(getResident(SPEAKER));

function spotFor(rec) {
  const office = speechHooks.office?.();
  if (office) return office;
  const home = getHome(rec.homeId);
  if (!home?.door || home.problem) return undefined;
  const doors = [];
  for (const h of allHomes()) if (h.id !== home.id && h.dimension === home.dimension && h.door?.outside) doors.push(h.door.outside);
  return speechSpot(homeWay(home.id)?.toGate, home.door, doors, G());
}

function nearPlayers(rec, range) {
  const out = [];
  for (const p of onlinePlayers()) {
    try {
      const d = Math.hypot(p.location.x - rec.pos.x, p.location.z - rec.pos.z);
      if (p.dimension.id === rec.dimension && d <= range) out.push({ p, d });
    } catch {
      // leaving
    }
  }
  return out.sort((a, b) => a.d - b.d);
}

/** Every other tick. */
export function tickSpeech() {
  const now = system.currentTick;
  const rec = getResident(SPEAKER);
  if (!rec) {
    s = undefined;
    return;
  }
  const g = G();
  const o = { time: world.getTimeOfDay(), g };
  if (!posted(rec)) {
    s = undefined;
    if (now % 40 >= 2 || !canSpeak({ ...o, gatherable: gatherable(rec), held: residentHeld(SPEAKER), spot: true })) return;
    const home = getHome(rec.homeId);
    const spot = spotFor(rec);
    if (spot && postResident(SPEAKER, spot.dimension ?? home.dimension, spot, SPEECH_WHY, true)) s = { nextNoise: now + 20, nextLine: now + g.lineFirst };
    return;
  }
  if (!keepsSpeaking(o)) {
    s = undefined;
    unpostResident(SPEAKER, true);
    return;
  }
  if (!s) s = { nextNoise: now + 20, nextLine: now + g.lineFirst }; // the world was reloaded mid-speech
  if (residentHeld(SPEAKER)) return; // someone is talking to him: the speech waits
  const near = nearPlayers(rec, g.hear);
  if (!near.length) return;
  if (now % 20 < 2) {
    const yaw = faceYaw(rec.pos, near[0].p.location);
    if (Math.abs((((yaw - (rec.yaw ?? 0)) % 360) + 540) % 360 - 180) > g.turn) movePosted(SPEAKER, rec.pos, yaw, false);
  }
  if (now >= s.nextNoise) {
    s.nextNoise = now + noiseGap(g);
    const n = speechNoise(g);
    try {
      dim(rec.dimension).playSound(n.sound, { x: rec.pos.x, y: rec.pos.y + 1.6, z: rec.pos.z }, { volume: g.volume, pitch: n.pitch });
    } catch {
      // unloaded
    }
  }
  if (now >= s.nextLine) {
    s.nextLine = now + g.lineEvery;
    const res = residentById(SPEAKER);
    const text = `§f${res.name}: §7"${bondLine(res, "speech")}"`;
    for (const { p, d } of near) if (d <= g.sayRange) message(p, text);
  }
}

/** Bench only. */
export function speechDebug() {
  const rec = getResident(SPEAKER);
  return { state: rec?.state, why: rec?.post?.why, time: world.getTimeOfDay(), pos: rec?.pos && [Math.round(rec.pos.x * 10) / 10, rec.pos.y, Math.round(rec.pos.z * 10) / 10], yaw: Math.round(rec?.yaw ?? 0), spot: rec && spotFor(rec), on: Boolean(s) };
}
