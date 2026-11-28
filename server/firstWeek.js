// "First Week": an optional quest chain for newcomers (phone number → bank account → flat →
// parcel from home → a meal that goes wrong → the way to campus → someone remembers you).
// While it runs, it replaces the rolling tasks with one step at a time; afterwards the rolling
// tasks come back. Everything is decided here on the server: which step is next, when a step
// counts as done, and the rewards (a SIM card, a debit card with a student allowance, and at the
// end a varsity jacket and the "Settled In" badge).
import { getPlayer, updatePlayer } from "./store.js";
import { giveItem } from "./deliveries.js";
import { FW_STEPS, FW_BADGE, FW_REWARD } from "../shared/firstWeek.js";
import { CAMPUS } from "../shared/world.js";
import { logEvent } from "./analytics.js";
import { award } from "./badges.js";

const ALLOWANCE = 150; // the first student allowance, paid into the new bank account (enough for a studio)

const SIM_NOTE = {
  en: "Your new number: {num}\nPrepaid plan · activated", zh: "你的新号码：{num}\n预付费套餐 · 已开通",
  ja: "新しい番号：{num}\nプリペイドプラン・開通済み", ko: "새 번호: {num}\n선불 요금제 · 개통 완료",
  es: "Tu nuevo número: {num}\nPlan prepago · activado",
};
const CARD_NOTE = {
  en: "Student checking account\n{name}\n+{coins} coins: first allowance", zh: "学生支票账户\n{name}\n+{coins} 金币：第一笔生活费",
  ja: "学生用口座\n{name}\n+{coins} コイン：最初の仕送り", ko: "학생 입출금 계좌\n{name}\n+{coins} 코인: 첫 생활비",
  es: "Cuenta corriente de estudiante\n{name}\n+{coins} monedas: primera asignación",
};
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "");

/** The quest record, with defaults. status: new (not offered yet) | active | paused | done */
export function fwOf(player) {
  const f = player?.firstWeek || {};
  return {
    status: ["new", "active", "paused", "done"].includes(f.status) ? f.status : "new",
    step: Number.isInteger(f.step) ? Math.min(Math.max(f.step, 0), FW_STEPS.length) : 0,
    phase: f.phase === "walk" ? "walk" : null,
    task: f.task || null,
    phone: f.phone || null,
  };
}

const save = (playerId, f) => updatePlayer(playerId, { firstWeek: f });
const stepOf = f => FW_STEPS[f.step] || null;

/** Skip steps that are already true (e.g. you already rent a flat). */
function skipDone(player, f) {
  while (stepOf(f)?.id === "flat" && player.home) f.step++;
  return f;
}

/**
 * The quest's task list while it's active (null when it isn't): one task for the current step,
 * or none while you walk to campus / chat with people. makeTask(templateId) comes from tasks.js.
 */
export function questTasks(player, makeTask) {
  let f = fwOf(player);
  if (f.status !== "active") return null;
  const before = f.step;
  f = skipDone(player, f);
  const step = stepOf(f);
  if (!step) return finish(player.id).tasks;
  if (!step.template || f.phase === "walk") {
    if (f.task || f.step !== before) save(player.id, { ...f, task: null });
    return [];
  }
  if (f.task?.templateId === step.template) return [f.task];
  const task = { ...makeTask(step.template), quest: step.id };
  save(player.id, { ...f, task });
  return [task];
}

export function isQuestTask(player, instanceId) {
  const f = fwOf(player);
  return f.status === "active" && f.task?.id === instanceId;
}

/** Start (or resume) the chain. */
export function startQuest(playerId) {
  const player = getPlayer(playerId);
  const f = fwOf(player);
  if (!player || f.status === "done") return false;
  save(playerId, { ...f, status: "active" });
  logEvent(playerId, "first_week_start");
  return true;
}

/** "Maybe later": the normal rolling tasks come back; it can be resumed from the task list. */
export function pauseQuest(playerId) {
  const player = getPlayer(playerId);
  const f = fwOf(player);
  if (!player || f.status === "done") return false;
  save(playerId, { ...f, status: "paused" });
  return true;
}

/** Move past the current step, with its reward. Returns { step, delivered, coins, finished }. */
function advance(playerId) {
  const player = getPlayer(playerId);
  let f = fwOf(player);
  const step = stepOf(f);
  const delivered = [];
  let coins = 0;
  const t = player.target;
  if (step?.id === "phone") {
    const num = f.phone || `555-01${String(Math.floor(Math.random() * 90) + 10)}`;
    f.phone = num;
    const sim = giveItem(playerId, "sim_card", { receipt: fill(SIM_NOTE[t], { num }) });
    if (sim) delivered.push({ item: { uid: sim.uid, id: sim.id }, receipt: sim.receipt, kind: "bank", held: true });
  }
  if (step?.id === "bank") {
    coins = ALLOWANCE;
    updatePlayer(playerId, { coins: (getPlayer(playerId).coins || 0) + coins });
    const card = giveItem(playerId, "bank_card", { receipt: fill(CARD_NOTE[t], { name: player.name, coins }), hold: false });
    if (card) delivered.push({ item: { uid: card.uid, id: card.id }, receipt: card.receipt, kind: "bank", held: false });
  }
  f = skipDone(getPlayer(playerId), { ...f, step: f.step + 1, phase: null, task: null });
  save(playerId, f);
  logEvent(playerId, "first_week_step", { step: step?.id });
  const finished = f.step >= FW_STEPS.length ? finish(playerId) : null;
  return { step: step?.id, delivered, coins, finished: Boolean(finished) };
}

/** The last step is done: the jacket and the badge. */
function finish(playerId) {
  const player = getPlayer(playerId);
  const inventory = [...(player.inventory || [])];
  if (!inventory.some(x => x.itemId === FW_REWARD.itemId)) inventory.push({ itemId: FW_REWARD.itemId, color: FW_REWARD.color, size: "M" });
  updatePlayer(playerId, { inventory, firstWeek: { ...fwOf(player), status: "done", step: FW_STEPS.length, task: null, phase: null } });
  console.log(`[first-week] ${player.name} is settled in`);
  logEvent(playerId, "first_week_done");
  award(playerId, FW_BADGE.id);
  return { tasks: null };
}

/** A conversation task of the chain was completed (called from tasks.completeTask). */
export function questTaskDone(playerId) {
  const player = getPlayer(playerId);
  const f = fwOf(player);
  // Asking the way to campus isn't the end of that step: you still have to walk there.
  if (stepOf(f)?.id === "campus") {
    save(playerId, { ...f, phase: "walk", task: null });
    return { step: "campus", phase: "walk", delivered: [], coins: 0, finished: false };
  }
  return advance(playerId);
}

/** Called with the server-checked position: reaching the campus gate finishes the campus step. */
export function checkArrival(playerId, x, y) {
  const player = getPlayer(playerId);
  const f = fwOf(player);
  if (f.status !== "active" || stepOf(f)?.id !== "campus" || f.phase !== "walk") return null;
  if (x < CAMPUS.x || y < CAMPUS.y || y > CAMPUS.y + CAMPUS.h) return null;
  return advance(playerId);
}

/** After a conversation: a real chat (depth ≥ 1) with someone who now knows you finishes the last step. */
export function checkRemembered(playerId, { depth, stage }) {
  const player = getPlayer(playerId);
  const f = fwOf(player);
  if (f.status !== "active" || stepOf(f)?.id !== "friend") return null;
  if (depth < 1 || stage === "stranger") return null;
  return advance(playerId);
}

/** What the browser sees. */
export function publicQuest(player) {
  const f = fwOf(player);
  return { status: f.status, step: f.step, phase: f.phase, total: FW_STEPS.length };
}
