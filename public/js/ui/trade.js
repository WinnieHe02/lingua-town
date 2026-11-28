// Photocard trades with another player (server/photocards.js): propose from their player card, then
// both pick cards to offer and talk it over in the trade chat. Confirming unlocks only after you've
// sent a message (and, if you're learning Korean, at least one in Korean). The server checks and swaps.
import { request, socket } from "../net.js";
import { showToast } from "./hud.js";
import { sendWithGuidelines } from "./guidelines.js";
import { onCardOpen, cardTarget, closePlayerCard } from "./social.js";
import { photocardById, photocardLabel } from "/shared/kpop.js";
import { cardCanvas, ownedCards, onCards } from "./photocards.js";
import { kt } from "./kpopText.js";
import { goodById, goodLabel } from "/shared/anime.js";
import { goodCanvas, ownedGoods, onGoods } from "./goods.js";
import { gt } from "./goodsText.js";

// 譲/求 trades of Lantern Fox Patrol goods (kind "goods"): phrase buttons, so everyone can write a bit of Japanese
const PHRASES = ["譲：", "求：", "交換お願いします！", "いいですよ！", "ありがとうございます！"];
const isGoods = () => view?.kind === "goods";

const $ = id => document.getElementById(id);
let view = null;   // the server's view of the open trade
let lang = "en";
let myName = "";

function cardButton(card, { selected = false, onclick = null } = {}) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = `trade-card${selected ? " selected" : ""}`;
  b.title = isGoods() ? goodLabel(goodById(card.id), lang) : photocardLabel(photocardById(card.id), lang);
  b.appendChild(isGoods() ? goodCanvas(card.id, 46) : cardCanvas(card.id, 46));
  if (onclick) b.onclick = onclick; else b.disabled = true;
  return b;
}

function logLine(cls, text, name) {
  const row = document.createElement("div");
  row.className = cls;
  if (name) row.appendChild(Object.assign(document.createElement("b"), { textContent: `${name}: ` }));
  row.appendChild(document.createTextNode(text));
  $("trade-log").appendChild(row);
  $("trade-log").scrollTop = $("trade-log").scrollHeight;
}

function render() {
  if (!view) return;
  const them = view.with.name;
  const goods = isGoods();
  $("trade-title").textContent = goods ? gt("tradeTitle", { name: them }) : kt("tradeTitle", { name: them });
  $("trade-mine-label").textContent = kt("myOffer");
  $("trade-theirs-label").textContent = kt("theirOffer", { name: them });
  $("trade-cards-label").textContent = goods ? gt("myGoods") : kt("myCards");
  const offered = new Set(view.mine.map(c => c.uid));
  const fill = (el, cards) => { el.replaceChildren(...(cards.length ? cards.map(c => cardButton(c)) : [Object.assign(document.createElement("span"), { className: "muted", textContent: kt("nothing") })])); };
  fill($("trade-mine"), view.mine);
  fill($("trade-theirs"), view.theirs);
  const open = view.status === "open";
  $("trade-cards").replaceChildren(...(goods ? ownedGoods() : ownedCards()).map(c => cardButton(c, { selected: offered.has(c.uid), onclick: open ? () => toggle(c.uid) : null })));
  // what's still needed before confirming
  const lines = [];
  if (view.status === "invited") lines.push(kt("waiting", { name: them }));
  if (open) {
    if (view.needs.includes("message")) lines.push(kt("needMessage"));
    if (view.needs.includes("korean")) lines.push(kt("needKorean"));
    if (view.needs.includes("japanese")) lines.push(gt("needJapanese"));
    else if (view.needs.includes("partnerJapanese")) lines.push(gt("waitJapanese", { name: them }));
    if (goods) {
      if (view.theirNeeds.includes("message")) lines.push(gt("theyNeedMessage", { name: them }));
      if (view.theirNeeds.includes("japanese") || view.theirNeeds.includes("partnerJapanese")) lines.push(gt("partnerNeedsYou", { name: them }));
    } else if (view.theirNeeds.length) lines.push(kt("theyNeed", { name: them, korean: view.theirNeeds.includes("korean") ? kt("inKorean") : "" }));
    if (view.confirmed.me) lines.push(kt("confirmedMe", { name: them }));
    if (view.confirmed.them) lines.push(kt("confirmedThem", { name: them }));
  }
  if (view.status === "done") lines.push(goods ? gt("done") : kt("done"));
  if (view.status === "ended") lines.push(kt("ended"));
  $("trade-status").replaceChildren(...lines.map(l => Object.assign(document.createElement("div"), { textContent: l })));
  const can = open && !view.needs.length && !view.confirmed.me && (view.mine.length || view.theirs.length);
  $("trade-confirm").disabled = !can;
  $("trade-confirm").textContent = kt("confirm");
  $("trade-cancel").textContent = kt("cancel");
  $("trade-input").placeholder = kt("chatHint");
  $("trade-input").disabled = !open;
  // phrase buttons in a 譲/求 trade
  $("trade-chips").classList.toggle("hidden", !(goods && open));
  if (goods && open && !$("trade-chips").childElementCount) {
    $("trade-chips").append(Object.assign(document.createElement("span"), { className: "muted", textContent: gt("phrases") }), ...PHRASES.map(p => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip"; b.textContent = p;
      b.onclick = () => { const i = $("trade-input"); i.value = `${i.value}${i.value && !i.value.endsWith(" ") ? " " : ""}${p}`; i.focus(); };
      return b;
    }));
  }
  $("trade").classList.remove("hidden");
}

async function toggle(uid) {
  const now = new Set(view.mine.map(c => c.uid));
  if (now.has(uid)) now.delete(uid); else now.add(uid);
  const res = await request("trade:offer", { uids: [...now] }).catch(() => null);
  if (res?.trade) { view = res.trade; render(); }
}

async function start(info, kind = "photocard") {
  let res;
  try { res = await sendWithGuidelines("trade:propose", { id: info.id, kind }); } catch { return; }
  if (!res.ok) { showToast(res.error === "busy" ? kt("busy") : kt("ended")); return; }
  view = res.trade;
  $("trade-log").replaceChildren();
  $("trade-chips").replaceChildren();
  render();
}

function close() {
  if (view && (view.status === "open" || view.status === "invited")) request("trade:cancel", {}).catch(() => {});
  view = null;
  $("trade").classList.add("hidden");
}

export function initTrade(profile) {
  lang = profile.native || "en";
  myName = profile.name;
  // the button on another player's card
  onCardOpen(() => { $("pc-trade").textContent = kt("pcTrade"); $("pc-trade-goods").textContent = gt("pcTrade"); });
  $("pc-trade").onclick = () => { const who = cardTarget(); if (!who) return; closePlayerCard(); start(who); };
  $("pc-trade-goods").onclick = () => { const who = cardTarget(); if (!who) return; closePlayerCard(); start(who, "goods"); };
  $("trade-close").onclick = close;
  $("trade-cancel").onclick = close;
  $("trade-confirm").onclick = async () => {
    const res = await request("trade:confirm", {}).catch(() => null);
    if (res?.trade) { view = res.trade; render(); }
    if (res?.done) showToast(kt("done"), 4000);
  };
  const send = async () => {
    const text = $("trade-input").value.trim();
    if (!text || !view) return;
    $("trade-input").value = "";
    const res = await sendWithGuidelines("trade:say", { text }).catch(() => ({ ok: false }));
    if (!res.ok) $("trade-input").value = text;
  };
  $("trade-send").onclick = send;
  $("trade-input").addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); send(); } });

  socket.on("trade:invite", ({ id, kind, from }) => {
    const card = $("trade-invite");
    $("trade-invite-text").textContent = kind === "goods" ? gt("tradeInvite", { name: from.name }) : kt("tradeInvite", { name: from.name });
    $("trade-accept").textContent = kt("accept");
    $("trade-decline").textContent = kt("decline");
    card.classList.remove("hidden");
    $("trade-accept").onclick = async () => {
      card.classList.add("hidden");
      const res = await request("trade:answer", { id, accept: true }).catch(() => null);
      if (res?.trade) { view = res.trade; $("trade-log").replaceChildren(); $("trade-chips").replaceChildren(); render(); }
    };
    $("trade-decline").onclick = () => { card.classList.add("hidden"); request("trade:answer", { id, accept: false }).catch(() => {}); };
  });
  socket.on("trade:state", v => { if (!view || view.id === v.id) { view = v; render(); } });
  socket.on("trade:message", m => { if (view) logLine(`chat-line${m.name === myName ? " mine" : ""}`, m.text, m.name === myName ? null : m.name); });
  socket.on("trade:ended", () => { $("trade-invite").classList.add("hidden"); if (view) { view.status = "ended"; render(); } });
  onCards(() => { if (view && !$("trade").classList.contains("hidden")) render(); });
  onGoods(() => { if (view && !$("trade").classList.contains("hidden")) render(); });
}
