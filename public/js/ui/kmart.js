// Dalbit 24, the Korean convenience store (server/kmart.js): take things off the shelves into your
// basket (🧺), pay at the till by talking to the clerk, then pour hot water on your cup ramyeon (or
// microwave a lunchbox) in the corner and eat at the window counter. Leaving the store with an
// unpaid basket puts everything back. Prices are in US dollars (Koreatown, Los Angeles).
import { request, socket } from "../net.js";
import { loc } from "../i18n.js";
import { showToast, onState, renderState } from "./hud.js";
import { isTouch } from "../touch.js";
import { placeById } from "/shared/places.js";
import { placeOf } from "/shared/world.js";
import { consumableById } from "/shared/consumables.js";
import { money, sum } from "/shared/money.js";
import { thingCanvas } from "../itemArt.js";
import { mt } from "./kmartText.js";

const $ = id => document.getElementById(id);
const STORE = placeById("kmart")?.store || null;
let basket = [];
let profile = null;
let state = null;
let scene = () => null;
let open = null; // what the panel shows: { kind: "shelf", shelf } | { kind: "basket" } | { kind: "corner" }
const readyShown = new Set();
const keyHint = () => (isTouch() ? "" : " (E)");
const dist = (p, s) => Math.hypot(p.x - s.x, p.y - s.y);
const inStore = p => p && placeOf(p.x, p.y).id === "kmart";
const priceOf = id => consumableById(id)?.prices?.en; // (US dollars: Koreatown, Los Angeles)
const m = v => money(v, profile.target);

function nearShelf(p) {
  if (!STORE || !inStore(p)) return null;
  const best = STORE.shelves.map(s => [s, dist(p, s)]).sort((a, b) => a[1] - b[1])[0];
  return best && best[1] <= STORE.shelfReach ? best[0] : null;
}
const nearCorner = p => STORE && inStore(p) && dist(p, STORE.corner) <= STORE.corner.reach;

/** The nearest other player within reach (for sharing things from the bag), or null. */
export function playerNearby(range = 110) {
  const s = scene();
  if (!s?.player || !s.remotes) return null;
  let best = null, bestD = range;
  for (const r of s.remotes.values()) {
    const d = Math.hypot(r.lx - s.player.x, r.ly - s.player.y);
    if (d < bestD) { bestD = d; best = { id: r.info.id, name: r.info.name }; }
  }
  return best;
}

// ---------------------------------------------------------------- the panel
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function productRow(id, button) {
  const thing = consumableById(id);
  const row = el("div", "km-row");
  const text = el("div", "km-text");
  text.append(el("b", "", loc(thing.name)), el("div", "task-meta", thing.name[profile.target]));
  const price = el("div", "km-price", priceOf(id) != null ? m(priceOf(id)) : "");
  if (thing.promo) price.appendChild(el("span", "km-deal", thing.promo));
  row.append(thingCanvas(id, 40), text, price);
  if (button) row.appendChild(button);
  return row;
}

function btn(text, onclick, cls = "btn-small") {
  const b = el("button", cls, text);
  b.type = "button";
  b.onclick = onclick;
  return b;
}

/** What the basket comes to with the 1+1 deals (the till works it out the same way). */
function subtotal() {
  const counts = {};
  basket.forEach(id => { counts[id] = (counts[id] || 0) + 1; });
  return sum(Object.entries(counts).map(([id, qty]) => {
    const pair = consumableById(id)?.promo === "1+1";
    return (priceOf(id) || 0) * (pair ? Math.ceil(qty / 2) : qty);
  }));
}

function render() {
  if (!open) return;
  const body = $("kmart-body");
  body.replaceChildren();
  if (open.kind === "shelf") {
    $("kmart-title").textContent = `🛒 ${loc(open.shelf.name)}`;
    for (const id of open.shelf.items) body.appendChild(productRow(id, btn(mt("add"), () => take(id), "btn-small accent")));
  }
  if (open.kind === "shelf" || open.kind === "basket") {
    if (open.kind === "basket") $("kmart-title").textContent = mt("basketTitle");
    const head = el("div", "km-basket-head", mt("basketTitle"));
    if (open.kind === "shelf") body.appendChild(head);
    if (!basket.length) body.appendChild(el("p", "muted", mt("basketEmpty")));
    basket.forEach((id, i) => body.appendChild(productRow(id, btn(mt("remove"), () => drop(i)))));
    if (basket.length) {
      // a lone 1+1 item: the free one is waiting
      const counts = {};
      basket.forEach(id => { counts[id] = (counts[id] || 0) + 1; });
      for (const [id, n] of Object.entries(counts)) if (consumableById(id)?.promo === "1+1" && n % 2) body.appendChild(el("p", "km-note", mt("oddDeal", { item: loc(consumableById(id).name) })));
      body.appendChild(el("p", "km-total", mt("subtotal", { total: m(subtotal()), bag: m(STORE.bag.prices.en) })));
      body.appendChild(el("p", "muted", mt("basketHint")));
    }
  }
  if (open.kind === "corner") {
    $("kmart-title").textContent = mt("corner");
    const mine = (state?.items || []).filter(it => consumableById(it.id)?.cook || it.readyAt);
    if (!mine.length) body.appendChild(el("p", "muted", mt("nothingToCook")));
    for (const it of mine) {
      const how = consumableById(it.id).cook;
      const left = it.readyAt ? Math.ceil((it.readyAt - Date.now()) / 1000) : 0;
      const b = how ? btn(how.at === "microwave" ? mt("heat") : mt("pour"), () => cook(it.uid), "btn-small accent")
        : el("span", "km-timer", left > 0 ? mt("cooking", { item: "", s: left }).replace(/：|: /, "") : "✅");
      body.appendChild(productRow(it.id, b));
    }
  }
  $("kmart").classList.remove("hidden");
}

function show(what) { open = what; render(); }
function hide() { open = null; $("kmart").classList.add("hidden"); }

async function take(id) {
  const res = await request("kmart:take", { shelf: open?.shelf?.id, item: id }).catch(() => null);
  if (res?.error) { showToast(mt(res.error === "full" ? "full" : "far")); return; }
  if (res?.basket) { basket = res.basket; render(); updateChip(); }
}
async function drop(index) {
  const res = await request("kmart:drop", { index }).catch(() => null);
  if (res?.basket) { basket = res.basket; render(); updateChip(); }
}
async function cook(uid) {
  const res = await request("kmart:cook", { uid }).catch(() => null);
  if (res?.error) { showToast(mt("far")); return; }
  if (res?.state) renderState(res.state);
  render();
}

function updateChip() {
  const chip = $("hud-basket");
  const s = scene();
  chip.textContent = mt("basket", { n: basket.length });
  chip.classList.toggle("hidden", !(basket.length || (s?.player && inStore(s.player))));
}

// ---------------------------------------------------------------- the town
export function initKmart(p, getScene) {
  profile = p;
  scene = getScene;
  if (!STORE) return;
  $("kmart-close").onclick = hide;
  $("hud-basket").onclick = () => { $("hud-basket").blur(); open?.kind === "basket" ? hide() : show({ kind: "basket" }); };
  // after the "you ate it" effect message, which arrives at the same moment
  socket.on("kmart:together", ({ name }) => setTimeout(() => showToast(mt("together", { name }), 6000), 3800));
  socket.on("bag:gift", ({ from, id }) => showToast(mt("gift", { name: from, item: loc(consumableById(id)?.name) }), 5000));
  socket.on("connect", () => request("kmart:basket", {}).then(r => { basket = r?.basket || []; updateChip(); }).catch(() => {}));
  setInterval(() => {
    const s = scene();
    if (!s?.player) return;
    // walking out with an unpaid basket puts it all back
    if (basket.length && !inStore(s.player)) {
      basket = [];
      request("kmart:putback", {}).catch(() => {});
      showToast(mt("putBack"), 5000);
      if (open?.kind !== "corner") hide();
    }
    // the panel closes when you walk away from what it shows
    if (open?.kind === "shelf" && nearShelf(s.player)?.id !== open.shelf.id) hide();
    if (open?.kind === "corner" && !nearCorner(s.player)) hide();
    // ramyeon / lunchbox timers
    for (const it of state?.items || []) {
      if (it.readyAt && it.readyAt <= Date.now() && !readyShown.has(it.uid)) {
        readyShown.add(it.uid);
        showToast(mt("ready", { item: loc(consumableById(it.id)?.name) }), 6000);
      }
    }
    if (open?.kind === "corner") render();
    updateChip();
  }, 1000);
}

onState(s => { state = s; if (open?.kind === "corner") render(); });

/** The prompt near a shelf or the hot-water corner, or null. */
export function kmPrompt(s) {
  if (!STORE || s.talkingTo || !s.player) return null;
  const shelf = nearShelf(s.player);
  if (shelf) return mt("shelf", { shelf: loc(shelf.name) }) + keyHint();
  if (nearCorner(s.player)) return mt("corner") + keyHint();
  return null;
}

/** E / tap: open the shelf or the corner. Returns true if handled. */
export function kmInteract(s) {
  if (!STORE || s.talkingTo || !s.player) return false;
  const shelf = nearShelf(s.player);
  if (shelf) { show({ kind: "shelf", shelf }); return true; }
  if (nearCorner(s.player)) { show({ kind: "corner" }); return true; }
  return false;
}

/** After a checkout the basket is empty. */
export function basketPaid() { basket = []; updateChip(); if (open?.kind !== "corner") hide(); }
