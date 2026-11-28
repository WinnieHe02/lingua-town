// Rolling tasks: a player always has a few active tasks at different places. Finishing
// (or swapping) one replaces it with a new one straight away — no days, time just flows.
// Also: variables, complications, coins (with diminishing returns over real time) and unlocks.
import { cleanLook } from "../shared/items.js";
import { publicHome } from "./housing.js";
import { bagState } from "./deliveries.js";
import { getPlayer, updatePlayer } from "./store.js";
import { questTasks, isQuestTask, questTaskDone, publicQuest } from "./firstWeek.js";
import { contribute } from "./town.js";
import { logEvent } from "./analytics.js";
import { award } from "./badges.js";
import { shownBadgeOf } from "../shared/badges.js";
import { researchState } from "./research.js";
import { tutorialState } from "./tutorial.js";
import { ticketsOf } from "./ramen.js";
import { goodsOf } from "./anime.js";

import { TASK_TEMPLATES, PLACE_IDS, characterAt, districtOfPlace } from "../shared/places.js";
import { districtOfPlayer } from "./measure.js";
import { TASK_MIX, interestsOf, INTEREST_IDS } from "../shared/taskMix.js";
import { fwOf } from "./firstWeek.js";

// Task templates live with their place: places/<id>.js → tasks.
const TEMPLATES = TASK_TEMPLATES;

/** Who you do a task at each place with. */
export const SCENE_NPC = Object.fromEntries(PLACE_IDS.filter(characterAt).map(id => [id, characterAt(id)]));
const NPC_SCENE = Object.fromEntries(Object.entries(SCENE_NPC).map(([s, n]) => [n, s]));

const ACTIVE_TASKS = 3;
const BASE_COINS = { 1: 10, 2: 20, 3: 35 };
const COMPLICATION_CHANCE = { 1: 0.35, 2: 0.6, 3: 0.7 };
const REPEAT_WINDOW_MS = 60 * 60 * 1000; // repeating a template within an hour pays less
const HISTORY_LIMIT = 200;
const UNLOCK_AVG = 2.5;   // average communication score over the last 3 tasks needed to unlock the next level
const UNLOCK_WINDOW = 3;

const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const templateById = id => TEMPLATES.find(t => t.id === id);
const newId = () => `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// Fill {placeholders}. A var value is either a plain string or { en, zh, ja, ko, es }.
export function fill(text, vars, lang) {
  return text.replace(/\{(\w+)\}/g, (m, k) => {
    const v = vars[k];
    if (v == null) return m;
    return typeof v === "string" ? v : v[lang] ?? v.en;
  });
}

function makeInstance(template) {
  const vars = {};
  for (const [name, options] of Object.entries(template.vars || {})) vars[name] = pick(options);
  const complication = template.complications?.length && Math.random() < COMPLICATION_CHANCE[template.level]
    ? pick(template.complications)
    : null;
  return {
    id: newId(),
    templateId: template.id,
    scene: template.scene,
    npcId: template.npc || SCENE_NPC[template.scene], // a task can be with another character at the place (e.g. the fan-sign)
    level: template.level,
    vars,
    complication: complication ? fill(complication, vars, "en") : null,
    createdAt: Date.now(),
  };
}

// Weight templates toward the player's (unlocked) level. Harder levels stay locked until earned.
function weightFor(template, level) {
  const diff = template.level - level;
  if (diff > 0) return 0;
  return { 0: 6, [-1]: 2, [-2]: 1 }[diff] ?? 0;
}

function weightedPick(items, weights) {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

// ---------------------------------------------------------------- recommendations (shared/taskMix.js)
// Which tasks you get depends on your stage, the language you're learning and your interests:
//  - new players (tutorial, or First Week not finished / not started): main-town tasks only;
//  - after the First Week (finished, skipped or paused): your home area (Little Tokyo for Japanese, K-Town
//    for Korean, the main town otherwise) gets most of the list, everyday main-town tasks the rest, and
//    tasks from other districts come in rarely as "explore" tasks (at most one at a time);
//  - interests (picked, done, time spent, "Not interested") raise or lower a task's weight, across districts.
// Walking or riding into your home district puts tasks there first.
const LOCAL_TASKS = TASK_MIX.localWhenInside;
const districtNow = player => districtOfPlayer(player.id) || "main";
const homeOf = player => TASK_MIX.homeDistrict[player.target] || "main";
/** "new" (main-town tasks only) or "settled". A paused First Week counts as skipped. */
export function stageOf(player) {
  const tutorialDone = player.tutorial ? player.tutorial.done : (player.history || []).length > 0;
  const fw = fwOf(player).status;
  return !tutorialDone || fw === "new" || fw === "active" ? "new" : "settled";
}
/** home / everyday / explore (or null: not offered at this stage). */
function bucketOf(template, player, stage) {
  const district = districtOfPlace(template.scene), home = homeOf(player);
  if (stage === "new") return district === "main" ? "home" : null;
  if (home === "main") return district === "main" ? "home" : "explore";
  return district === home ? "home" : district === "main" ? "everyday" : "explore";
}
const ruleOf = (player, stage) => (stage === "new" ? "new" : homeOf(player) === "main" ? "settledMainTown" : "settledDistrict");
// your home district is the district your language belongs to, and you're standing in it
const isLocal = (t, district, player) => district !== "main" && districtOfPlace(t.scene) === district && (!player || homeOf(player) === district);

/** Your interest score per category: what you picked, what you do (tasks done, time at places), "Not interested". */
export function interestScores(player) {
  const I = TASK_MIX.interest, B = TASK_MIX.behaviour;
  const done = {}, minutes = {};
  for (const h of player.history || []) { const t = templateById(h.templateId); if (t) for (const c of interestsOf(t)) done[c] = (done[c] || 0) + 1; }
  for (const [place, secs] of Object.entries(player.placeTime || {})) for (const c of interestsOf({ id: "", scene: place })) minutes[c] = (minutes[c] || 0) + secs / 60;
  return Object.fromEntries(INTEREST_IDS.map(c => [c,
    ((player.interests || []).includes(c) ? I.picked : 0)
    + Math.min(B.cap, (done[c] || 0) * B.perTaskDone + (minutes[c] || 0) * B.perMinute)
    + (player.interestAdj?.[c] || 0)]));
}
function interestFactor(template, scores) {
  const s = interestsOf(template).map(c => scores[c] || 0);
  const score = Math.max(0, ...s) + Math.min(0, ...s); // a liked category lifts it, a "Not interested" one pulls it down
  const I = TASK_MIX.interest;
  return Math.min(I.max, Math.max(I.min, 1 + I.boost * score));
}

/** A new task at a place that isn't already on the list; avoids the template just finished if possible. */
function drawTask(player, active, avoidTemplateId, { district = districtNow(player), scene = null } = {}) {
  const level = player.unlockedLevel || player.level;
  const usedScenes = new Set(active.map(t => t.scene));
  const stage = stageOf(player), rule = ruleOf(player, stage);
  // Favours are never drawn at random: a friend asks for them (see relationships.js). Nor are First Week steps.
  let pool = TEMPLATES.filter(t => !t.favour && !t.quest && !usedScenes.has(t.scene) && weightFor(t, level) > 0 && (!scene || t.scene === scene));
  // asked for a task at one place (you're talking to someone there): any task there will do
  if (!scene) pool = pool.filter(t => bucketOf(t, player, stage));
  const withoutAvoided = pool.filter(t => t.id !== avoidTemplateId);
  if (withoutAvoided.length) pool = withoutAvoided;
  if (!pool.length) return null;
  // in your home district: its own tasks first
  if (!scene && stage === "settled") { const local = pool.filter(t => isLocal(t, district, player)); if (local.length) pool = local; }
  // the share each bucket should have on your list, nudged toward whatever is short right now
  const shares = { ...TASK_MIX.shares[rule] };
  let shortage = false;
  if (rule === "settledDistrict") {
    const done = new Set((player.history || []).map(h => h.templateId));
    const unused = TEMPLATES.filter(t => !t.favour && !t.quest && districtOfPlace(t.scene) === homeOf(player) && weightFor(t, level) > 0 && !done.has(t.id)).length;
    if (unused < TASK_MIX.minUnusedHome) { // not many new tasks left at home: lean on the main town for now
      shortage = true;
      const moved = shares.home * (1 - unused / TASK_MIX.minUnusedHome);
      shares.home -= moved; shares.everyday += moved;
    }
  }
  const listed = { home: 0, everyday: 0, explore: 0 };
  for (const t of active) { const tpl = templateById(t.templateId); const b = tpl && bucketOf(tpl, player, stage); if (b) listed[b]++; }
  for (const b of Object.keys(shares)) {
    if (listed[b] >= shares[b] * ACTIVE_TASKS - 0.01) shares[b] *= 0.2; // already has its share on the list
  }
  if (listed.explore >= TASK_MIX.exploreMax) shares.explore = 0;
  const scores = interestScores(player);
  const buckets = pool.map(t => (scene ? "home" : bucketOf(t, player, stage)));
  const mass = {};
  pool.forEach((t, i) => { mass[buckets[i]] = (mass[buckets[i]] || 0) + weightFor(t, level); });
  const weights = pool.map((t, i) => (scene ? 1 : (shares[buckets[i]] || 0) / (mass[buckets[i]] || 1)) * weightFor(t, level) * interestFactor(t, scores));
  if (!weights.some(w => w > 0)) return null;
  const i = pool.indexOf(weightedPick(pool, weights));
  const inst = makeInstance(pool[i]);
  inst.why = { bucket: buckets[i], rule, stage, shortage, district }; // (for research: why this task was offered)
  return inst;
}

/** Research: a task was put on the list, and why. */
function logOffered(playerId, inst, source) {
  if (!inst) return;
  const t = templateById(inst.templateId);
  logEvent(playerId, "task_offered", { templateId: inst.templateId, place: inst.scene, district: districtOfPlace(inst.scene), level: inst.level,
    categories: t ? interestsOf(t) : [], source, ...(inst.why || {}) });
}

// (set by server/index.js: is this player talking to this character right now? Such a task is never swapped out)
let talkingTo = () => false;
export const setTalkingCheck = fn => { talkingTo = fn; };

function ensureTasks(player) {
  let active = Array.isArray(player.tasks) ? player.tasks : [];
  let changed = !Array.isArray(player.tasks);
  // Lists drawn under older rules: tasks your stage doesn't offer (a new player's district tasks) and
  // explore tasks beyond the first make way, unless you're in the middle of that conversation.
  const stage = stageOf(player);
  let explore = 0;
  const kept = active.filter(t => {
    const tpl = templateById(t.templateId);
    if (!tpl || tpl.favour || talkingTo(player.id, t.npcId)) return true;
    const b = bucketOf(tpl, player, stage);
    if (b === "explore") explore++;
    return b && !(b === "explore" && explore > TASK_MIX.exploreMax);
  });
  if (kept.length !== active.length) {
    logEvent(player.id, "tasks_tidied", { removed: active.filter(t => !kept.includes(t)).map(t => t.templateId), stage, rule: ruleOf(player, stage) });
    active = kept;
    changed = true;
  }
  while (active.length < ACTIVE_TASKS) {
    const t = drawTask(player, active);
    if (!t) break;
    active.push(t);
    logOffered(player.id, t, "fill");
    changed = true;
  }
  if (changed) updatePlayer(player.id, { tasks: active });
  return active;
}

/**
 * Walked (or rode) into a district: make sure up to LOCAL_TASKS of your tasks are there, swapping out
 * tasks from elsewhere (they come back later). Not during the First Week. Returns true if it changed.
 */
export function focusDistrict(playerId, district) {
  const player = getPlayer(playerId);
  // only your home district (the one that matches the language you're learning), and not while you're new
  if (!player || district === "main" || homeOf(player) !== district || stageOf(player) !== "settled" || questTasks(player, makeQuestTask)) return false;
  const active = ensureTasks(player);
  let changed = false;
  for (let i = active.length - 1; i >= 0 && active.filter(t => isLocal(t, district)).length < LOCAL_TASKS; i--) {
    if (isLocal(active[i], district)) continue;
    const rest = active.filter((_, j) => j !== i);
    const t = drawTask(player, rest, null, { district });
    if (!t || !isLocal(t, district)) break; // no more tasks there at your level
    active[i] = t;
    logOffered(playerId, t, "district");
    changed = true;
  }
  if (changed) {
    updatePlayer(playerId, { tasks: active });
    logEvent(playerId, "tasks_local", { district, local: active.filter(t => isLocal(t, district)).map(t => t.templateId) });
  }
  return changed;
}

/**
 * Talking to someone at a place with tasks, with no task there on your list (or during the First
 * Week): a task for that place right away, so you never hear "no task here" at a main place.
 * Kept as player.hereTask until it's done (or you start one at another place).
 */
function hereTaskFor(player, scene) {
  if (player.hereTask?.scene === scene) return player.hereTask;
  const t = drawTask(player, [], null, { scene });
  if (!t) return null;
  t.why = { ...(t.why || {}), bucket: "here" };
  updatePlayer(player.id, { hereTask: t });
  logEvent(player.id, "task_here", { templateId: t.templateId, place: scene });
  logOffered(player.id, t, "here");
  return t;
}

/** A task for a First Week step. */
const makeQuestTask = templateId => makeInstance(templateById(templateId));

/** The tasks you see now: the First Week step while that chain runs, the rolling tasks otherwise. */
function activeTasks(player) {
  return questTasks(player, makeQuestTask) ?? ensureTasks(player);
}

function repeatsInWindow(player, templateId, now = Date.now()) {
  return (player.history || []).filter(h => h.templateId === templateId && now - h.at < REPEAT_WINDOW_MS).length;
}

/** What the browser sees: goals in the player's native language, no hidden details. */
export function publicState(playerId) {
  const player = getPlayer(playerId);
  if (!player) return null;
  const district = districtNow(player);
  // the task where you are (if any) first, then tasks in this district if it's your home district, then the rest
  const listed = activeTasks(player);
  const stageNow = stageOf(player);
  const isExplore = t => !t.quest && templateById(t.templateId) && bucketOf(templateById(t.templateId), player, stageNow) === "explore";
  // the task where you are counts toward "at most one Explore task" too: shown only if the list has room for it
  const showHere = player.hereTask && !listed.some(t => t.scene === player.hereTask.scene)
    && !(isExplore(player.hereTask) && listed.filter(isExplore).length >= TASK_MIX.exploreMax);
  const active = [...(showHere ? [{ ...player.hereTask, here: true }] : []),
    ...listed.filter(t => isLocal(t, district, player)), ...listed.filter(t => !isLocal(t, district, player))];
  const fresh = getPlayer(playerId); // the First Week may just have moved on
  return {
    coins: fresh.coins || 0,
    firstWeek: publicQuest(fresh),
    research: researchState(fresh),
    sound: fresh.sound || null,
    tutorial: tutorialState(fresh),
    badges: fresh.badges || [],
    shownBadge: shownBadgeOf(fresh),
    level: player.level,
    unlockedLevel: player.unlockedLevel || player.level,
    completed: (player.history || []).length,
    inventory: (fresh.inventory || []).map(({ itemId, color, size }) => ({ itemId, color, size })),
    equipped: player.equipped || {},
    look: cleanLook(player.look, player.id),
    home: publicHome(player),
    ...bagState(fresh),
    // photocards from albums and fan-signs (server/photocards.js)
    photocards: (fresh.photocards || []).map(({ uid, id }) => ({ uid, id })),
    // meal tickets from Hoshimaru Ramen's machine, not used yet (server/ramen.js)
    mealTickets: ticketsOf(playerId),
    ticketsBought: Boolean(fresh.mealTicketsBought), // (the first-time arrow to the machine stops after the first ticket)
    // "Lantern Fox Patrol" goods: can badges and Ichiban Kuji prizes (server/anime.js)
    goods: goodsOf(fresh),
    interests: fresh.interests || [], interestsAsked: Boolean(fresh.interestsAsked), // (ui/interests.js)
    yen100: fresh.yen100 || 0, // 100-yen coins for the gacha machines (server/gacha.js)
    tasks: active.map(t => ({
      id: t.id,
      npcId: t.npcId,
      scene: t.scene,
      template: t.templateId,
      level: t.level,
      goal: fill(templateById(t.templateId).goal[player.native], t.vars, player.native),
      repeat: t.quest ? 0 : repeatsInWindow(player, t.templateId),
      quest: t.quest || null,
      here: Boolean(t.here) || isLocal(t, district, player) || undefined, // where you are now
      // a task in a district that isn't your language's: decided now (not when it was drawn), with the same rule
      // that keeps at most one on the list (ensureTasks), so a language switch never leaves a stale label
      explore: isExplore(t) || undefined,
      categories: templateById(t.templateId) ? interestsOf(templateById(t.templateId)) : [],
      createdAt: t.createdAt,
    })),
  };
}

/** The active task for this NPC's place, or null (free chat). */
export function taskForNpc(playerId, npcId) {
  const player = getPlayer(playerId);
  if (!player) return null;
  const matches = t => t.npcId === npcId || (!t.npcId && t.scene === NPC_SCENE[npcId]);
  let instance = activeTasks(player).find(matches) || (player.hereTask && matches(player.hereTask) ? player.hereTask : null);
  // a main place with tasks: never "no task here"
  if (!instance && NPC_SCENE[npcId] && SCENE_NPC[NPC_SCENE[npcId]] === npcId) instance = hereTaskFor(player, NPC_SCENE[npcId]);
  if (!instance) return null;
  const template = templateById(instance.templateId);
  return {
    instanceId: instance.id,
    templateId: instance.templateId,
    questStep: instance.quest || null,
    level: instance.level,
    repeat: instance.quest ? 0 : repeatsInWindow(player, instance.templateId),
    goalNative: fill(template.goal[player.native], instance.vars, player.native),
    goalEn: fill(template.goal.en, instance.vars, "en"),
    hidden: fill(template.hidden, instance.vars, "en"),
    complication: instance.complication,
    opening: template.opening || null,
    role: template.role || null,
    till: template.till || null, // the convenience store's till glitch (server/kmart.js)
    outcome: template.outcome || null, // what must really happen: "served" (the dish handed over), "kaedama", "item:<id>"
  };
}

export function coinsFor({ level, avgScore, repeat = 0, coop = false }) {
  const scoreBonus = 1 + (Math.min(3, Math.max(1, avgScore)) - 1) * 0.5; // 1 → ×1, 2 → ×1.5, 3 → ×2
  const diminishing = Math.pow(0.5, repeat);                                // same template within the last hour
  return Math.max(1, Math.round(BASE_COINS[level] * scoreBonus * diminishing * (coop ? 2 : 1)));
}

/** Finish a task: pay coins, maybe unlock a level, and replace it with a new task. */
function completeHere(player, instanceId, avgScore) {
  const t = player.hereTask;
  const now = Date.now();
  const repeat = repeatsInWindow(player, t.templateId, now);
  const coins = coinsFor({ level: t.level, avgScore, repeat });
  const score = Math.round(avgScore * 10) / 10;
  const recentScores = [...(player.recentScores || []), score].slice(-UNLOCK_WINDOW);
  let unlockedLevel = player.unlockedLevel || player.level, unlocked = false;
  const avgRecent = recentScores.reduce((a, b) => a + b, 0) / (recentScores.length || 1);
  if (recentScores.length >= UNLOCK_WINDOW && avgRecent >= UNLOCK_AVG && unlockedLevel < 3) { unlockedLevel += 1; unlocked = true; recentScores.length = 0; }
  const history = [...(player.history || []), { templateId: t.templateId, at: now, score, coins }].slice(-HISTORY_LIMIT);
  contribute(1);
  logEvent(player.id, "task_complete", { templateId: t.templateId, place: t.scene, district: districtOfPlace(t.scene), level: t.level, score, quest: false, here: true,
    categories: templateById(t.templateId) ? interestsOf(templateById(t.templateId)) : [], bucket: "here", rule: t.why?.rule || null, target: player.target });
  queueMicrotask(() => award(player.id, "firststep"));
  updatePlayer(player.id, { coins: (player.coins || 0) + coins, recentScores, unlockedLevel, history, hereTask: null });
  return { coins, repeat, unlocked, unlockedLevel, total: player.coins, newTaskId: null };
}

export function completeTask(playerId, instanceId, avgScore) {
  const player = getPlayer(playerId);
  if (!player) return null;
  const quest = isQuestTask(player, instanceId);
  // the task you got on the spot at a place (hereTask): paid like any other, not replaced
  if (!quest && player.hereTask?.id === instanceId && !ensureTasks(player).some(x => x.id === instanceId)) return completeHere(player, instanceId, avgScore);
  const active = quest ? [getPlayer(playerId).firstWeek.task] : ensureTasks(player);
  const index = active.findIndex(x => x.id === instanceId);
  if (index < 0) return null; // already finished or swapped away
  const t = active[index];
  const now = Date.now();
  const repeat = quest ? 0 : repeatsInWindow(player, t.templateId, now);
  const coins = coinsFor({ level: t.level, avgScore, repeat });
  const score = Math.round(avgScore * 10) / 10;

  // Repeats count toward unlocking too: level 1 has only one template per place, so repeats are
  // normal practice there. (Their lower coin reward is what discourages farming.)
  const recentScores = [...(player.recentScores || []), score].slice(-UNLOCK_WINDOW);
  let unlockedLevel = player.unlockedLevel || player.level;
  let unlocked = false;
  const avgRecent = recentScores.reduce((a, b) => a + b, 0) / (recentScores.length || 1);
  if (recentScores.length >= UNLOCK_WINDOW && avgRecent >= UNLOCK_AVG && unlockedLevel < 3) {
    unlockedLevel += 1;
    unlocked = true;
    recentScores.length = 0; // start counting again at the new level
  }

  const history = [...(player.history || []), { templateId: t.templateId, at: now, score, coins }].slice(-HISTORY_LIMIT);
  contribute(1); // the whole town's daily goal
  logEvent(playerId, "task_complete", { templateId: t.templateId, place: t.scene, district: districtOfPlace(t.scene), level: t.level, score, quest: Boolean(quest),
    categories: templateById(t.templateId) ? interestsOf(templateById(t.templateId)) : [], bucket: t.why?.bucket || null, rule: t.why?.rule || null, target: player.target });
  queueMicrotask(() => award(playerId, "firststep")); // (after the task is saved)
  if (quest) {
    // A First Week step: pay, then the chain moves on (with any reward for that step).
    updatePlayer(playerId, { coins: (player.coins || 0) + coins, recentScores, unlockedLevel, history });
    const q = questTaskDone(playerId);
    return { coins, repeat: 0, unlocked, unlockedLevel, total: player.coins, newTaskId: null, quest: q };
  }
  const rest = active.filter((_, i) => i !== index);
  // The replacement is drawn with the new unlocked level already applied.
  const replacement = drawTask({ ...player, unlockedLevel }, rest, t.templateId);
  if (replacement) { rest.splice(index, 0, replacement); logOffered(playerId, replacement, "replace"); }

  updatePlayer(playerId, {
    coins: (player.coins || 0) + coins,
    recentScores,
    unlockedLevel,
    history,
    tasks: rest,
  });
  return { coins, repeat, unlocked, unlockedLevel, total: player.coins, newTaskId: replacement?.id || null };
}

/** Swap a task you don't want for a different one (no coins). */
export function swapTask(playerId, instanceId) {
  const player = getPlayer(playerId);
  if (!player) return null;
  if (isQuestTask(player, instanceId)) return null; // First Week steps can't be swapped (pause the chain instead)
  const active = ensureTasks(player);
  const index = active.findIndex(x => x.id === instanceId);
  if (index < 0) return null;
  const rest = active.filter((_, i) => i !== index);
  const replacement = drawTask(player, rest, active[index].templateId);
  if (!replacement) return null;
  rest.splice(index, 0, replacement);
  updatePlayer(playerId, { tasks: rest });
  logOffered(playerId, replacement, "swap");
  return { newTaskId: replacement.id };
}

/**
 * "Not interested": the task is replaced and its categories count less for you from now on.
 * (The task you got on the spot at a place can be dismissed the same way.)
 */
export function notInterested(playerId, instanceId) {
  const player = getPlayer(playerId);
  if (!player || isQuestTask(player, instanceId)) return null;
  const inst = ensureTasks(player).find(x => x.id === instanceId) || (player.hereTask?.id === instanceId ? player.hereTask : null);
  const t = inst && templateById(inst.templateId);
  if (!t) return null;
  const adj = { ...(player.interestAdj || {}) };
  for (const c of interestsOf(t)) adj[c] = Math.max(-3, (adj[c] || 0) + TASK_MIX.interest.notInterested);
  updatePlayer(playerId, { interestAdj: adj, ...(player.hereTask?.id === instanceId ? { hereTask: null } : {}) });
  logEvent(playerId, "task_not_interested", { templateId: t.id, place: t.scene, district: districtOfPlace(t.scene), categories: interestsOf(t), bucket: inst.why?.bucket || null, target: player.target });
  if (player.hereTask?.id === instanceId) return { removed: true };
  return swapTask(playerId, instanceId);
}

/** Your interests (the pop-up after your first task, or Profile). */
export function setInterests(playerId, list, source) {
  const player = getPlayer(playerId);
  if (!player) return null;
  const interests = [...new Set((Array.isArray(list) ? list : []).filter(c => INTEREST_IDS.includes(c)))];
  updatePlayer(playerId, { interests, interestsAsked: true });
  logEvent(playerId, "interests_set", { interests, source: ["popup", "profile", "skip"].includes(source) ? source : "profile", target: player.target, level: player.level });
  return { interests };
}

/** A friend asked a favour: it replaces the task at that place (or the oldest task). Returns the new task id. */
export function addFavourTask(playerId, templateId) {
  const player = getPlayer(playerId);
  const template = templateById(templateId);
  if (!player || !template) return null;
  const active = ensureTasks(player);
  if (active.some(t => t.templateId === templateId)) return null;
  const sameScene = active.findIndex(t => t.scene === template.scene);
  const instance = makeInstance(template);
  if (sameScene >= 0) active[sameScene] = instance;
  else { active.shift(); active.push(instance); }
  updatePlayer(playerId, { tasks: active });
  return instance.id;
}

/** (scripts/playtest.mjs, through server/devTools.js: give a test player exactly this task, as if it had been drawn) */
export function assignForTesting(playerId, templateId) {
  const template = templateById(templateId);
  if (!template || !getPlayer(playerId)) return null;
  const inst = makeInstance(template);
  updatePlayer(playerId, { tasks: [inst], hereTask: inst });
  return inst;
}

/** (for scripts/check-task-mix.mjs: draw a list for a made-up player, without saving anything) */
export const drawTaskForTesting = (player, active, opts) => drawTask(player, active, null, opts);
