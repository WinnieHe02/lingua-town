// The town's shared daily goal: every finished task (with a character, a First Week step or a
// co-op) counts toward one number for the whole town. When it's reached, the evening street
// market opens for the rest of the day: stalls on the street, a vendor to talk to, and a dusk sky.
// There are no leaderboards: nobody's personal share is shown, only the town's total.
import { getTown, setTown } from "./store.js";
import { eventsNow } from "./events.js";
import { logEvent } from "./analytics.js";

const GOAL = Number(process.env.TOWN_GOAL) || 20;
let io = null;

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

let lastEvents = "";
export function initTown(server) {
  io = server;
  lastEvents = eventsNow().join(",");
  // Rain comes and goes by the hour, holidays by the day: tell everyone when that changes.
  setInterval(() => {
    const now = eventsNow().join(",");
    if (now !== lastEvents) { lastEvents = now; io.emit("town:state", townState()); console.log(`[town] events: ${now || "none"}`); }
  }, 60_000);
}

/** Today's state (a new day starts from zero). */
function current() {
  const t = getTown();
  if (t?.day === today()) { t.goal = GOAL; return t; } // the goal can be changed in .env (TOWN_GOAL)
  return setTown({ day: today(), count: 0, goal: GOAL, marketAt: null });
}

export function townState() {
  const t = current();
  return { count: Math.min(t.count, t.goal), goal: t.goal, market: Boolean(t.marketAt), events: eventsNow() };
}

export const marketOpen = () => Boolean(current().marketAt);

/** Something was finished somewhere in town. */
export function contribute(n = 1) {
  const t = current();
  const wasOpen = Boolean(t.marketAt);
  t.count += n;
  if (!wasOpen && t.count >= t.goal) {
    t.marketAt = Date.now();
    console.log(`[town] goal reached (${t.count}/${t.goal}): the evening market is open`);
    logEvent(null, "market_opened", { goal: t.goal });
  }
  setTown(t);
  io?.emit("town:state", { ...townState(), opened: !wasOpen && Boolean(t.marketAt) });
}
