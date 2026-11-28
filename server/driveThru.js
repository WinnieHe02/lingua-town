// The drive-through (places/drivethru.js): borrowing a car, which "station" you're talking from
// (the speaker box, the pickup window, or on foot), what the crew member is told at each one,
// the crackly speaker (some words come through as ▒▒▒ from Intermediate), and the order that
// travels from the speaker to the window. Everything is checked here, from the server's copy of
// your position and whether you're in a car.
import { DRIVE_THRU } from "../shared/places.js";
import { consumableById } from "../shared/consumables.js";
import { positionOf, setCar, inCar } from "./multiplayer.js";
import { logEvent } from "./analytics.js";

const D = DRIVE_THRU?.drive || null;
export const DRIVE_NPC = DRIVE_THRU?.characters?.find(c => c.stations)?.id || null;
const PARK_REACH = 80;
const ORDER_TTL_MS = 15 * 60_000;

const near = (pos, pt, r) => pos && Math.hypot(pos.x - pt.x, pos.y - pt.y) <= r;

/** Get into a car at a parking spot. */
export function enterCar(socketId, playerId) {
  if (!D) return { error: "none" };
  const pos = positionOf(socketId);
  const spot = D.parking.find(s => near(pos, s, PARK_REACH));
  if (!spot) return { error: "far" };
  setCar(socketId, true);
  logEvent(playerId, "drivethru_car", { on: true });
  return { ok: true, spot };
}

/** Get out (and leave the car where it is: it drives itself back to its spot). */
export function exitCar(socketId, playerId) {
  if (!inCar(socketId)) return { ok: true };
  setCar(socketId, false);
  logEvent(playerId, "drivethru_car", { on: false });
  return { ok: true };
}

/** Where you're talking to the crew from: "speaker" / "window" (in a car), "foot" (walked up), or null. */
export function stationFor(socketId) {
  if (!D) return null;
  const pos = positionOf(socketId), car = inCar(socketId);
  if (near(pos, D.speaker, D.speaker.r + 30)) return car ? "speaker" : "foot";
  if (near(pos, D.window, D.window.r + 30)) return car ? "window" : "foot";
  return null;
}

// What was ordered at the speaker, waiting at the window: playerId -> { summary, at }.
const pending = new Map();
const pendingOf = playerId => {
  const o = pending.get(playerId);
  if (o && Date.now() - o.at > ORDER_TTL_MS) { pending.delete(playerId); return null; }
  return o || null;
};

export const OPENINGS = {
  speaker: null, // the persona's own opening ("A car pulls up to the speaker box.")
  window: "[The customer's car pulls up to the pickup window.]",
  foot: "[Someone WALKS up to the drive-through on foot. There's no car.]",
};

/** What the crew member is told about where the customer is. */
export function stationPromptBlock(session, player) {
  const s = session.station;
  if (s === "speaker") {
    return `# Where you are: the speaker box (most important)
You can't see the customer: you're talking through your headset to someone in a car at the speaker box, and there's a line of cars.
Keep it quick and friendly, the way real drive-through crew talk. Take the order, read it back, and say the total.
Nothing is handed over here. Never ask "for here or to go": at a drive-through everything is to go.
When the order is complete and they've confirmed it, tell them the total and to pull forward to the window, and set
"order_confirmed": true with "order_summary": the order as you understood it (items, sizes, options, total), in English.
Otherwise "order_confirmed": false and "order_summary": "".
${player.level >= 2 ? "The speaker crackles and some of your words won't come through. " : ""}If they ask you to repeat, or say they didn't hear or understand, repeat or rephrase more slowly and clearly and set "repeating": true (otherwise false).`;
  }
  if (s === "window") {
    const o = pendingOf(session.playerId);
    return `# Where you are: the pickup window (most important)
The customer has just driven up to your window. ${o
    ? `At the speaker they ordered: ${o.summary}.`
    : "They haven't ordered at the speaker yet: kindly ask them to order at the speaker box first, unless it's a quick single drink and nobody's waiting, then you may take it here."}
Greet them, confirm the total, take payment (card or cash; it goes through), then hand over the order with a receipt:
whenever you say "here you go" / "here's your order", that same turn must fill item_delivered (deliver: true).
If what you hand over isn't what they wanted and they say so, apologise and fix it.`;
  }
  if (s === "foot") {
    return `# Where you are: someone on foot (most important)
This person WALKED up to the drive-through without a car. Like many US drive-throughs, your company doesn't serve pedestrians
at the drive-through (it's for safety, and the window and payment are set up for cars). Politely say you can't serve them here,
and tell them they can borrow a car from the customer parking spot to use the drive-through. Don't take an order and don't hand
anything over. Keep it short, kind and a little apologetic.`;
  }
  return "";
}

/** A planned mix-up at the drive-through (instead of the general "noisy café" one), or "". */
export function mishearBlock(session) {
  const wrong = session.mishearAs && consumableById(session.mishearAs);
  if (!wrong) return "";
  const name = wrong.name.en.replace(/\s*\(.*\)$/, ""); // "Glazed donut (in a bag)" → "Glazed donut"
  if (session.station === "speaker") {
    return `# The speaker is crackly today (most important for their first order)
You MISHEAR one item of the customer's first order: you honestly believe they asked for "${name}" instead. Read that misheard
version back confidently. Rate their message normally; it's the speaker's fault, not theirs. If they correct you, apologise and fix it.`;
  }
  if (session.station === "window") {
    return `# A mix-up in the kitchen (most important for the first thing you hand over)
In the rush, the bag you grab is wrong: the first item you hand over is "${name}" (hand over item "${wrong.id}" with a receipt
for what they ordered). You don't notice. If they point it out, apologise warmly and hand over the right item.`;
  }
  return "";
}

/** Whether this conversation gets a planned mix-up, and which item. */
export function mishearFor(station, player, pickMishear) {
  if (station === "speaker" && player.level >= 2 && Math.random() < 0.3) return pickMishear(DRIVE_THRU.id);
  if (station === "window" && Math.random() < 0.3) return pickMishear(DRIVE_THRU.id);
  return null;
}

/** Extra JSON fields the crew member fills in at the speaker. */
export const SPEAKER_FIELDS = {
  properties: {
    order_confirmed: { type: "boolean" },
    order_summary: { type: "string" },
    repeating: { type: "boolean" },
  },
  required: ["order_confirmed", "order_summary", "repeating"],
};

/** After a turn: remember a confirmed order for the window; note repetitions and hand-overs. */
export function afterStationTurn(session, turn, delivered) {
  if (session.station === "speaker") {
    if (turn.order_confirmed && turn.order_summary) {
      const first = !pendingOf(session.playerId);
      pending.set(session.playerId, { summary: String(turn.order_summary).slice(0, 300), at: Date.now() });
      if (first) logEvent(session.playerId, "drivethru_order", { level: session.task?.level ?? null });
    }
    if (turn.repeating) logEvent(session.playerId, "drivethru_repeat", {});
  }
  if (session.station === "window" && delivered.length) pending.delete(session.playerId);
}

// ---------------------------------------------------------------- the crackly speaker
const RATE = { 2: 0.14, 3: 0.22 };
const MAX_GARBLED = 3;
const segmenters = new Map();
const segmenter = lang => {
  if (!segmenters.has(lang)) segmenters.set(lang, new Intl.Segmenter(lang, { granularity: "word" }));
  return segmenters.get(lang);
};

/**
 * What the customer hears through the speaker: from Intermediate, a few words are lost to static
 * (▒▒▒). A repetition they asked for comes through (almost) clearly. Beginners always hear clearly.
 */
export function garble(text, level, target, repeating) {
  const rate = (RATE[level] || 0) * (repeating ? (level >= 3 ? 0.35 : 0) : 1);
  if (!rate) return text;
  const segs = [...segmenter(target).segment(text)];
  const words = segs.filter(s => s.isWordLike);
  if (words.length < 4) return text;
  let budget = repeating ? 1 : MAX_GARBLED, out = ""; // a repetition they asked for loses at most one word
  segs.forEach((s, i) => {
    const lost = s.isWordLike && i > 0 && budget > 0 && Math.random() < rate;
    if (lost) budget--;
    out += lost ? "▒".repeat(Math.min(3, Math.max(2, [...s.segment].length))) : s.segment;
  });
  return out;
}

export const isDriveNpc = npcId => Boolean(DRIVE_NPC) && npcId === DRIVE_NPC;
