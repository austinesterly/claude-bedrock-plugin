// What the games of the Sports dimension share in the game itself (0.1.409): the ball a player holds, which is an
// item locked into their hand that goes back to being a ball the moment it is used; sounds; things said once in a while.
import { system, ItemStack, ItemLockMode } from "@minecraft/server";
import { reportError } from "../core/log.js";
import { message } from "../platform/mc.js";
import { sportsDimension } from "./hub.js";

const uses = new Map(); // ball item id -> (player, release) => void

/** A game says what happens when its ball is used in a hand. */
export function onBallUse(itemId, fn) {
  uses.set(itemId, fn);
}

/**
 * The component every ball item carries (main.js registers it as zoocraft:game_ball). The use reads the thrower's own
 * rise or fall at once, since the timing of a release is a skill, and the game lets go on the next tick.
 */
export function gameBallComponent() {
  return {
    onUse(e) {
      const player = e.source;
      if (player?.typeId !== "minecraft:player") return;
      const fn = uses.get(e.itemStack?.typeId);
      if (!fn) return;
      let release;
      try {
        const v = player.getVelocity();
        release = { vy: v.y, air: !player.isOnGround, run: Math.hypot(v.x, v.z) };
      } catch {
        return;
      }
      system.runTimeout(() => {
        try {
          fn(player, release);
        } catch (error) {
          reportError("ball throw", error);
        }
      }, 1);
    },
  };
}

const container = (player) => player.getComponent("minecraft:inventory")?.container;

/** The slot a player holds a game's ball in, or -1. */
export function ballSlot(player, itemId) {
  try {
    const inv = container(player);
    for (let i = 0; inv && i < inv.size; i++) if (inv.getItem(i)?.typeId === itemId) return i;
  } catch {
    // gone
  }
  return -1;
}

/** A game's ball taken out of a player's pockets, wherever it is. */
export function takeBall(player, itemId) {
  try {
    const inv = container(player);
    for (let i = 0; inv && i < inv.size; i++) if (inv.getItem(i)?.typeId === itemId) inv.setItem(i, undefined);
  } catch {
    // gone
  }
}

/**
 * A player picks a ball up: into the hand they are using, what was there moved to a free slot. Returns true, or
 * false with no free slot to move it to (nothing is ever dropped or lost to make room).
 */
export function handBall(player, itemId) {
  try {
    const inv = container(player);
    if (!inv) return false;
    const slot = player.selectedSlotIndex;
    if (inv.getItem(slot)) {
      const free = inv.firstEmptySlot();
      if (free === undefined) return false;
      inv.moveItem(slot, free, inv);
    }
    const stack = new ItemStack(itemId, 1);
    stack.lockMode = ItemLockMode.inventory;
    inv.setItem(slot, stack);
    return true;
  } catch (error) {
    reportError("ball in hand", error);
    return false;
  }
}

/** A sound in the Sports dimension. */
export function sound(id, at, volume = 1, pitch = 1) {
  try {
    sportsDimension()?.playSound(id, at, { volume, pitch });
  } catch {
    // unloaded
  }
}

/** Something said to a player, at most once every `every` ticks for its `key` (`told` is the game's own Map). */
export function sayOnce(told, player, text, key, every = 0) {
  if (key) {
    const k = `${player.id}:${key}`;
    const now = system.currentTick;
    if (now - (told.get(k) ?? -1e9) < every) return;
    told.set(k, now);
  }
  message(player, text);
}
