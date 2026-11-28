// Notice-board missions in the browser: the posters (tap a flyer on the board in Town Square),
// the mission card in the task list, Mango the lost cat in town (and following you home), and
// picking her up — together with another helper, or alone by sitting still beside her.
// The server (server/missions.js) decides everything; this only shows it.
import { request, socket } from "../net.js";
import { loc } from "../i18n.js";
import { showToast } from "./hud.js";
import { isTouch } from "../touch.js";
import { iso, isoDepth } from "../isoKit.js";
import { wordify } from "./words.js";
import { catCanvas, drawCat } from "./catArt.js";
import { MISSIONS, CAT_NAME, CAT_SEE, CAT_REACH, SOLO_WAIT_S } from "/shared/missions.js";
import { linkify } from "./names.js";

const $ = id => document.getElementById(id);
const n = (en, zh, ja, ko, es) => ({ en, zh, ja, ko, es });
const MT = {
  accept: { lostcat: n("🐾 Help find Mango", "🐾 帮忙找芒果", "🐾 マンゴーを探す", "🐾 망고 찾기 돕기", "🐾 Ayudar a buscar a Mango"),
    exchange: n("🗣️ I'll join!", "🗣️ 我要参加！", "🗣️ 参加する！", "🗣️ 참여할래요!", "🗣️ ¡Me apunto!"),
    room: n("📞 Ask about it", "📞 去问问", "📞 問い合わせる", "📞 문의하기", "📞 Preguntar") },
  notNow: n("Not now", "下次吧", "また今度", "다음에", "Ahora no"),
  how: n("How it works", "怎么玩", "あそびかた", "방법", "Cómo funciona"),
  active: n("You're on it! It's at the top of your task list.", "你已经接下这个任务了！它在任务列表最上面。", "受付済み！タスク一覧の一番上にあるよ。", "이미 하고 있어요! 할 일 목록 맨 위에 있어요.", "¡Ya estás en ello! Está arriba en tu lista de tareas."),
  doneToday: { lostcat: n("Mango is safe at home today 🐱 Come back tomorrow!", "芒果今天已经平安到家啦 🐱 明天再来看看吧！", "マンゴーは今日はもうお家にいるよ 🐱 また明日！", "망고는 오늘 집에 무사히 있어요 🐱 내일 또 와요!", "Mango está hoy a salvo en casa 🐱 ¡Vuelve mañana!"),
    exchange: n("You did today's language exchange! Come back tomorrow.", "你今天已经参加过语言交换啦！明天再来吧。", "今日の言語交換はもう済んだよ！また明日。", "오늘 언어 교환은 이미 했어요! 내일 또 와요.", "¡Ya hiciste el intercambio de hoy! Vuelve mañana."),
    room: n("You've already asked about this room.", "你已经问过这个房间了。", "この部屋はもう問い合わせ済みです。", "이 방은 이미 문의했어요.", "Ya preguntaste por esta habitación.") },
  giveUp: n("Give up", "放弃", "やめる", "그만두기", "Abandonar"),
  card: {
    lostcat: n("Ask people in town if they've seen an orange cat", "问问镇上的人有没有见过一只橘猫", "町の人にオレンジ色のネコを見なかったか聞いてみよう", "마을 사람들에게 주황색 고양이를 봤는지 물어보세요", "Pregunta en el pueblo si han visto una gata naranja"),
    carry: n("Bring Mango home: talk to Mrs. Park at Maple Apartments 🏠", "把芒果送回家：去枫叶公寓和朴阿姨说说话 🏠", "マンゴーをお家へ：メープル荘のパクさんに話しかけよう 🏠", "망고를 집에 데려다 주세요: 메이플 아파트의 박 관리인님과 이야기하세요 🏠", "Lleva a Mango a casa: habla con la Sra. Park en los Apartamentos Arce 🏠"),
    exchange: n("Do a 🤝 co-op task with another player", "和另一位玩家完成一个🤝合作任务", "ほかのプレイヤーと🤝協力タスクを1つクリア", "다른 플레이어와 🤝 협동 과제 하나 끝내기", "Haz una 🤝 tarea en equipo con otro jugador"),
  },
  prompt: n("🐱 E: pick up Mango", "🐱 按 E 抱起芒果", "🐱 E：マンゴーを抱っこ", "🐱 E: 망고 안기", "🐱 E: coger a Mango"),
  promptTouch: n("🐱 Tap: pick up Mango", "🐱 点这里抱起芒果", "🐱 タップでマンゴーを抱っこ", "🐱 탭해서 망고 안기", "🐱 Toca para coger a Mango"),
  shy: n("Mango is shy… Sit still next to her for a moment. Or get a friend who's also looking for her to stand beside her: together you can pick her up at once!",
    "芒果有点害羞……在她旁边安静待一会儿别动。或者叫上也在找她的朋友站到她旁边，两个人一起就能马上抱起她！",
    "マンゴーは人見知り…少しの間、そばでじっとしていてね。一緒に探している友だちが隣に来れば、2人ですぐ抱っこできるよ！",
    "망고가 수줍어해요… 잠시 옆에서 가만히 있어 주세요. 같이 찾는 친구가 옆에 오면 둘이서 바로 안을 수 있어요!",
    "Mango es tímida… Quédate quieto a su lado un momento. O trae a un amigo que también la busque: ¡juntos podéis cogerla enseguida!"),
  waiting: n("🐱 Sitting quietly with Mango… {n}", "🐱 安静地陪着芒果……{n}", "🐱 マンゴーのそばで静かに…{n}", "🐱 망고 옆에서 조용히… {n}", "🐱 Tranquilo junto a Mango… {n}"),
  startled: n("Mango got startled. Stay still next to her!", "芒果被吓到了，在她旁边别动哦！", "マンゴーがびっくりしちゃった。そばでじっとしていてね！", "망고가 놀랐어요. 옆에서 가만히 있어요!", "Mango se ha asustado. ¡Quédate quieto a su lado!"),
  caughtSolo: n("You picked up Mango! 🐱 Now bring her home to Mrs. Park.", "你抱起了芒果！🐱 现在把她送回朴阿姨那里吧。", "マンゴーを抱っこできた！🐱 パクさんのところへ連れて帰ろう。", "망고를 안았어요! 🐱 이제 박 관리인님께 데려다 주세요.", "¡Has cogido a Mango! 🐱 Ahora llévala con la Sra. Park."),
  caughtTeam: n("You and {names} picked up Mango together! 🐱 Now bring her home to Mrs. Park.", "你和{names}一起抱起了芒果！🐱 现在把她送回朴阿姨那里吧。", "{names}と一緒にマンゴーを抱っこできた！🐱 パクさんのところへ連れて帰ろう。", "{names}님과 함께 망고를 안았어요! 🐱 이제 박 관리인님께 데려다 주세요.", "¡Tú y {names} habéis cogido a Mango juntos! 🐱 Ahora llevadla con la Sra. Park."),
  moved: n("Someone else found Mango… but she slipped out again! People may have seen her somewhere new.", "别人找到了芒果……可她又溜出去了！大家可能在别的地方见过她。", "誰かがマンゴーを見つけたけど…また逃げちゃった！別の場所で見かけた人がいるかも。", "다른 사람이 망고를 찾았는데… 또 빠져나갔어요! 다른 곳에서 본 사람이 있을지도 몰라요.", "Alguien encontró a Mango… ¡pero se ha vuelto a escapar! Quizá la han visto en otro sitio."),
  done: { lostcat: n("🎉 Mango is home! +{coins} 🪙", "🎉 芒果回家啦！+{coins} 🪙", "🎉 マンゴーがお家に帰れた！+{coins} 🪙", "🎉 망고가 집에 왔어요! +{coins} 🪙", "🎉 ¡Mango está en casa! +{coins} 🪙"),
    exchange: n("🌏 Language exchange done! +{coins} 🪙", "🌏 语言交换完成！+{coins} 🪙", "🌏 言語交換クリア！+{coins} 🪙", "🌏 언어 교환 완료! +{coins} 🪙", "🌏 ¡Intercambio completado! +{coins} 🪙") },
  badge: n("New badge: {badge}", "获得新徽章：{badge}", "新しいバッジ：{badge}", "새 배지: {badge}", "Nueva insignia: {badge}"),
  roomAdded: n("Added to your tasks: ask Mrs. Park about the room 🏠", "已加到任务里：去问朴阿姨那个房间 🏠", "タスクに追加：パクさんに部屋のことを聞こう 🏠", "할 일에 추가: 박 관리인님께 방에 대해 물어보기 🏠", "Añadido a tus tareas: pregunta a la Sra. Park por la habitación 🏠"),
  roomQuest: n("Added to your tasks. You'll see it once First Week is paused or finished.", "已加到任务里。暂停或完成“第一周”之后就能看到。", "タスクに追加しました。「最初の1週間」を一時停止するか終えると表示されます。", "할 일에 추가했어요. '첫 주'를 멈추거나 끝내면 보여요.", "Añadido a tus tareas. Lo verás cuando pauses o termines la Primera semana."),
  tapTab: n("Tear off a tab to take the mission", "撕下一张小纸条就能接任务", "切り取り線の紙をちぎると受付", "아래 쪽지를 떼면 미션 시작", "Arranca una tira para aceptar la misión"),
};
const say = (obj, vars = {}) => Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), loc(obj));

let profile = null;
let getScene = () => null;
let view = null; // { missions: { id: { status } }, cat: { x, y } | null }
let waiting = null; // { until, from: {x, y} } while sitting with Mango alone

const statusOf = id => view?.missions?.[id]?.status || "new";
/** A mission's status ("new", "active", "caught", "done"), for the town map. */
export const missionStatus = statusOf;

async function refresh() {
  const res = await request("mission:get", {}).catch(() => null);
  if (res?.ok) { view = res.view; renderCard(); }
}

export function initMissions(p, sceneGetter) {
  profile = p;
  if (sceneGetter) getScene = sceneGetter;
  refresh();
}

// ---------------------------------------------------------------- posters
const PAPER = { lostcat: "#fffdf4", exchange: "#f2f7ff", room: "#f6fff1" };
const HEAD_COLOR = { lostcat: "#d1495b", exchange: "#3d6bb3", room: "#3f8f5a" };

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

/** A little picture for each poster. */
function posterArt(id) {
  const c = el("canvas", "poster-art");
  c.width = 220; c.height = 150;
  const ctx = c.getContext("2d");
  if (id === "lostcat") {
    ctx.fillStyle = "#fff2d6"; ctx.fillRect(0, 0, 220, 150);
    ctx.strokeStyle = "#e7c98f"; ctx.lineWidth = 2; ctx.strokeRect(6, 6, 208, 138);
    drawCat(ctx, 110, 72, 1.25);
    ctx.font = "18px sans-serif"; ctx.fillText("❓", 168, 34); ctx.fillText("💛", 30, 130);
  } else if (id === "exchange") {
    const bubble = (x, y, w, h, color, text) => {
      ctx.fillStyle = color; ctx.strokeStyle = "#3b2c26"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#3b2c26"; ctx.font = "bold 18px sans-serif"; ctx.textAlign = "center"; ctx.fillText(text, x + w / 2, y + h / 2 + 6);
    };
    bubble(18, 18, 110, 50, "#ffe08a", "Hi! 你好!");
    bubble(92, 80, 110, 50, "#a8d8ff", "¡Hola! 안녕!");
    ctx.font = "26px sans-serif"; ctx.textAlign = "left"; ctx.fillText("☕", 22, 120); ctx.fillText("🌏", 168, 50);
  } else {
    ctx.fillStyle = "#e9f7e2"; ctx.fillRect(0, 0, 220, 150);
    ctx.fillStyle = "#f4d3a1"; ctx.strokeStyle = "#5a4636"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.rect(60, 62, 100, 70); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#d1495b"; ctx.beginPath(); ctx.moveTo(48, 66); ctx.lineTo(110, 18); ctx.lineTo(172, 66); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#a8d8ff"; ctx.beginPath(); ctx.rect(76, 78, 28, 24); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#8a5a3c"; ctx.beginPath(); ctx.rect(120, 92, 24, 40); ctx.fill(); ctx.stroke();
    ctx.font = "22px sans-serif"; ctx.fillText("☀️", 178, 34); ctx.fillText("🌷", 30, 134); ctx.fillText("🔑", 170, 134);
  }
  return c;
}

const overlay = el("div", "poster-overlay hidden");
overlay.addEventListener("click", e => { if (e.target === overlay) closePoster(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closePoster(); });
function closePoster() { overlay.classList.add("hidden"); }

/** Open a flyer's poster (from the notice board). */
export function openPoster(id) {
  const mission = MISSIONS[id];
  if (!mission || !profile) return;
  if (!overlay.isConnected) document.body.appendChild(overlay);
  const lang = profile.target;
  const ctx = { source: "sign", place: "plaza", lang };
  overlay.innerHTML = "";
  const paper = el("div", `poster poster-${id}`);
  paper.style.background = PAPER[id];
  const close = el("button", "wc-close", "✕");
  close.type = "button";
  close.onclick = closePoster;
  const head = el("div", "poster-head");
  head.style.color = HEAD_COLOR[id];
  head.appendChild(wordify(mission.poster.head[lang], ctx));
  paper.append(el("i", "tape left"), el("i", "tape right"), close, head, posterArt(id));
  const lines = el("div", "poster-lines");
  for (const l of mission.poster.lines) {
    const p = el("p");
    p.appendChild(wordify(l[lang], ctx));
    lines.appendChild(p);
  }
  const sign = el("div", "poster-sign");
  sign.appendChild(wordify(mission.poster.sign[lang], ctx));
  paper.append(lines, sign);

  // the tear-off tabs at the bottom: tearing one off takes the mission
  const status = statusOf(id);
  const tabs = el("div", "poster-tabs");
  for (let i = 0; i < 6; i++) {
    const tab = el("button", "poster-tab", mission.poster.tab[lang]);
    tab.type = "button";
    if (status === "new") tab.onclick = () => { tab.classList.add("torn"); setTimeout(() => takeMission(id), 350); };
    else tab.disabled = true;
    tabs.appendChild(tab);
  }
  paper.appendChild(tabs);

  const below = el("div", "poster-below");
  const how = el("details", "poster-how");
  how.open = status === "new";
  how.append(el("summary", "", say(MT.how)), el("div", "", loc(mission.how)));
  below.appendChild(how);
  const row = el("div", "fw-actions");
  if (status === "new") {
    const go = el("button", "btn-primary", say(MT.accept[id]));
    go.onclick = () => takeMission(id);
    const later = el("button", "btn-small", say(MT.notNow));
    later.onclick = closePoster;
    row.append(go, later);
    below.appendChild(el("div", "poster-tip", say(MT.tapTab)));
  } else {
    below.appendChild(el("div", "poster-status", status === "done" ? say(MT.doneToday[id]) : say(MT.active)));
    const ok = el("button", "btn-small", "OK");
    ok.onclick = closePoster;
    row.appendChild(ok);
  }
  below.appendChild(row);
  overlay.append(paper, below);
  overlay.classList.remove("hidden");
  request("mission:seen", { id }).catch(() => {});
}

async function takeMission(id) {
  const res = await request("mission:accept", { id }).catch(() => null);
  closePoster();
  if (!res?.ok) return;
  view = res.view;
  renderCard();
  if (id === "room") showToast(say(res.questActive ? MT.roomQuest : MT.roomAdded), 6000);
  else showToast(`${MISSIONS[id].icon} ${say(MISSIONS[id].title)}`, 4000);
  $("tasks")?.classList.remove("collapsed");
}

// ---------------------------------------------------------------- the mission card (top of the task list)
function renderCard() {
  let box = $("mission-cards");
  if (!box) {
    box = el("div", "mission-cards");
    box.id = "mission-cards";
    $("fw-card").after(box);
  }
  box.innerHTML = "";
  for (const id of ["lostcat", "exchange"]) {
    const s = statusOf(id);
    if (s !== "active" && s !== "caught") continue;
    const card = el("div", `mission-card mission-${id}`);
    const head = el("div", "fw-head");
    head.append(el("b", "", `${MISSIONS[id].icon} ${say(MISSIONS[id].title)}`));
    const quit = el("button", "icon-btn fw-pause", "✕");
    quit.title = say(MT.giveUp);
    quit.onclick = async () => {
      const r = await request("mission:giveup", { id }).catch(() => null);
      if (r?.ok) { view = r.view; renderCard(); }
    };
    head.appendChild(quit);
    const step = el("div", "fw-step");
    step.appendChild(linkify(say(id === "lostcat" && s === "caught" ? MT.card.carry : MT.card[id])));
    card.append(head, step);
    box.appendChild(card);
  }
}

// ---------------------------------------------------------------- Mango in town
let catSprite = null, follower = null, boardMark = null, catFrame = 0;

function ensureTextures(scene) {
  if (scene.textures.exists("mango")) return;
  scene.textures.addCanvas("mango", catCanvas(66, 76, 0.48));
  scene.textures.addCanvas("mango-blink", catCanvas(66, 76, 0.48, { blink: true }));
  scene.textures.addCanvas("mango-small", catCanvas(56, 60, 0.38, { pose: "loaf" }));
}

const distToCat = p => (view?.cat ? Math.hypot(p.x - view.cat.x, p.y - view.cat.y) : Infinity);

/** Called every frame by the town scene. */
export function missionsTick(scene) {
  if (!scene.player || !view) return;
  ensureTextures(scene);
  const p = scene.player;
  // Mango at her hiding spot: you only spot her when you're close and looking for her
  const looking = statusOf("lostcat") === "active" && view.cat;
  const near = looking && distToCat(p) < CAT_SEE;
  if (near && !catSprite) {
    const at = iso(view.cat.x, view.cat.y);
    catSprite = scene.add.image(at.x, at.y, "mango").setOrigin(0.5, 0.92).setDepth(isoDepth(view.cat.x, view.cat.y));
    catSprite.setInteractive({ useHandCursor: true }).on("pointerdown", (_p, _x, _y, ev) => { ev?.stopPropagation?.(); tryCatch(scene); });
  }
  if (catSprite && !near) { catSprite.destroy(); catSprite = null; }
  if (catSprite) {
    catFrame++;
    catSprite.setTexture(catFrame % 200 < 8 ? "mango-blink" : "mango");
    catSprite.y = iso(view.cat.x, view.cat.y).y + (waiting ? 0 : Math.sin(catFrame / 18) * 1.2);
  }
  // after you picked her up, she follows you home
  if (statusOf("lostcat") === "caught") {
    if (!follower) {
      const at = iso(p.x - 20, p.y + 20);
      follower = scene.add.image(at.x, at.y, "mango-small").setOrigin(0.5, 0.85);
      follower.mx = p.x - 20; follower.my = p.y + 20;
    }
    const tx = p.x - 22, ty = p.y + 18;
    const d = Math.hypot(tx - follower.mx, ty - follower.my);
    if (d > 6) { follower.mx += (tx - follower.mx) * 0.08; follower.my += (ty - follower.my) * 0.08; }
    const at = iso(follower.mx, follower.my);
    follower.setPosition(at.x, at.y).setDepth(isoDepth(follower.mx, follower.my));
  } else if (follower) { follower.destroy(); follower = null; }
  // a pin above the notice board while it has a mission you haven't taken
  const fresh = ["lostcat", "exchange", "room"].some(id => statusOf(id) === "new");
  if (fresh && !boardMark) {
    const at = iso(1318, 1092, 112);
    boardMark = scene.add.text(at.x, at.y, "📌", { fontSize: "22px" }).setOrigin(0.5).setDepth(isoDepth(1350, 1130) + 5);
    boardMark.baseY = at.y;
  }
  if (boardMark && !fresh) { boardMark.destroy(); boardMark = null; }
  if (boardMark) boardMark.y = boardMark.baseY + Math.sin(performance.now() / 300) * 4;
  // sitting still with Mango
  if (waiting) {
    const left = Math.ceil((waiting.until - performance.now()) / 1000);
    if (Math.hypot(p.x - waiting.from.x, p.y - waiting.from.y) > 24 || distToCat(p) > CAT_REACH + 10) {
      waiting = null;
      showWaiting(null);
      showToast(say(MT.startled), 3500);
    } else if (left <= 0) {
      waiting = null;
      showWaiting(null);
      tryCatch(scene);
    } else showWaiting(left);
  }
}

const waitBox = el("div", "cat-wait hidden");
function showWaiting(left) {
  if (!waitBox.isConnected) document.body.appendChild(waitBox);
  waitBox.classList.toggle("hidden", left == null);
  if (left != null) waitBox.textContent = say(MT.waiting, { n: left });
}

/** The talk prompt when Mango is within reach (or null). */
export function catPrompt(scene) {
  if (statusOf("lostcat") !== "active" || !scene.player || waiting) return null;
  return distToCat(scene.player) <= CAT_REACH ? say(isTouch() ? MT.promptTouch : MT.prompt) : null;
}

/** E / tap near Mango: try to pick her up. Returns true if that's what E did. */
export function catInteract(scene) {
  if (!catPrompt(scene)) return false;
  tryCatch(scene);
  return true;
}

async function tryCatch(scene) {
  if (statusOf("lostcat") !== "active" || distToCat(scene.player) > CAT_REACH + 10) return;
  const res = await request("mission:catch", {}).catch(() => null);
  if (!res?.ok) return;
  if (res.caught) { caught(res); return; }
  if (res.shy) {
    if (res.wait >= SOLO_WAIT_S - 1) showToast(say(MT.shy), 7000);
    waiting = { until: performance.now() + res.wait * 1000 + 300, from: { x: scene.player.x, y: scene.player.y } };
  }
}

function caught(res) {
  view = res.view;
  renderCard();
  showToast(res.how === "team" ? say(MT.caughtTeam, { names: (res.with || []).join(", ") }) : say(MT.caughtSolo), 6000);
}

socket.on("mission:caught", res => caught(res));
socket.on("mission:cat", ({ spot }) => {
  if (!view || statusOf("lostcat") !== "active") return;
  const moved = view.cat && spot.id !== view.cat.id;
  view.cat = spot;
  catSprite?.destroy(); catSprite = null;
  if (moved) showToast(say(MT.moved), 6000);
});
socket.on("mission:done", res => missionDone(res));
socket.on("connect", () => { if (profile) refresh(); });

/** A mission finished (Mango is home, or the language exchange): celebrate. */
export function missionDone(res) {
  if (!res) return;
  view = res.view || view;
  if (!res.view) refresh(); else renderCard();
  // (a new badge gets its own pop-up: ui/badges.js)
  showToast(say(MT.done[res.mission] || MT.done.lostcat, { coins: res.coins }), 7000);
}

export const catName = () => loc(CAT_NAME);
