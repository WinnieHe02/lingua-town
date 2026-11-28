// Photocards (shared/kpop.js): drawing a card (the member as an avatar on their version's colours),
// the 🃏 binder (every card in a grid, with how many you have), and the reveal when an album or the
// fan-sign gives you one. Trades are in trade.js.
import { loc } from "../i18n.js";
import { onState, showToast } from "./hud.js";
import { drawAvatar, avatarSpec, AV_W, AV_H } from "../avatar.js";
import { PHOTOCARDS, ALBUM, MEMBERS, memberById, photocardById, photocardLabel } from "/shared/kpop.js";
import { kt } from "./kpopText.js";
import { renderGoodsBinder, setGoodsLang } from "./goods.js";
import { gt } from "./goodsText.js";

const $ = id => document.getElementById(id);
let myCards = []; // [{ uid, id }]
let lang = "en";
let tab = "cards"; // the collection binder's tab: "cards" (STARMILK photocards) or "goods" (Lantern Fox Patrol)
const listeners = new Set();
export const ownedCards = () => myCards;
export const onCards = fn => listeners.add(fn);

/** A canvas with one photocard (w × 1.45w). */
export function cardCanvas(cardId, w = 90) {
  const card = photocardById(cardId);
  const m = memberById(card?.member);
  const h = Math.round(w * 1.45);
  const c = document.createElement("canvas");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = w * dpr; c.height = h * dpr;
  c.style.width = `${w}px`; c.style.height = `${h}px`;
  const g = c.getContext("2d");
  g.scale(dpr, dpr);
  if (!card || !m) return c;
  const v = ALBUM.versions.find(x => x.id === card.version);
  const r = w * 0.08;
  const round = (x, y, ww, hh, rr) => { g.beginPath(); g.roundRect(x, y, ww, hh, rr); };
  // the card: a polaroid for signed ones, the version's colours otherwise
  round(0, 0, w, h, r);
  g.fillStyle = card.signed ? "#fffdf8" : v.color; g.fill();
  const inner = card.signed ? [w * 0.07, w * 0.07, w * 0.86, h * 0.68] : [w * 0.05, w * 0.05, w * 0.9, h * 0.9];
  const grad = g.createLinearGradient(0, inner[1], 0, inner[1] + inner[3]);
  grad.addColorStop(0, "#ffffff"); grad.addColorStop(1, card.signed ? "#fde7f3" : m.color);
  round(...inner, r * 0.7); g.fillStyle = grad; g.fill();
  // sparkles
  g.fillStyle = "rgba(255,255,255,0.9)";
  for (const [sx, sy] of [[0.18, 0.14], [0.82, 0.22], [0.75, 0.6]]) { g.beginPath(); g.arc(inner[0] + inner[2] * sx, inner[1] + inner[3] * sy, w * 0.025, 0, Math.PI * 2); g.fill(); }
  // the member (avatar, from the waist up)
  const spec = avatarSpec(m.look, m.outfit);
  const scale = (inner[2] * 0.95) / AV_W;
  g.save();
  g.beginPath(); g.roundRect(...inner, r * 0.7); g.clip();
  g.translate(inner[0] + (inner[2] - AV_W * scale) / 2, inner[1] + inner[3] * 0.08);
  g.scale(scale, scale);
  drawAvatar(g, spec, { face: "happy" });
  g.restore();
  // name strip
  // the member's name on a little pill
  const ny = h * 0.8;
  g.font = `bold ${Math.round(w * 0.13)}px Nunito, 'Apple SD Gothic Neo', 'PingFang SC', system-ui, sans-serif`;
  g.textAlign = "center";
  const tw = g.measureText(m.name.ko).width + w * 0.16;
  round(w / 2 - tw / 2, ny - w * 0.02, tw, w * 0.17, w * 0.085); g.fillStyle = card.signed ? "#fde7f3" : "rgba(255,255,255,0.92)"; g.fill();
  g.fillStyle = "#3a3048";
  g.fillText(m.name.ko, w / 2, ny + w * 0.11);
  if (card.signed) { // a scribbled signature and a heart
    g.strokeStyle = m.color; g.lineWidth = w * 0.025; g.lineCap = "round";
    g.beginPath(); g.moveTo(w * 0.22, h * 0.6); g.bezierCurveTo(w * 0.35, h * 0.45, w * 0.45, h * 0.7, w * 0.58, h * 0.52); g.bezierCurveTo(w * 0.65, h * 0.45, w * 0.7, h * 0.6, w * 0.8, h * 0.5); g.stroke();
    g.fillStyle = "#f15bb5"; g.font = `${Math.round(w * 0.14)}px system-ui`; g.fillText("♥", w * 0.8, h * 0.66);
  } else {
    g.fillStyle = "rgba(255,255,255,0.95)"; g.font = `bold ${Math.round(w * 0.075)}px system-ui`;
    g.fillText("STARMILK", w / 2, h * 0.9);
  }
  return c;
}

// ---------------------------------------------------------------- the binder
function count(id) { return myCards.filter(c => c.id === id).length; }

function renderBinder() {
  $("binder-title").textContent = gt("collection");
  $("binder-tabs").replaceChildren(...[["cards", gt("tabCards")], ["goods", gt("tabGoods")]].map(([id, label]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `nb-tab${tab === id ? " active" : ""}`;
    b.textContent = label;
    b.onclick = () => { tab = id; renderBinder(); };
    return b;
  }));
  const grid = $("binder-grid");
  if (tab === "goods") { renderGoodsBinder(grid, $("binder-count")); return; }
  grid.replaceChildren();
  const distinct = new Set(myCards.map(c => c.id)).size;
  $("binder-count").textContent = myCards.length ? kt("binderCount", { n: distinct, total: PHOTOCARDS.length }) : kt("binderEmpty");
  for (const rowCards of [...ALBUM.versions.map(v => PHOTOCARDS.filter(c => c.version === v.id)), PHOTOCARDS.filter(c => c.signed)]) {
    const row = document.createElement("div");
    row.className = "binder-row";
    const head = document.createElement("div");
    head.className = "binder-head";
    head.textContent = rowCards[0].signed ? "✍️" : loc(ALBUM.versions.find(v => v.id === rowCards[0].version).name);
    row.appendChild(head);
    for (const card of rowCards) {
      const slot = document.createElement("div");
      const n = count(card.id);
      slot.className = `binder-slot${n ? "" : " empty"}`;
      slot.title = photocardLabel(card, lang);
      slot.appendChild(n ? cardCanvas(card.id, 56) : Object.assign(document.createElement("span"), { textContent: memberById(card.member).name.ko }));
      if (n > 1) slot.appendChild(Object.assign(document.createElement("b"), { className: "binder-n", textContent: `×${n}` }));
      if (n) slot.onclick = () => reveal(card.id, null, true);
      row.appendChild(slot);
    }
    grid.appendChild(row);
  }
}

export function openBinder(which = null) { if (which) tab = which; renderBinder(); $("binder").classList.remove("hidden"); }

/** Show one card big: after an album, at the fan-sign, or from the binder. */
export function reveal(cardId, text, quiet = false) {
  const box = $("card-reveal");
  box.replaceChildren();
  const c = cardCanvas(cardId, 150);
  c.className = "reveal-card";
  const cap = document.createElement("div");
  cap.className = "reveal-cap";
  cap.textContent = text || photocardLabel(photocardById(cardId), lang);
  box.append(c, cap);
  box.classList.remove("hidden");
  box.onclick = () => box.classList.add("hidden");
  if (!quiet) setTimeout(() => box.classList.add("hidden"), 4500);
}

/** A card just arrived (from an album). */
export function gotCard(cardId) {
  const label = photocardLabel(photocardById(cardId), lang);
  reveal(cardId, kt("got", { card: label }));
}

export function initPhotocards(profile) {
  lang = profile.native || "en";
  setGoodsLang(lang);
  $("hud-cards").textContent = gt("collection");
  $("hud-cards").onclick = () => { $("hud-cards").blur(); $("binder").classList.contains("hidden") ? openBinder() : $("binder").classList.add("hidden"); };
  $("binder-close").onclick = () => $("binder").classList.add("hidden");
}

onState(state => {
  if (!state?.photocards) return;
  myCards = state.photocards;
  $("hud-cards").classList.toggle("hidden", false);
  if (!$("binder").classList.contains("hidden")) renderBinder();
  listeners.forEach(fn => fn(myCards));
});

export { MEMBERS };
