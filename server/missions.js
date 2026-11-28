// Notice-board missions (shared/missions.js has the posters and rules). Progress is saved per
// player in player.missions; everything is checked here: where Mango is, who is close enough to
// pick her up, how long a lone helper waited, and when she's back home with Mrs. Park.
import { getPlayer, updatePlayer } from "./store.js";
import { logEvent } from "./analytics.js";
import { addFavourTask } from "./tasks.js";
import { positionOf, playersNear, notifyPlayer, onlinePlayerIds, townNews, publicIdOfPlayer } from "./multiplayer.js";
import { award } from "./badges.js";
import { MISSIONS, MISSION_IDS, CAT_SPOTS, CAT_REACH, TEAM_REACH, SOLO_WAIT_S } from "../shared/missions.js";

const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const SHY_RESET_MS = 120_000; // a solo wait counts if the second try comes within this long

// Mango wanders: one hiding spot for the whole town, so helpers can meet there. She moves after each rescue.
let catSpot = CAT_SPOTS[Math.floor(Math.random() * CAT_SPOTS.length)];
function moveCat() {
  const others = CAT_SPOTS.filter(s => s.id !== catSpot.id);
  catSpot = others[Math.floor(Math.random() * others.length)];
  // tell everyone still looking where she is now (their client only shows her when they're close)
  for (const id of onlinePlayerIds()) if (stateOf(getPlayer(id), "lostcat").status === "active") notifyPlayer(id, "mission:cat", { spot: publicSpot() });
}
const publicSpot = () => ({ id: catSpot.id, x: catSpot.x, y: catSpot.y });

/** One mission's state for a player, with daily missions reset on a new day. */
function stateOf(player, id) {
  const m = player?.missions?.[id] || { status: "new" };
  if (MISSIONS[id].repeat === "daily" && m.status === "done" && m.day !== dayKey()) return { status: "new" };
  return m;
}

function save(playerId, id, m) {
  const player = getPlayer(playerId);
  updatePlayer(playerId, { missions: { ...(player.missions || {}), [id]: m } });
}

/** What the browser sees: each mission's status, and Mango's spot while you're looking for her. */
export function missionsView(playerId) {
  const player = getPlayer(playerId);
  if (!player) return null;
  const missions = Object.fromEntries(MISSION_IDS.map(id => [id, { status: stateOf(player, id).status }]));
  return { missions, cat: missions.lostcat.status === "active" ? publicSpot() : null };
}

export function accept(playerId, id) {
  const player = getPlayer(playerId);
  const mission = MISSIONS[id];
  if (!player || !mission) return { error: "invalid" };
  const m = stateOf(player, id);
  if (m.status === "done") return { error: mission.repeat === "daily" ? "tomorrow" : "done" };
  if (m.status === "active" || m.status === "caught") return { view: missionsView(playerId) };
  logEvent(playerId, "mission_accept", { mission: id });
  if (id === "room") {
    const taskId = addFavourTask(playerId, mission.taskTemplate);
    save(playerId, id, { status: "done", day: dayKey(), at: Date.now() });
    return { view: missionsView(playerId), taskAdded: Boolean(taskId), questActive: getPlayer(playerId)?.firstWeek?.status === "active" };
  }
  save(playerId, id, { status: "active", day: dayKey(), at: Date.now() });
  return { view: missionsView(playerId) };
}

export function giveUp(playerId, id) {
  const player = getPlayer(playerId);
  if (!player || !MISSIONS[id]) return { error: "invalid" };
  const m = stateOf(player, id);
  if (m.status !== "active" && m.status !== "caught") return { view: missionsView(playerId) };
  save(playerId, id, { status: "new" });
  logEvent(playerId, "mission_give_up", { mission: id, status: m.status });
  return { view: missionsView(playerId) };
}

function reward(playerId, id) {
  const player = getPlayer(playerId);
  const mission = MISSIONS[id];
  const helpers = player.missions?.[id]?.with || [];
  updatePlayer(playerId, { coins: (player.coins || 0) + mission.reward });
  save(playerId, id, { status: "done", day: dayKey(), at: Date.now() });
  logEvent(playerId, "mission_done", { mission: id });
  const newBadge = mission.badge ? award(playerId, mission.badge.id) : false;
  // a community mission: the whole town hears about it
  if (mission.news) townNews(mission.news, { name: player.name, with: helpers, by: publicIdOfPlayer(playerId) });
  return { mission: id, coins: mission.reward, badge: mission.badge?.id || null, newBadge };
}

/**
 * Try to pick Mango up. With another helper (who is also looking for her) next to her, it works
 * straight away for both. Alone, the first try makes her shy: try again after sitting still with
 * her for SOLO_WAIT_S seconds.
 */
export function catchCat(socketId, playerId) {
  const player = getPlayer(playerId);
  const m = stateOf(player, "lostcat");
  if (m.status !== "active") return { error: "not looking" };
  const pos = positionOf(socketId);
  if (!pos || Math.hypot(pos.x - catSpot.x, pos.y - catSpot.y) > CAT_REACH + 20) return { error: "far" };

  const helpers = playersNear(catSpot.x, catSpot.y, TEAM_REACH)
    .filter(p => p.playerId !== playerId && stateOf(getPlayer(p.playerId), "lostcat").status === "active");
  const now = Date.now();
  if (helpers.length) {
    const team = [playerId, ...new Set(helpers.map(h => h.playerId))];
    const names = team.map(id => getPlayer(id)?.name || "?");
    for (const id of team) {
      save(id, "lostcat", { ...stateOf(getPlayer(id), "lostcat"), status: "caught", how: "team", with: names.filter(x => x !== getPlayer(id)?.name) });
      logEvent(id, "mission_cat_caught", { how: "team", team: team.length });
      if (id !== playerId) notifyPlayer(id, "mission:caught", { how: "team", with: names.filter(x => x !== getPlayer(id)?.name), view: missionsView(id) });
    }
    moveCat();
    return { caught: true, how: "team", with: names.slice(1), view: missionsView(playerId) };
  }
  if (!m.shyAt || now - m.shyAt > SHY_RESET_MS) {
    save(playerId, "lostcat", { ...m, shyAt: now });
    return { shy: true, wait: SOLO_WAIT_S };
  }
  const waited = (now - m.shyAt) / 1000;
  if (waited < SOLO_WAIT_S - 1) return { shy: true, wait: Math.ceil(SOLO_WAIT_S - waited) };
  save(playerId, "lostcat", { ...m, status: "caught", how: "solo", shyAt: null });
  logEvent(playerId, "mission_cat_caught", { how: "solo", team: 1 });
  moveCat();
  return { caught: true, how: "solo", view: missionsView(playerId) };
}

/** A co-op task was finished: that's the language exchange done. */
export function coopDone(playerId) {
  const player = getPlayer(playerId);
  if (!player || stateOf(player, "exchange").status !== "active") return null;
  const done = reward(playerId, "exchange");
  notifyPlayer(playerId, "mission:done", { ...done, view: missionsView(playerId) });
  return done;
}

// ---------------------------------------------------------------- what the characters know
/** Extra instructions for a character, from the player's missions (or ""). */
export function missionPromptBlock(playerId, npcId, roleReversal = false) {
  const player = getPlayer(playerId);
  if (!player || roleReversal) return "";
  const cat = stateOf(player, "lostcat").status;
  if (npcId === "landlord") {
    if (cat === "caught") {
      return "# Good news (most important right now)\nThe person has found your lost cat Mango (orange, blue collar with a bell) and is holding her in their arms right now! " +
        "You notice Mango the moment they walk in: react with relief and joy straight away (even in your greeting), take her and thank them warmly. Keep it short and natural.";
    }
    if (cat === "active") {
      return "# Your cat is missing\nYour orange cat Mango (blue collar with a little bell) slipped out this morning and you're worried. If the person mentions a cat or Mango, " +
        "thank them for helping look, say she's shy with strangers, and that someone in town may have seen her. You don't know where she is.";
    }
    return "";
  }
  if (cat === "active") {
    return `# Something you noticed today (only if asked)\nA little while ago you saw an orange cat with a blue collar: ${catSpot.clue}. ` +
      "If the person asks whether you've seen a cat (or a lost pet, or Mango), tell them where you saw her, in one or two simple sentences. Don't bring it up yourself.";
  }
  return "";
}

/** After a character's turn: Mango is home once the player has said something to Mrs. Park. */
export function missionAfterTurn(playerId, npcId, playerTurns) {
  if (npcId !== "landlord" || playerTurns < 1) return null;
  const player = getPlayer(playerId);
  if (stateOf(player, "lostcat").status !== "caught") return null;
  return reward(playerId, "lostcat");
}
