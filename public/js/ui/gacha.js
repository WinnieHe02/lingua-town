// Kumomaru Hobby's gacha machines (ガチャガチャ) and the Ichiban Kuji board, in the browser
// (shared/gacha.js, server/gacha.js). Press E by the machines on the street in front of the store: pick a machine, see the odds
// of every item, put in 100-yen coins, turn the handle, a capsule drops, open it: the toy goes into your
// 🗂️ collection (tradable with 譲/求). The board tab shows what's left in the shared kuji box, the odds
// and your draws today. In-game coins only; 10 pulls and 10 kuji draws a day.
import { request } from "../net.js";
import { loc } from "../i18n.js";
import { showToast, renderState } from "./hud.js";
import { isTouch } from "../touch.js";
import { wordify } from "./words.js";
import { playSfx } from "../audio.js";
import { showTip } from "./cultureTip.js";
import { goodCanvas, revealGood } from "./goods.js";
import { MACHINES, machineById, nearGacha, YEN100 } from "/shared/gacha.js";
import { KUJI_TIERS, goodById, goodLabel } from "/shared/anime.js";
import { setKujiBoard } from "../kujiState.js";

const $ = id => document.getElementById(id);
const n = (en, zh, ja, ko, es) => ({ en, zh, ja, ko, es });
// interface text, in your own language
const T = {
  prompt: n("🎰 Gacha machines & kuji board", "🎰 扭蛋机和一番赏", "🎰 ガチャガチャと一番くじ", "🎰 가챠와 이치방쿠지", "🎰 Gachas y tablero del kuji"),
  title: n("🎰 Gacha & Ichiban Kuji", "🎰 扭蛋和一番赏", "🎰 ガチャと一番くじ", "🎰 가챠와 이치방쿠지", "🎰 Gacha e Ichiban Kuji"),
  tabMachines: n("Gacha machines", "扭蛋机", "ガチャガチャ", "가챠 기계", "Máquinas"),
  tabKuji: n("Ichiban Kuji board", "一番赏奖品板", "一番くじの賞", "이치방쿠지 판", "Tablero del kuji"),
  rules: n("In-game coins only, never real money · Odds shown for every item · Max {g} pulls and {k} kuji draws a day", "只用游戏金币，绝不用真钱 · 每件奖品都标明概率 · 每天最多扭{g}次、抽一番赏{k}次", "ゲーム内コインのみ（本物のお金は使いません）・全アイテムの確率を表示・1日 ガチャ{g}回、くじ{k}回まで", "게임 코인만 사용 (진짜 돈은 절대 안 써요) · 모든 아이템 확률 표시 · 하루 가챠 {g}회, 쿠지 {k}회까지", "Solo monedas del juego, nunca dinero real · Probabilidades de cada objeto a la vista · Máx. {g} tiradas y {k} boletos al día"),
  wallet: n("{coin} × {n} · today {used}/{max} pulls", "{coin} × {n} · 今天已扭 {used}/{max} 次", "{coin} × {n} ・ 今日 {used}/{max} 回", "{coin} × {n} · 오늘 {used}/{max}회", "{coin} × {n} · hoy {used}/{max} tiradas"),
  noYen: n("These machines only take 100-yen coins: go into the shop and ask the clerk at the counter to change some coins (両替できますか？).", "这些机器只收100日元硬币：进店请柜台的店员换一些（両替できますか？）。", "このガチャは100円玉専用。お店に入って、カウンターの店員さんに両替してもらおう（両替できますか？）。", "이 기계는 100엔 동전만 받아요. 가게에 들어가 카운터 점원에게 바꿔 달라고 하세요 (両替できますか？).", "Estas máquinas solo aceptan monedas de 100 yenes: entra en la tienda y pide a la dependienta del mostrador que te cambie (両替できますか？)."),
  price: n("{n} × 100-yen coins a turn", "每次 {n} 个100日元硬币", "1回 100円玉{n}枚", "1회 100엔 동전 {n}개", "{n} monedas de 100 por tirada"),
  odds: n("What's inside and the odds", "内容和概率", "中身と確率", "내용물과 확률", "Contenido y probabilidades"),
  turn: n("Turn the handle", "转动把手", "ハンドルを回す", "손잡이 돌리기", "Girar la palanca"),
  open: n("Tap the capsule to open it", "点一下扭蛋打开", "カプセルをタップして開けよう", "캡슐을 눌러 열어 보세요", "Toca la cápsula para abrirla"),
  back: n("← All machines", "← 所有扭蛋机", "← ガチャ一覧", "← 전체 기계", "← Todas las máquinas"),
  got: n("You got: {item}", "你扭到了：{item}", "ゲット：{item}", "획득: {item}", "Te ha tocado: {item}"),
  rare: n("✨ The rare one!", "✨ 稀有款！", "✨ レア！", "✨ 레어!", "✨ ¡El raro!"),
  dup: n("A double: trade it with another player (🎐 譲/求 on their player card).", "重复了：可以和其他玩家交换（点对方名牌上的🎐 譲/求）。", "ダブった！ほかのプレイヤーと交換しよう（相手の名札の🎐 譲/求）。", "중복이에요: 다른 플레이어와 교환해 보세요 (상대 이름표의 🎐 譲/求).", "Repetido: cámbialo con otro jugador (🎐 譲/求 en su tarjeta)."),
  limit: n("That's today's 10 pulls: the machines will be here tomorrow.", "今天的10次已经用完了：明天再来吧。", "今日の10回はおしまい。また明日！", "오늘 10회를 다 썼어요. 내일 또 와요!", "Ya has hecho las 10 tiradas de hoy: vuelve mañana."),
  far: n("Go a little closer to the machines.", "再走近扭蛋机一点。", "ガチャにもう少し近づこう。", "기계에 조금 더 가까이 가세요.", "Acércate un poco más a las máquinas."),
  kujiHow: n("Every ticket wins. Draw at the counter: ask the clerk (4 coins a draw). Whoever takes the last ticket also wins the Last One prize.", "每张都中奖。在柜台请店员帮你抽（每次4个金币）。抽到最后一张的人还能得最终赏。", "ハズレなし。カウンターで店員さんに頼もう（1回4コイン）。最後の1枚を引いた人はラストワン賞も！", "꽝이 없어요. 카운터에서 점원에게 부탁하세요 (1회 4코인). 마지막 한 장을 뽑은 사람은 라스트원상도 받아요.", "Todo boleto gana. Se juega en el mostrador: pídeselo a la dependienta (4 monedas). Quien saque el último boleto gana también el premio Último."),
  left: n("{left} of {of} left · {odds}%", "剩 {left}/{of} · {odds}%", "残り {left}/{of} ・ {odds}%", "남은 수 {left}/{of} · {odds}%", "quedan {left} de {of} · {odds}%"),
  lastOne: n("for the last ticket", "给抽到最后一张的人", "最後の1枚を引いた人に", "마지막 한 장을 뽑은 사람에게", "para el último boleto"),
  kujiToday: n("Your draws today: {used}/{max} · {total} tickets left in this box", "你今天已抽：{used}/{max} · 这一箱还剩 {total} 张", "今日のくじ：{used}/{max}回 ・ この箱の残り {total}枚", "오늘 뽑은 횟수: {used}/{max} · 이 상자에 남은 티켓 {total}장", "Tus boletos hoy: {used}/{max} · quedan {total} en esta caja"),
};
const say = (obj, vars = {}) => Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), loc(obj));
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

let profile = null;
let getScene = () => null;
let open = false;
let tab = "machines";
let machine = null;  // the machine you picked
let info = null;     // the server's view: yen100, pulls, limits, kuji
let busy = false;

export function initGacha(p, sceneGetter) {
  profile = p;
  getScene = sceneGetter;
  $("gacha-close").onclick = hide;
  setInterval(() => { const s = getScene(); if (open && s?.player && !nearGacha(s.player.x, s.player.y)) hide(); }, 700);
}

const keyHint = () => (isTouch() ? "" : " (E)");
export function gachaPrompt(s) {
  if (s.talkingTo || !s.player || open || s.riding) return null;
  return nearGacha(s.player.x, s.player.y) ? say(T.prompt) + keyHint() : null;
}
export function gachaInteract(s) {
  if (s.talkingTo || !s.player || !nearGacha(s.player.x, s.player.y)) return false;
  openPanel();
  return true;
}

/** Fetch the machines' state (also used by the store's conversation backdrop for the kuji board). */
export async function refreshKuji() {
  const res = await request("gacha:view", {}).catch(() => null);
  if (res?.ok) { info = res; setKujiBoard(res.kuji); }
  return res;
}

async function openPanel(which = "machines") {
  const res = await refreshKuji();
  if (!res?.ok) { showToast(say(T.far)); return; }
  open = true; tab = which; machine = null;
  render();
  $("gacha").classList.remove("hidden");
  showTip("animestore", "lt-ryougae", { once: true }); // 100-yen coins and 両替 (once)
}
function hide() { open = false; $("gacha").classList.add("hidden"); }

// target-language text, tappable (Japanese for learners of Japanese)
const words = text => wordify(text, { lang: profile.target, place: "animestore" });

function render() {
  $("gacha-title").textContent = say(T.title);
  $("gacha-tabs").replaceChildren(...[["machines", T.tabMachines], ["kuji", T.tabKuji]].map(([id, label]) => {
    const b = el("button", `nb-tab${tab === id ? " active" : ""}`, say(label));
    b.type = "button";
    b.onclick = () => { tab = id; machine = null; render(); };
    return b;
  }));
  $("gacha-rules").textContent = say(T.rules, { g: info.limits.gacha, k: info.limits.kuji });
  const body = $("gacha-body");
  body.replaceChildren();
  if (tab === "kuji") return renderKuji(body);
  body.append(el("div", "gc-wallet", say(T.wallet, { coin: loc(YEN100), n: info.yen100, used: info.pulls.gacha, max: info.limits.gacha })));
  if (!info.yen100) body.append(el("div", "gc-hint", say(T.noYen)));
  if (!machine) {
    const grid = el("div", "gc-grid");
    for (const m of MACHINES) {
      const card = el("button", "gc-card");
      card.type = "button";
      card.style.setProperty("--c", m.color);
      card.append(el("div", "gc-card-icon", m.icon), el("b", "", m.name[profile.target]), el("small", "", say(T.price, { n: m.price })));
      card.onclick = () => { machine = m; render(); };
      grid.append(card);
    }
    return body.append(grid);
  }
  renderMachine(body, machine);
}

/** One machine: the machine itself (dome, handle, chute), the odds of every item, and the handle. */
function renderMachine(body, m) {
  const back = el("button", "btn-small gc-back", say(T.back));
  back.type = "button";
  back.onclick = () => { machine = null; render(); };
  const title = el("div", "gc-title");
  title.append(words(m.name[profile.target]), el("small", "", ` · ${say(T.price, { n: m.price })}`));
  const art = el("div", "gc-machine");
  art.style.setProperty("--c", m.color);
  const dome = el("div", "gc-dome");
  for (let i = 0; i < 9; i++) { const cap = el("span", "gc-ball"); cap.style.setProperty("--b", m.items[i % m.items.length].color); dome.append(cap); }
  const handle = el("button", "gc-handle", "⟳");
  handle.type = "button";
  handle.title = say(T.turn);
  handle.onclick = () => turn(m, art);
  art.append(dome, el("div", "gc-body", m.icon), handle, el("div", "gc-chute"));
  const odds = el("div", "gc-odds");
  odds.append(el("b", "", say(T.odds)));
  for (const it of m.items) {
    const row = el("div", `gc-odd${it.rare ? " rare" : ""}`);
    row.append(goodCanvas(it.id, 30));
    const name = el("span", "gc-odd-name"); name.append(words(it.name[profile.target]));
    row.append(name, el("span", "gc-odd-pct", `${it.odds}%`));
    odds.append(row);
  }
  const go = el("button", "btn-primary gc-go", `${say(T.turn)} · ${m.price} × ${loc(YEN100)}`);
  go.type = "button";
  go.disabled = info.yen100 < m.price || info.pulls.gacha >= info.limits.gacha;
  go.onclick = () => turn(m, art);
  body.append(back, title, art, go, odds);
}

/** Turn the handle: the server draws (by the odds), then the handle turns, a capsule drops, you open it. */
async function turn(m, art) {
  if (busy) return;
  if (info.pulls.gacha >= info.limits.gacha) { showToast(say(T.limit), 5000); return; }
  if (info.yen100 < m.price) { showToast(say(T.noYen), 6000); return; }
  busy = true;
  const res = await request("gacha:pull", { machine: m.id }).catch(() => null);
  if (!res?.ok) {
    busy = false;
    showToast(say(res?.error === "limit" ? T.limit : res?.error === "yen100" ? T.noYen : T.far), 6000);
    return;
  }
  info.yen100 = res.yen100; info.pulls = res.pulls;
  playSfx("ticket");
  art.classList.add("turning");
  await new Promise(r => setTimeout(r, 900));
  art.classList.remove("turning");
  const item = goodById(res.item.id);
  const cap = el("button", "gc-capsule");
  cap.type = "button";
  cap.style.setProperty("--b", item.color);
  cap.title = say(T.open);
  art.append(cap);
  const hint = el("div", "gc-hint", say(T.open));
  art.after(hint);
  cap.onclick = () => {
    cap.classList.add("opening");
    playSfx("chime");
    setTimeout(() => {
      cap.remove(); hint.remove();
      revealGood(res.item.id, `${say(T.got, { item: goodLabel(item, profile.native) })}${res.rare ? ` ${say(T.rare)}` : ""}`);
      if (res.duplicate) setTimeout(() => showToast(say(T.dup), 6000), 1200);
      busy = false;
      render();
      request("tasks:get", {}).then(s => s?.state && renderState(s.state)).catch(() => {});
    }, 450);
  };
}

/** The Ichiban Kuji board: every prize with its picture, name, how many are left and the odds right now. */
function renderKuji(body) {
  const k = info.kuji;
  body.append(el("div", "gc-hint", say(T.kujiHow)));
  const board = el("div", "kuji-board");
  for (const tier of ["a", "b", "c", "d", "last"]) {
    const row = el("div", `kuji-row tier-${tier}`);
    row.append(el("span", "kuji-tier", tier === "last" ? "LAST" : `${tier.toUpperCase()}賞`), goodCanvas(`kuji-${tier}`, 34));
    const name = el("span", "kuji-name"); name.append(words(KUJI_TIERS[tier].name[profile.target]));
    const left = tier === "last" ? say(T.lastOne)
      : say(T.left, { left: k.left[tier], of: k.box[tier], odds: k.total ? Math.round((k.left[tier] / k.total) * 1000) / 10 : 0 });
    row.append(name, el("span", "kuji-left", left));
    board.append(row);
  }
  body.append(board, el("div", "gc-wallet", say(T.kujiToday, { used: info.pulls.kuji, max: info.limits.kuji, total: k.total })));
}

export { openPanel as openGacha };
