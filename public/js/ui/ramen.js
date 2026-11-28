// Hoshimaru Ramen's meal-ticket machine (食券機) in the browser (shared/ramen.js, server/ramen.js).
// Like a real one, the buttons are in Japanese; learners of other languages see their target language
// underneath. Every Japanese word on it can be tapped to look it up (the words sit above the buttons,
// not inside them, so tapping a word never presses a button). Each press buys one ticket; you hand
// the tickets to the chef, who serves what's on them (the ticket is your receipt).
import { request } from "../net.js";
import { loc } from "../i18n.js";
import { showToast, onState, renderState } from "./hud.js";
import { isTouch } from "../touch.js";
import { wordify } from "./words.js";
import { playSfx } from "../audio.js";
import { showTip } from "./cultureTip.js";
import { MENU, MACHINE, RAMEN_PLACE, menuItem, nearMachine, MACHINE_AT, MACHINE_BOX } from "/shared/ramen.js";
import { iso } from "../isoKit.js";

const $ = id => document.getElementById(id);
const n = (en, zh, ja, ko, es) => ({ en, zh, ja, ko, es });
// interface text, in your own language
const T = {
  prompt: n("🎫 Meal-ticket machine", "🎫 餐券机", "🎫 食券機", "🎫 식권 발매기", "🎫 Máquina de tickets"),
  task: n("Put coins in, press a lit button (one ticket per thing), take your ticket, then go in and hand your tickets to the chef. Tap a word to look it up.", "先投币，再按亮着的按钮（每样一张券），取走餐券，然后进店把券交给店长。点词可以查意思。", "コインを入れて、光ったボタンを押そう（1品につき1枚）。食券を取ったら、店に入って大将に渡そう。単語をタップすると意味がわかります。", "동전을 넣고 불이 켜진 버튼을 누르세요 (메뉴마다 한 장). 식권을 챙겨 가게에 들어가 사장님께 건네세요. 단어를 누르면 뜻을 볼 수 있어요.", "Mete monedas, pulsa un botón iluminado (un ticket por cosa), coge tu ticket y entra a dárselo al cocinero. Toca una palabra para buscarla."),
  insert: n("Insert a coin", "投一枚硬币", "コインを入れる", "동전 넣기", "Meter una moneda"),
  insert5: n("Insert 5", "投 5 枚", "5枚入れる", "5개 넣기", "Meter 5"),
  back: n("Change returned: {n} 🪙", "已退回找零：{n} 🪙", "おつり {n} 🪙 が戻りました", "거스름돈 {n} 🪙 반환", "Cambio devuelto: {n} 🪙"),
  handOver: n("Hand over your tickets ({n})", "把餐券交给店长（{n}张）", "食券を渡す（{n}枚）", "식권 건네기 ({n}장)", "Entregar los tickets ({n})"),
  goMachine: n("Go to the ticket machine", "去餐券机", "食券機へ行く", "식권 발매기로 가기", "Ir a la máquina de tickets"),
  handed: n("🎫 On the counter: {list}", "🎫 已交给店长：{list}", "🎫 渡した食券：{list}", "🎫 건넨 식권: {list}", "🎫 En la barra: {list}"),
  noMore: n("That's all your coins.", "你的金币都投进去了。", "コインはもうありません。", "코인을 다 넣었어요.", "Ya no te quedan monedas."),
  far: n("Go a little closer to the ticket machine.", "再走近餐券机一点。", "券売機にもう少し近づこう。", "발매기에 조금 더 가까이 가세요.", "Acércate un poco más a la máquina."),
  noCoins: n("Not enough coins: do a task or two first.", "金币不够：先去完成一两个任务吧。", "コインが足りません。先にタスクをいくつかやろう。", "코인이 부족해요. 먼저 과제를 몇 개 해 보세요.", "No tienes monedas suficientes: haz antes alguna tarea."),
  full: n("Your hands are full of tickets: hand some to the chef first.", "手里的券太多了：先交几张给店长吧。", "食券がいっぱい。先に大将に渡そう。", "식권이 너무 많아요. 먼저 사장님께 건네세요.", "Tienes demasiados tickets: dale algunos al cocinero primero."),
  yours: n("🎫 Your tickets", "🎫 你的餐券", "🎫 あなたの食券", "🎫 내 식권", "🎫 Tus tickets"),
  none: n("No tickets yet.", "还没有餐券。", "まだ食券がありません。", "아직 식권이 없어요.", "Aún no tienes tickets."),
  coins: n("Your coins: {n} 🪙", "你的金币：{n} 🪙", "所持コイン：{n} 🪙", "내 코인: {n} 🪙", "Tus monedas: {n} 🪙"),
  inDialogue: n("🎫 Tickets in your hand: {list}. Hand them to the chef.", "🎫 你手里的餐券：{list}。把它们交给店长。", "🎫 手元の食券：{list}。大将に渡そう。", "🎫 손에 든 식권: {list}. 사장님께 건네세요.", "🎫 Tickets en la mano: {list}. Dáselos al cocinero."),
  noneInDialogue: n("🎫 You have no meal tickets: the ticket machine is outside, just left of the door.", "🎫 你没有餐券：餐券机在店外，门的左边。", "🎫 食券がありません。食券機は店の外、入口の左にあります。", "🎫 식권이 없어요. 식권 발매기는 가게 밖, 입구 왼쪽에 있어요.", "🎫 No tienes tickets: la máquina está fuera, a la izquierda de la puerta."),
};
const say = (obj, vars = {}) => Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), loc(obj));

let profile = null;
let getScene = () => null;
let open = false;
let tickets = [];
let coins = 0;
let printed = null; // the ticket that just came out
let credit = 0;      // coins put into the machine and not spent yet (they're still yours: おつり gives them back)

export function initRamen(p, sceneGetter) {
  profile = p;
  getScene = sceneGetter;
  $("ramen-close").onclick = hide;
  setInterval(() => { // the machine closes when you walk away
    const s = getScene();
    if (open && s?.player && !nearMachine(s.player.x, s.player.y)) hide();
  }, 700);
}
let everBought = false; // used the machine before (then the first-time arrow never shows again)
onState(s => {
  if (s?.mealTickets) tickets = s.mealTickets;
  if (s?.coins != null) coins = s.coins;
  if (s?.ticketsBought) { everBought = true; stopPointing(); }
  if (open) render();
});

// ---------------------------------------------------------------- finding the machine
// The first time the chef sends you to the machine (and you've never used it), a pulsing ring and a
// bouncing arrow mark it on the street until you open it. Never again after the first ticket.
let pointer = null;
export function pointAtMachine() {
  if (everBought || pointer) return;
  const scene = getScene();
  if (!scene?.add) return;
  const foot = iso(MACHINE_AT.x, MACHINE_AT.y), top = iso(MACHINE_BOX.x + MACHINE_BOX.w / 2, MACHINE_BOX.y + MACHINE_BOX.h / 2, 96);
  const ring = scene.add.ellipse(foot.x, foot.y, 54, 27).setStrokeStyle(4, 0xf2c84b, 1).setFillStyle(0xf2c84b, 0.25).setDepth(-6900);
  const arrow = scene.add.text(top.x, top.y, "▼", { fontFamily: "system-ui", fontSize: "30px", color: "#f2c84b", stroke: "#3a3030", strokeThickness: 5 }).setOrigin(0.5, 1).setDepth(99500);
  const tweens = [
    scene.tweens.add({ targets: ring, scaleX: 1.35, scaleY: 1.35, alpha: 0.35, duration: 700, yoyo: true, repeat: -1 }),
    scene.tweens.add({ targets: arrow, y: top.y - 12, duration: 450, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }),
  ];
  pointer = { ring, arrow, tweens };
}
export function stopPointing() {
  if (!pointer) return;
  for (const tw of pointer.tweens) tw.remove();
  pointer.ring.destroy(); pointer.arrow.destroy();
  pointer = null;
}
/** "Go to the ticket machine" (from the chef's conversation): walk there (out through the door) and open it. */
export function walkToMachine() {
  const scene = getScene();
  if (!scene?.player) return;
  pointAtMachine();
  if (nearMachine(scene.player.x, scene.player.y)) { openMachine(); return; }
  const goal = { x: MACHINE_AT.x, y: MACHINE_AT.y };
  scene.walkTarget = { ...goal, npc: null, path: scene.routeVia(goal, null), best: Infinity, since: performance.now(), then: () => { if (nearMachine(scene.player.x, scene.player.y)) openMachine(); } };
  const m = iso(goal.x, goal.y);
  scene.walkMarker?.setPosition(m.x, m.y).setVisible(true);
}
/** Tickets in your hand right now (the chef's conversation shows the hand-over button when there are some). */
export const ticketsInHand = () => tickets;
/** Has this player ever bought a ticket? */
export const usedMachineBefore = () => everBought;

const keyHint = () => (isTouch() ? "" : " (E)");
/** The prompt next to the machine, or null. */
export function ramenPrompt(s) {
  if (s.talkingTo || !s.player || open || s.riding) return null;
  return nearMachine(s.player.x, s.player.y) ? say(T.prompt) + keyHint() : null;
}
/** E / tap next to the machine: open it. Returns true if handled. */
export function ramenInteract(s) {
  if (s.talkingTo || !s.player || !nearMachine(s.player.x, s.player.y)) return false;
  openMachine();
  return true;
}

// a word or line on the machine: Japanese (tappable), with your target language underneath unless you're learning Japanese
const ja = text => wordify(text, { lang: "ja", place: RAMEN_PLACE });
const under = obj => (profile.target === "ja" ? null : el("small", "rm-under", obj[profile.target]));
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

async function openMachine() {
  const res = await request("ramen:machine", {}).catch(() => null);
  if (!res?.ok) { showToast(say(T.far)); return; }
  tickets = res.tickets; coins = res.coins; printed = null; credit = 0;
  open = true;
  stopPointing(); // found it
  render();
  $("ramen-machine").classList.remove("hidden");
  showTip(RAMEN_PLACE, "lt-shokken", { once: true }); // how a 食券 shop works (once)
}
function hide() {
  if (open && credit > 0) showToast(say(T.back, { n: credit }), 2500); // walking away: the change comes back
  credit = 0;
  open = false;
  $("ramen-machine").classList.add("hidden");
}

function render() {
  const title = $("ramen-title");
  title.replaceChildren(ja(`🎫 ${MACHINE.machine.ja}`));
  $("ramen-task").textContent = say(T.task);
  const screen = $("ramen-screen");
  screen.replaceChildren();
  const head = el("div", "rm-head");
  head.append(ja(printed ? MACHINE.take.ja : MACHINE.insert.ja));
  const u = under(printed ? MACHINE.take : MACHINE.insert); if (u) head.append(u);
  screen.append(head);
  // the money put in (投入金額), the coin slot and the change lever (おつり)
  const money = el("div", "rm-money");
  const shown = el("div", "rm-credit");
  shown.append(ja(MACHINE.inserted.ja), el("b", "", ` ${credit} 🪙`));
  const u2 = under(MACHINE.inserted); if (u2) shown.append(u2);
  const slot = el("div", "rm-slot");
  const add = k => () => {
    const left = coins - credit;
    if (left <= 0) { showToast(say(coins > 0 ? T.noMore : T.noCoins)); return; }
    credit += Math.min(k, left); printed = null; playSfx("coin"); render();
  };
  const one = el("button", "btn-small rm-insert", `🪙 ${say(T.insert)}`); one.type = "button"; one.onclick = add(1);
  const five = el("button", "btn-small rm-insert", `🪙 ${say(T.insert5)}`); five.type = "button"; five.onclick = add(5);
  const change = el("button", "btn-small rm-change"); change.type = "button";
  change.append(el("span", "", "↩ "), ja(MACHINE.change.ja)); // (tap the word to look it up; the button returns the coins)
  change.disabled = credit <= 0;
  change.onclick = e => { if (e.target.closest(".word")) return; showToast(say(T.back, { n: credit }), 2500); credit = 0; render(); };
  if (profile.target !== "ja") change.title = MACHINE.change[profile.target];
  slot.append(one, five, change);
  money.append(shown, slot);
  screen.append(money);
  // the buttons: the Japanese word (tappable) above a button with the price; lit when enough is in
  const grid = el("div", "rm-grid");
  for (const m of MENU) {
    const cell = el("div", `rm-cell${credit >= m.coins ? " lit" : ""}`);
    cell.style.setProperty("--c", m.color);
    const label = el("div", "rm-label");
    label.append(ja(m.ja));
    const t = under(m.name); if (t) label.append(t);
    const b = el("button", "rm-btn", `${m.coins} 🪙`);
    b.type = "button";
    b.disabled = credit < m.coins;
    b.onclick = () => buy(m.item);
    cell.append(label, b);
    grid.append(cell);
  }
  screen.append(grid);
  screen.append(el("div", "rm-coins", say(T.coins, { n: coins - credit })));
  // the tray the ticket drops into
  const tray = el("div", "rm-tray");
  const fresh = printed && tickets.find(t => t.uid === printed);
  if (fresh) tray.append(ticketArt(fresh, true));
  screen.append(tray);
  // the tickets in your hand
  const mine = el("div", "rm-mine");
  mine.append(el("b", "", say(T.yours)));
  if (!tickets.length) mine.append(el("div", "rm-none", say(T.none)));
  for (const t of tickets) mine.append(ticketArt(t, printed && t.uid === printed));
  $("ramen-tickets").replaceChildren(mine);
}

/** A little paper ticket: 食券 · the dish · price. */
function ticketArt(t, fresh = false) {
  const m = menuItem(t.item);
  const d = el("div", `rm-ticket${fresh ? " fresh" : ""}`);
  d.append(el("span", "rm-t-head", MACHINE.ticket.ja), el("b", "", m.ja), el("span", "", `${m.coins} 🪙`));
  if (profile.target !== "ja") d.title = m.name[profile.target];
  return d;
}

async function buy(item) {
  const res = await request("ramen:buy", { item }).catch(() => null);
  if (!res?.ok) { showToast(say(res?.error === "coins" ? T.noCoins : res?.error === "full" ? T.full : T.far)); return; }
  playSfx("ticket");
  tickets = res.tickets; coins = res.coins; printed = res.ticket.uid;
  credit = Math.max(0, credit - (menuItem(item)?.coins || 0)); // (the price comes out of what you put in)
  render();
  const s = await request("tasks:get", {}).catch(() => null);
  if (s?.state) renderState(s.state);
}

// the chef mentions the machine (in any of the languages): the first-time arrow
const MENTION = /食券機|券売機|ticket machine|餐券机|售票机|发券机|식권 ?발매기|발매기|máquina/i;
const listOf = ts => {
  const counts = {};
  for (const t of ts) counts[t.item] = (counts[t.item] || 0) + 1;
  return Object.entries(counts).map(([id, k]) => `${menuItem(id).ja}${k > 1 ? ` ×${k}` : ""}`).join("、");
};
/** The chef's conversation: the hand-over button (tickets still in your hand) and the way to the machine. */
export function chefActions(box, reply, { handOver, goToMachine }) {
  box.replaceChildren();
  const inHand = tickets.filter(t => !t.handed), onCounter = tickets.filter(t => t.handed);
  if (onCounter.length) box.append(el("div", "rm-on-counter", say(T.handed, { list: listOf(onCounter) })));
  if (inHand.length) {
    const b = el("button", "btn-primary rm-hand"); b.type = "button";
    b.append(el("span", "", "🎫 食券を渡す")); // (plain text: the whole button hands the tickets over)
    if (profile.target !== "ja") b.append(el("small", "rm-under", say(T.handOver, { n: inHand.length })));
    else b.append(el("small", "rm-under", `${inHand.length}枚`));
    b.onclick = () => handOver();
    box.append(b);
  }
  const go = el("button", "btn-small rm-go", `🚶 ${say(T.goMachine)}`); go.type = "button";
  go.onclick = goToMachine;
  if (reply && MENTION.test(reply) && !everBought) { go.classList.add("pulse"); pointAtMachine(); }
  else if (!tickets.length && !everBought) go.classList.add("pulse");
  box.append(go);
}

/** A note for the start of a conversation with the chef: the tickets in your hand. */
export function ticketsNote() {
  if (!tickets.length) return say(T.noneInDialogue);
  const counts = {};
  for (const t of tickets) counts[t.item] = (counts[t.item] || 0) + 1;
  return say(T.inDialogue, { list: Object.entries(counts).map(([id, k]) => `${menuItem(id).ja}${k > 1 ? ` ×${k}` : ""}`).join("、") });
}
