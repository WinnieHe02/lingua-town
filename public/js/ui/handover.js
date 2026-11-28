// Tangible outcomes in a conversation scene: the character turns away to prepare the order, the
// item pops onto the counter and flies into your hand, and a paper receipt appears in the chat.
// Clothes drop into a shopping bag first. Animations queue up so several hand-overs play in order.
import { t, loc } from "../i18n.js";
import { thingCanvas } from "../itemArt.js";
import { consumableById } from "/shared/consumables.js";
import { BUILDINGS } from "/shared/world.js";
import { handoverOf } from "/shared/places.js";
import { itemById, itemLabel } from "/shared/items.js";
import { drawItemIcon } from "../avatar.js";
import { mt } from "./kmartText.js";

const $ = id => document.getElementById(id);
const wait = ms => new Promise(r => setTimeout(r, ms));
const FOOD = { has: kind => handoverOf(kind)?.kind === "food" }; // places that hand over food (places/<id>.js → handover)
let chain = Promise.resolve();
let hooks = { facingAway: () => {}, isOpen: () => false, profile: () => null, addToLog: () => {}, scroll: () => {} };

export function initHandover(h) { hooks = { ...hooks, ...h }; }

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

// ------------------------------------------------------------------ the animation
async function prepare(seconds = 1.5) {
  hooks.facingAway(true);
  const spark = el("div", "prep-sparkle", "✨");
  $("scene-stage").appendChild(spark);
  await wait(seconds * 1000);
  spark.remove();
  hooks.facingAway(false);
}

/** Show a canvas on the counter, then fly it to the player's little portrait (= into your hand). */
async function counterToHand(canvas, { bag = false } = {}) {
  const stage = $("scene-stage");
  const spot = el("div", "counter-item");
  spot.appendChild(canvas);
  stage.appendChild(spot);
  spot.style.top = `${stage.clientHeight * 0.7 - 70}px`;
  await wait(900);
  if (bag) {
    const b = el("div", "counter-bag");
    b.appendChild(shoppingBag(72));
    stage.appendChild(b);
    b.style.top = spot.style.top;
    await wait(250);
    spot.classList.add("into-bag");
    await wait(600);
    spot.remove();
    await fly(b);
  } else {
    await fly(spot);
  }
}

async function fly(node) {
  const from = node.getBoundingClientRect(), to = $("me-portrait").getBoundingClientRect();
  const clone = node.cloneNode(true);
  // canvases don't copy their pixels when cloned
  node.querySelectorAll("canvas").forEach((c, i) => clone.querySelectorAll("canvas")[i].getContext("2d").drawImage(c, 0, 0));
  Object.assign(clone.style, { position: "fixed", left: `${from.left}px`, top: `${from.top}px`, margin: 0, zIndex: 50 });
  clone.className = `${node.className} flying`;
  document.body.appendChild(clone);
  node.remove();
  await wait(30);
  const dx = to.left + to.width / 2 - (from.left + from.width / 2), dy = to.top + to.height / 2 - (from.top + from.height / 2);
  clone.style.transform = `translate(${dx}px, ${dy}px) scale(0.35)`;
  clone.style.opacity = "0.4";
  await wait(750);
  clone.remove();
  $("me-portrait").classList.remove("got"); void $("me-portrait").offsetWidth; $("me-portrait").classList.add("got");
}

function shoppingBag(size) {
  const c = document.createElement("canvas");
  c.width = c.height = size * 2;
  c.style.width = c.style.height = `${size}px`;
  const g = c.getContext("2d");
  g.scale(size / 20, size / 20);
  g.lineJoin = "round"; g.strokeStyle = "#5b4038"; g.lineWidth = 0.8;
  g.beginPath(); g.moveTo(4, 7); g.lineTo(16, 7); g.lineTo(17, 19); g.lineTo(3, 19); g.closePath();
  g.fillStyle = "#f7c6d4"; g.fill(); g.stroke();
  g.beginPath(); g.arc(10, 7, 3, Math.PI, 0); g.stroke();
  g.fillStyle = "#ffffff"; g.fillRect(6.5, 11, 7, 4);
  g.fillStyle = "#5c5a9e"; g.font = "bold 2.6px system-ui"; g.textAlign = "center"; g.fillText("Thread & Co.", 10, 14);
  return c;
}

// ------------------------------------------------------------------ receipts
function receiptCard({ place, lines, icon, check }) {
  const p = hooks.profile();
  const b = BUILDINGS.find(x => x.id === place);
  const card = el("div", "receipt-card");
  const head = el("div", "receipt-head");
  head.append(el("span", "", `${b?.sign || "🧾"} ${b ? loc(b.name, p.target) : ""}`), el("span", "receipt-time",
    new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })));
  const body = el("div", "receipt-body");
  if (icon) body.appendChild(icon);
  const text = el("div", "receipt-lines");
  for (const line of lines) text.appendChild(el("div", "", line));
  body.appendChild(text);
  card.append(head, body);
  if (check) card.appendChild(el("div", "receipt-check", `👀 ${t("receiptCheck")}`));
  return card;
}

// ------------------------------------------------------------------ public
/** Things a character handed over (from the server's `delivered` list). */
export function playDelivered(list) {
  chain = chain.then(async () => {
    for (const d of list) {
      if (!hooks.isOpen()) return;
      const thing = consumableById(d.item.id);
      if (!thing) continue;
      if (FOOD.has(d.kind) || handoverOf(d.kind)?.kind === "post") await prepare(FOOD.has(d.kind) ? 1.6 : 1);
      if (!hooks.isOpen()) return;
      await counterToHand(thingCanvas(d.item.id, 72));
      const p = hooks.profile();
      const lines = (d.receipt || `1 × ${loc(thing.name, p.target)}`).split("\n");
      hooks.addToLog(receiptCard({ place: d.kind, lines, icon: thingCanvas(d.item.id, 44), check: FOOD.has(d.kind) }));
      hooks.addToLog(el("div", "chat-note", d.held ? `🤲 ${t("nowHolding", { item: loc(thing.name) })}` : `🎒 ${t("gotItem", { item: loc(thing.name) })}`));
      if (d.bonus) hooks.addToLog(el("div", "chat-note reward-note", t("fixBonus", { n: d.bonus })));
      hooks.scroll();
    }
  });
  return chain;
}

/** A clothing purchase: the item goes into a shopping bag, then to the closet. */
export function playPurchase(p) {
  chain = chain.then(async () => {
    if (!hooks.isOpen()) return;
    const item = itemById(p.itemId);
    const icon = size => {
      const c = document.createElement("canvas");
      c.width = c.height = size * 2;
      c.style.width = c.style.height = `${size}px`;
      drawItemIcon(c.getContext("2d"), p.itemId, p.color, size * 2, 10);
      return c;
    };
    await counterToHand(icon(72), { bag: true });
    const prof = hooks.profile();
    const line = `1 × ${itemLabel(item, p.color, prof.target)}${p.size ? ` (${p.size})` : ""} — 🪙 ${p.price}`;
    hooks.addToLog(receiptCard({ place: "clothing", lines: [line], icon: icon(44) }));
    hooks.addToLog(el("div", "chat-note", t("bagged")));
    hooks.scroll();
  });
  return chain;
}

/** The convenience store's till (server/kmart.js): everything goes into a bag (or your hands), then the receipt. */
export function playCheckout(k) {
  chain = chain.then(async () => {
    if (!hooks.isOpen()) return;
    if (k.items.length) {
      const row = el("div", "checkout-items");
      const ids = [...new Set(k.items.map(i => i.id))];
      ids.forEach(id => row.appendChild(thingCanvas(id, ids.length > 2 ? 44 : 56)));
      await counterToHand(row, { bag: k.bag });
    }
    if (!hooks.isOpen()) return;
    hooks.addToLog(receiptCard({ place: "kmart", lines: k.receipt.split("\n"), check: Boolean(k.glitched || k.fixed) }));
    if (k.fixed) hooks.addToLog(el("div", "chat-note reward-note", mt("fixed")));
    for (const id of new Set(k.free || [])) hooks.addToLog(el("div", "chat-note reward-note", mt("free", { item: loc(consumableById(id)?.name) })));
    if (k.items.length) hooks.addToLog(el("div", "chat-note", k.bag ? mt("bagYes") : mt("bagNo")));
    if (!k.fixed) hooks.addToLog(el("div", "chat-note", k.kept ? mt("receiptKept") : mt("receiptTossed")));
    hooks.scroll();
  });
  return chain;
}
