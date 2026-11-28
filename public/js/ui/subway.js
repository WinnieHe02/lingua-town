// The subway in the browser (shared/subway.js, server/subway.js): the ticket machine at a station
// entrance, in the language you're learning (every word can be tapped); then the ride: a few
// seconds on the train with the station announcement, while the server moves you and the district
// you're going to is drawn (the ride is its loading time); then the area's title card, and the
// district's music fades in through the audio manager.
import { request } from "../net.js";
import { loc } from "../i18n.js";
import { showToast, renderState } from "./hud.js";
import { isTouch } from "../touch.js";
import { wordify } from "./words.js";
import { speak, stopSpeaking } from "../speech.js";
import { playSfx } from "../audio.js";
import { setRidePlace } from "./sound.js";
import { STATIONS, OTHER_STOPS, MACHINE, ANNOUNCE, TICKET_COINS, CARD_COINS, RIDE_MS, REACH, stationAt, otherEnd } from "/shared/subway.js";
import { DISTRICTS } from "/shared/places.js";

const $ = id => document.getElementById(id);
const n = (en, zh, ja, ko, es) => ({ en, zh, ja, ko, es });
// interface text in your own language
const T = {
  prompt: n("🚇 Subway: ticket machine", "🚇 地铁：售票机", "🚇 地下鉄：券売機", "🚇 지하철: 발매기", "🚇 Metro: máquina de billetes"),
  task: n("Buy a ticket to {dest}. The machine is in {lang}: tap any word to look it up.", "买一张去{dest}的票。售票机用的是{lang}：点任何词都能查。", "{dest}までのきっぷを買おう。券売機は{lang}です。単語をタップすると調べられます。", "{dest}행 승차권을 사세요. 발매기는 {lang}로 되어 있어요. 단어를 누르면 뜻을 볼 수 있어요.", "Compra un billete a {dest}. La máquina está en {lang}: toca cualquier palabra para buscarla."),
  coins: n("{n} 🪙", "{n} 🪙", "{n} 🪙", "{n} 🪙", "{n} 🪙"),
  have: n("✓ you have one", "✓ 你已经有了", "✓ 持っています", "✓ 가지고 있어요", "✓ ya tienes una"),
  far: n("Go a little closer to the ticket machine.", "再走近售票机一点。", "券売機にもう少し近づこう。", "발매기에 조금 더 가까이 가세요.", "Acércate un poco más a la máquina."),
  noCoins: n("Not enough coins: do a task or two first.", "金币不够：先去完成一两个任务吧。", "コインが足りません。先にタスクをいくつかやろう。", "코인이 부족해요. 먼저 과제를 몇 개 해 보세요.", "No tienes monedas suficientes: haz antes alguna tarea."),
  tapCard: n("📇 Tap your card", "📇 刷卡", "📇 カードをタッチ", "📇 카드 대기", "📇 Acercar la tarjeta"),
};
const say = (obj, vars = {}) => Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), loc(obj));
const LANG_NAMES = { en: n("English", "英语", "英語", "영어", "inglés"), zh: n("Chinese", "中文", "中国語", "중국어", "chino"), ja: n("Japanese", "日语", "日本語", "일본어", "japonés"), ko: n("Korean", "韩语", "韓国語", "한국어", "coreano"), es: n("Spanish", "西班牙语", "スペイン語", "스페인어", "español") };

let profile = null;
let getScene = () => null;
let open = null;   // { station, step, wrong, started, card }
let riding = false;

// ---------------------------------------------------------------- the town
export function initSubway(p, sceneGetter) {
  profile = p;
  getScene = sceneGetter;
  $("subway-close").onclick = hide;
  setInterval(() => { // the machine closes when you walk away
    const s = getScene();
    if (open && s?.player && !stationAt(s.player.x, s.player.y)) hide();
  }, 700);
}

const keyHint = () => (isTouch() ? "" : " (E)");
/** The prompt near a station entrance, or null. */
export function subwayPrompt(s) {
  if (riding || s.talkingTo || !s.player || open) return null;
  return stationAt(s.player.x, s.player.y) ? say(T.prompt) + keyHint() : null;
}
/** E / tap near an entrance: the ticket machine. Returns true if handled. */
export function subwayInteract(s) {
  if (riding || s.talkingTo || !s.player) return false;
  const st = stationAt(s.player.x, s.player.y);
  if (!st) return false;
  openMachine(st);
  return true;
}

// ---------------------------------------------------------------- the ticket machine
const target = () => profile.target;
const tl = obj => obj[target()];                         // machine text, in the language you're learning
const words = text => wordify(text, { lang: target(), place: "subway" }); // tappable

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
function btn(content, onclick, cls = "sw-btn") {
  const b = el("button", cls);
  b.type = "button";
  if (typeof content === "string") b.textContent = content; else b.append(content);
  b.onclick = onclick;
  return b;
}

async function openMachine(st) {
  const res = await request("subway:machine", {}).catch(() => null);
  if (!res?.ok) { showToast(say(T.far)); return; }
  open = { station: st, step: "pick", wrong: 0, started: performance.now(), card: res.card, coins: res.coins, paid: res.ticket };
  if (res.ticket) open.step = "board";
  render();
  $("subway").classList.remove("hidden");
}
function hide() { open = null; $("subway").classList.add("hidden"); }

function render() {
  if (!open) return;
  const dest = otherEnd(open.station.id);
  $("subway-title").replaceChildren(words(`Ⓜ ${tl(MACHINE.title)}`));
  $("subway-task").textContent = say(T.task, { dest: loc(dest.name), lang: loc(LANG_NAMES[target()]) });
  const screen = $("subway-screen");
  screen.replaceChildren();
  const line = text => { const p = el("div", "sw-line"); p.append(words(text)); return p; };

  if (open.step === "pick") {
    screen.append(line(tl(MACHINE.pick)));
    const row = el("div", "sw-row");
    // (button labels are plain text: tapping a word inside a button would look it up instead of pressing it)
    const tk = el("span", "", tl(MACHINE.ticket)); tk.append(el("small", "", ` ${say(T.coins, { n: TICKET_COINS })}`));
    const cd = el("span", "", tl(MACHINE.card)); cd.append(el("small", "", open.card ? ` ${say(T.have)}` : ` ${say(T.coins, { n: CARD_COINS })}`));
    row.append(btn(tk, () => { open.step = "where"; render(); }), btn(cd, () => { open.step = open.card ? "tap" : "buycard"; render(); }));
    screen.append(row);
  }
  if (open.step === "where") {
    screen.append(line(tl(MACHINE.where)));
    const stops = [dest, ...OTHER_STOPS];
    open.order ||= stops.map(s => s.id).sort(() => Math.random() - 0.5);
    const grid = el("div", "sw-grid");
    for (const id of open.order) {
      const s = stops.find(x => x.id === id);
      grid.append(btn(tl(s.name), () => pick(s.id)));
    }
    screen.append(grid);
    if (open.error) { const e = el("div", "sw-error"); e.append(words(open.error)); screen.append(e); }
    // after two wrong tries: the stops in your own language
    if (open.wrong >= 2) screen.append(el("div", "sw-hint", `💡 ${open.order.map(id => { const s = stops.find(x => x.id === id); return `${tl(s.name)} = ${loc(s.name)}`; }).join(" · ")}`));
  }
  if (open.step === "fare") {
    screen.append(line(`${tl(MACHINE.fare)}: ${TICKET_COINS} 🪙`));
    screen.append(btn(tl(MACHINE.pay), payTicket, "sw-btn sw-go"));
  }
  if (open.step === "buycard") {
    screen.append(line(tl(MACHINE.buyCard)));
    screen.append(btn(`${tl(MACHINE.pay)} · ${CARD_COINS} 🪙`, buyCard, "sw-btn sw-go"));
  }
  if (open.step === "tap") {
    screen.append(line(tl(MACHINE.tap)));
    screen.append(btn(say(T.tapCard), tapCard, "sw-btn sw-go sw-card"));
  }
  if (open.step === "board") {
    screen.append(line(open.how === "card" ? tl(MACHINE.tapped) : tl(MACHINE.printed)));
    if (open.how !== "card") screen.append(ticketArt(dest));
    screen.append(btn(`🚇 ${tl(MACHINE.board)}`, board, "sw-btn sw-go"));
  }
}

/** A little paper ticket. */
function ticketArt(dest) {
  const t = el("div", "sw-ticket");
  t.append(el("b", "", `${tl(open.station.name)} → ${tl(dest.name)}`), el("span", "", `${TICKET_COINS} 🪙 · ${new Date().toLocaleDateString()}`));
  return t;
}

async function pick(id) {
  const dest = otherEnd(open.station.id);
  if (id !== dest.id) { // the reading task: wrong stop
    open.wrong++;
    open.error = tl(MACHINE.otherLine);
    render();
    $("subway-screen").classList.remove("shake"); void $("subway-screen").offsetWidth; $("subway-screen").classList.add("shake");
    return;
  }
  open.error = null;
  open.step = "fare";
  open.dest = id;
  render();
}

async function payTicket() {
  const res = await request("subway:pay", { how: "ticket", dest: open.dest, wrong: open.wrong, seconds: (performance.now() - open.started) / 1000 }).catch(() => null);
  if (!res?.ok) { showToast(say(res?.error === "coins" ? T.noCoins : T.far)); return; }
  playSfx("ticket");
  refreshCoins();
  open.how = "ticket";
  open.step = "board";
  render();
}
async function buyCard() {
  const res = await request("subway:card", {}).catch(() => null);
  if (!res?.ok) { showToast(say(res?.error === "coins" ? T.noCoins : T.far)); return; }
  refreshCoins();
  open.card = true;
  open.step = "tap";
  render();
}
async function tapCard() {
  const res = await request("subway:pay", { how: "card", wrong: open.wrong, seconds: (performance.now() - open.started) / 1000 }).catch(() => null);
  if (!res?.ok) { showToast(say(T.far)); return; }
  playSfx("beep");
  open.how = "card";
  open.step = "board";
  render();
}
async function refreshCoins() {
  const s = await request("tasks:get", {}).catch(() => null);
  if (s?.state) renderState(s.state);
}

// ---------------------------------------------------------------- the ride
const wait = ms => new Promise(r => setTimeout(r, ms));

async function board() {
  const from = open.station, to = otherEnd(from.id);
  const scene = getScene();
  hide();
  riding = true;
  scene.riding = true;
  setRidePlace("subwayride"); // the music fades out; the train rumbles
  const overlay = $("ride");
  overlay.classList.remove("hidden", "out");
  const ann = $("ride-announce");
  ann.replaceChildren();
  $("ride-display").textContent = `${tl(ANNOUNCE.nextShort)} ▶ ${tl(to.name)}`;
  startTrain();
  // the district you're going to is drawn while you ride (its loading time)
  const loading = wait(50).then(() => scene.loadDistrict?.(to.district));
  const res = await request("subway:board", {}).catch(() => null);
  if (!res?.ok) { await endRide(false); showToast(say(T.far)); return; }
  await loading;
  await wait(900);
  playSfx("chime");
  const line1 = tl(ANNOUNCE.next).replace("{station}", tl(to.name));
  ann.replaceChildren(words(line1));
  speak(line1, target(), "announcer");
  await wait(RIDE_MS - 2600);
  const line2 = tl(ANNOUNCE.arrive).replace("{station}", tl(to.name));
  ann.replaceChildren(words(line2));
  speak(line2, target(), "announcer");
  await wait(1700);
  await endRide(true, to);
}

async function endRide(arrived, to) {
  stopTrain();
  stopSpeaking();
  const overlay = $("ride");
  overlay.classList.add("out");
  await wait(600);
  overlay.classList.add("hidden");
  setRidePlace(null); // you hear where you are again: the district's music fades in
  riding = false;
  const scene = getScene();
  if (scene) scene.riding = false;
  if (arrived) titleCard(to);
}

/** The area's title card, e.g. "リトルトーキョー · Little Tokyo". */
function titleCard(to) {
  const d = DISTRICTS[to.district];
  const name = d?.name || to.name;
  const main = d?.signLang ? `${name[d.signLang]} · ${name.en}` : name[target()];
  const sub = loc(name);
  const card = $("area-title");
  card.replaceChildren(el("div", "at-main", main));
  if (!main.includes(sub)) card.append(el("div", "at-sub", sub));
  card.classList.remove("hidden", "show");
  void card.offsetWidth;
  card.classList.add("show");
  clearTimeout(titleCard.timer);
  titleCard.timer = setTimeout(() => card.classList.add("hidden"), 3600);
}

// The train: tunnel lights streaking past the windows, straps swaying.
let anim = null;
function startTrain() {
  const c = $("ride-canvas");
  const g = c.getContext("2d");
  const t0 = performance.now();
  const frame = () => {
    const W = c.width = c.clientWidth, H = c.height = c.clientHeight;
    const t = (performance.now() - t0) / 1000;
    const slow = Math.min(1, t / 1.5) * Math.min(1, Math.max(0.15, (RIDE_MS / 1000 - t) / 2)); // speed up, slow down
    g.fillStyle = "#cfd6df"; g.fillRect(0, 0, W, H);                     // the carriage wall
    const wy = H * 0.18, wh = H * 0.34;
    for (let i = 0; i < 3; i++) {                                        // windows: the dark tunnel
      const wx = W * (0.08 + i * 0.31), ww = W * 0.24;
      g.fillStyle = "#1d2030"; g.fillRect(wx, wy, ww, wh);
      g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip();
      for (let k = 0; k < 6; k++) {                                      // lights rushing past
        const x = wx + ww - ((t * 900 * slow + k * 160 + i * 70) % (ww + 200));
        g.fillStyle = "rgba(255, 224, 150, 0.85)"; g.fillRect(x, wy + wh * 0.3, 90 * slow + 6, 4);
      }
      g.restore();
      g.strokeStyle = "#8d99ae"; g.lineWidth = 6; g.strokeRect(wx, wy, ww, wh);
    }
    g.fillStyle = "#7b8aa6"; g.fillRect(0, H * 0.62, W, H * 0.12);       // the seats
    g.fillStyle = "#5b6a86"; g.fillRect(0, H * 0.74, W, H * 0.04);
    g.fillStyle = "#b8bec8"; g.fillRect(0, H * 0.78, W, H * 0.22);       // the floor
    g.strokeStyle = "#9aa3b1"; g.lineWidth = 4; g.beginPath(); g.moveTo(0, H * 0.08); g.lineTo(W, H * 0.08); g.stroke(); // the rail
    for (let i = 0; i < 9; i++) {                                        // straps
      const x = W * (0.06 + i * 0.11), sway = Math.sin(t * 2.2 + i) * 6 * slow;
      g.strokeStyle = "#e8edf3"; g.lineWidth = 3; g.beginPath(); g.moveTo(x, H * 0.08); g.lineTo(x + sway, H * 0.15); g.stroke();
      g.strokeStyle = "#f2b84b"; g.lineWidth = 4; g.beginPath(); g.arc(x + sway, H * 0.165, 9, 0, Math.PI * 2); g.stroke();
    }
    anim = requestAnimationFrame(frame);
  };
  anim = requestAnimationFrame(frame);
}
function stopTrain() { cancelAnimationFrame(anim); anim = null; }

export const isRiding = () => riding;
