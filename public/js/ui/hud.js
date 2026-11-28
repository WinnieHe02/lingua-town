// HUD: coins and the rolling task list (finish or swap a task and a new one appears).
import { request, socket } from "../net.js";
import { t, loc } from "../i18n.js";
import { BUILDINGS, NPCS, MARKET } from "/shared/world.js";
import { setLinkedText, onNamesChanged } from "./names.js";
import { IT } from "./interestsText.js";
import { placeById } from "/shared/places.js";
import { placeIcon } from "/shared/townNames.js";

const $ = id => document.getElementById(id);
const SCENE_ICON = { cafe: "☕", restaurant: "🍜", clothing: "👕", street: "🚏", matcha: "🍵", post: "📮", apartments: "🏠", bank: "🏦", market: "🏮" };
const SCENE_NAME = {
  ...Object.fromEntries(BUILDINGS.map(b => [b.id, b.name])),
  street: { en: "Bus stop", zh: "公交站", ja: "バス停", ko: "버스 정류장", es: "Parada de autobús" },
  market: MARKET.name,
};
// (outdoor places without a building, like the taco truck: their own name and icon)
const sceneName = id => SCENE_NAME[id] || placeById(id)?.name || { en: id };
const sceneIcon = id => SCENE_ICON[id] || placeIcon(id);

let lastState = null;
const stateListeners = new Set();

/** Be told whenever the player's state (coins, tasks, inventory, outfit) changes. */
export function onState(fn) {
  stateListeners.add(fn);
  if (lastState) fn(lastState);
}

export function renderState(state) {
  if (!state) return;
  queueMicrotask(() => stateListeners.forEach(fn => fn(state)));
  const prevCoins = lastState?.coins;
  const prevIds = new Set((lastState?.tasks || []).map(x => x.id));
  lastState = state;

  $("hud-coins").textContent = `🪙 ${state.coins}`;
  $("hud-home").textContent = state.home ? t("homeHud", { unit: state.home.unit }) : "";
  if (prevCoins != null && state.coins > prevCoins) {
    $("hud-coins").classList.remove("bump");
    void $("hud-coins").offsetWidth; // restart the animation
    $("hud-coins").classList.add("bump");
  }
  $("tasks-title").textContent = t("tasks");

  const list = $("tasks-list");
  list.innerHTML = "";
  for (const task of state.tasks) {
    const li = document.createElement("li");
    if (prevIds.size && !prevIds.has(task.id)) li.className = "fresh"; // highlight newly arrived tasks

    const icon = document.createElement("span");
    icon.className = "task-check";
    icon.textContent = sceneIcon(task.scene);

    const body = document.createElement("div");
    body.className = "task-body";
    const goal = document.createElement("div");
    goal.className = "task-goal";
    setLinkedText(goal, task.goal); // names of people and places are tappable (they show on the map)
    const meta = document.createElement("div");
    meta.className = "task-meta";
    meta.textContent = task.quest
      ? `${loc(sceneName(task.scene))} · 🧳 ${t("fwTitle")}`
      : `${loc(sceneName(task.scene))} · ${"★".repeat(task.level)}` + (task.repeat ? ` · ${t("repeatNote")}` : "") + (task.explore ? ` · ${loc(IT.explore)}` : "");
    if (task.explore) meta.title = loc(IT.exploreTip);
    body.append(goal, meta);
    // tap a task: it becomes the one you're working on, and the map shows where it is (ui/townMap.js)
    body.classList.add("task-tap");
    body.onclick = () => window.dispatchEvent(new CustomEvent("task:tap", { detail: task }));
    if (task.quest) { li.append(icon, body); list.appendChild(li); continue; } // First Week steps can't be swapped

    const swap = document.createElement("button");
    swap.className = "icon-btn task-swap";
    swap.textContent = "↻";
    swap.title = t("swapTask");
    swap.onclick = () => swapTask(task.id, swap);
    // "Not interested": replaces the task, and tasks like it come up less often for you
    const nope = document.createElement("button");
    nope.className = "icon-btn task-nope";
    nope.textContent = "🙅";
    nope.title = loc(IT.notInterested);
    nope.setAttribute("aria-label", loc(IT.notInterested));
    nope.onclick = () => notInterested(task.id, nope);
    const btns = document.createElement("div");
    btns.className = "task-btns";
    btns.append(swap, nope);

    li.append(icon, body, btns);
    list.appendChild(li);
  }
}

// the first mention of someone you haven't met says who they are: redraw once we know who you've met
onNamesChanged(() => { if (lastState) { const s = lastState; lastState = null; renderState(s); } });

async function swapTask(taskId, button) {
  button.disabled = true;
  try {
    const res = await request("task:swap", { taskId });
    if (res.ok) renderState(res.state);
    else if (res.error === "talking") showToast(t("closeChatFirst"));
  } catch {
    showToast(t("errServer"));
  } finally {
    button.disabled = false;
    button.blur();
  }
}

async function notInterested(taskId, button) {
  button.disabled = true;
  try {
    const res = await request("task:notInterested", { taskId });
    if (res.ok) { renderState(res.state); showToast(loc(IT.notInterestedDone)); }
    else if (res.error === "talking") showToast(t("closeChatFirst"));
  } catch {
    showToast(t("errServer"));
  } finally {
    button.disabled = false;
    button.blur();
  }
}

export function showToast(text, ms = 3500) {
  const toast = $("toast");
  toast.textContent = text;
  toast.classList.remove("hidden");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.add("hidden"), ms);
}

$("tasks-toggle").addEventListener("click", () => {
  $("tasks").classList.toggle("collapsed");
  $("tasks-toggle").blur();
});

// Pushed by the server, e.g. when a friend's favour was just added to your tasks.
socket.on("player:state", ({ state, note, npcId }) => {
  renderState(state);
  const npc = NPCS.find(n => n.id === npcId);
  if (note && npc) showToast(t(`rel_${note}`, { name: loc(npc.name) }), 5000);
});
