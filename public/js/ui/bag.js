// The 🎒 Bag: everything characters handed you (drinks, food, receipts, parcels, keys, the lease).
// Hold something so everyone sees it in your hand, eat / drink it for a small effect, or read
// its receipt again (item names in your native language, receipts in the language you're learning).
import { request } from "../net.js";
import { t, loc } from "../i18n.js";
import { thingCanvas } from "../itemArt.js";
import { consumableById, isEdible } from "/shared/consumables.js";
import { renderState, showToast, onState } from "./hud.js";
import { playerNearby } from "./kmart.js";
import { mt } from "./kmartText.js";
import { menuItem, MACHINE } from "/shared/ramen.js";
import { wordify } from "./words.js";

// meal tickets from Hoshimaru Ramen's machine (in your own language; the ticket itself is Japanese)
const TK = {
  head: { en: "🎫 Meal tickets: hand them to the ramen chef", zh: "🎫 餐券：交给拉面店长", ja: "🎫 食券：らーめん屋の大将に渡そう", ko: "🎫 식권: 라멘집 사장님께 건네세요", es: "🎫 Tickets de comida: dáselos al cocinero del ramen" },
  handed: { en: "handed over", zh: "已交出", ja: "渡し済み", ko: "건넴", es: "entregado" },
};

const $ = id => document.getElementById(id);
let state = null;
let profile = null;
let openReceipt = null;

export function initBag(p) {
  profile = p;
  $("hud-bag").textContent = `🎒 ${t("bag")}`;
  $("bag-title").textContent = `🎒 ${t("bag")}`;
  if (!$("bag").classList.contains("hidden")) render();
}

onState(s => {
  state = s;
  if (!$("bag").classList.contains("hidden")) render();
});

function btn(text, onClick, cls = "") {
  const b = document.createElement("button");
  b.className = `btn-small ${cls}`;
  b.textContent = text;
  b.onclick = onClick;
  return b;
}

function render() {
  const list = $("bag-list");
  list.innerHTML = "";
  const items = [...(state?.items || [])].sort((a, b) => b.at - a.at);
  const tickets = state?.mealTickets || [];
  $("bag-empty").textContent = items.length || tickets.length ? "" : t("bagEmpty");
  if (tickets.length) { // the paper tickets from the ramen machine, until the chef uses them up
    const li = document.createElement("li");
    li.className = "bag-tickets";
    const head = document.createElement("div");
    head.className = "task-meta";
    head.textContent = loc(TK.head);
    const row = document.createElement("div");
    row.className = "rm-mine";
    for (const tk of tickets) {
      const m = menuItem(tk.item);
      if (!m) continue;
      const d = document.createElement("div");
      d.className = "rm-ticket";
      const h = document.createElement("span"); h.className = "rm-t-head"; h.textContent = MACHINE.ticket.ja;
      const b = document.createElement("b"); b.append(wordify(m.ja, { lang: "ja", place: "ramen" }));
      const sub = document.createElement("span"); sub.textContent = tk.handed ? loc(TK.handed) : `${m.coins} 🪙`;
      d.append(h, b, sub);
      if (profile.target !== "ja") d.title = m.name[profile.target];
      row.append(d);
    }
    li.append(head, row);
    list.appendChild(li);
  }
  for (const it of items) {
    const thing = consumableById(it.id);
    if (!thing) continue;
    const held = state.holding === it.uid;
    const li = document.createElement("li");
    li.className = held ? "held" : "";
    const text = document.createElement("div");
    text.className = "bag-text";
    const name = document.createElement("b");
    name.textContent = loc(thing.name);
    const sub = document.createElement("div");
    sub.className = "task-meta";
    sub.textContent = thing.name[profile.target]; // the word in the language you're learning
    text.append(name, sub);
    if (openReceipt === it.uid && it.receipt) {
      const r = document.createElement("div");
      r.className = "bag-receipt";
      r.textContent = it.receipt;
      text.appendChild(r);
    }
    const actions = document.createElement("div");
    actions.className = "bag-actions";
    actions.append(held ? btn(t("putAway"), () => act("bag:hold", { uid: null })) : btn(t("hold"), () => act("bag:hold", { uid: it.uid })));
    const left = it.readyAt ? Math.ceil((it.readyAt - Date.now()) / 1000) : 0;
    if (left > 0) actions.append(Object.assign(document.createElement("span"), { className: "km-timer", textContent: `⏳ ${left}s` }));
    else if (isEdible(it.id)) actions.append(btn(t("consume"), () => act("bag:use", { uid: it.uid }), "accent"));
    // share food with a player standing next to you (e.g. the free half of a 1+1)
    const friend = isEdible(it.id) || thing.cook ? playerNearby() : null;
    if (friend) {
      const b = btn("🎁", () => give(it.uid, friend));
      b.title = mt("share", { name: friend.name });
      actions.append(b);
    }
    if (it.receipt) actions.append(btn(`🧾`, () => { openReceipt = openReceipt === it.uid ? null : it.uid; render(); }));
    li.append(thingCanvas(it.id, 40), text, actions);
    list.appendChild(li);
  }
}

async function give(uid, friend) {
  const res = await request("bag:give", { uid, to: friend.id }).catch(() => null);
  if (!res?.ok) { showToast(t("errServer")); return; }
  renderState(res.state);
  showToast(mt("shared", { name: friend.name }), 3500);
}

// while something is cooking, the countdown ticks
setInterval(() => {
  if (!$("bag").classList.contains("hidden") && (state?.items || []).some(it => it.readyAt && it.readyAt > Date.now() - 1500)) render();
}, 1000);

async function act(event, payload) {
  try {
    const res = await request(event, payload);
    if (res.error === "notReady") { showToast(mt("notReady", { s: Math.ceil((res.readyAt - Date.now()) / 1000) }), 3000); return; }
    if (!res.ok) throw new Error(res.error);
    renderState(res.state);
    if (res.used) showToast(t(`effect_${res.used.effect}`), 3500);
  } catch {
    showToast(t("errServer"));
  }
}

$("hud-bag").addEventListener("click", () => {
  $("hud-bag").blur();
  $("bag").classList.toggle("hidden");
  if (!$("bag").classList.contains("hidden")) window.dispatchEvent(new CustomEvent("lt:bag-open"));
  render();
});
$("bag-close").addEventListener("click", () => $("bag").classList.add("hidden"));
