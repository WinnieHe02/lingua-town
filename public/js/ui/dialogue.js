// Conversations with the town's characters, as a full-screen scene: the place in the background,
// the character large in the middle (with expressions), their latest line in a speech bubble,
// the goal and the menu on the left, and the chat history + input underneath.
import { request } from "../net.js";
import { t, langName, loc } from "../i18n.js";
import { renderState, showToast, onState } from "./hud.js";
import { itemById } from "/shared/items.js";
import { drawAvatar, drawHairIcon, AV_W, AV_H } from "../avatar.js";
import { npcSpec } from "../npcLooks.js";
import { drawBack, drawFront, npcPlacement, hasCounter, drawEventOverlay } from "../sceneArt.js";
import { currentEvents } from "./events.js";
import { initHandover, playDelivered, playPurchase, playCheckout } from "./handover.js";
import { basketPaid } from "./kmart.js";
import { speak as speakAloud, stopSpeaking, canSpeak } from "../speech.js";
import { setTalkingPlace } from "./sound.js";
import { wordify, translateButton, setWordsProfile, wordsText } from "./words.js";
import { setupVoiceInput, stopVoiceInput, voiceSent } from "./voiceInput.js";
import { missionDone } from "./missions.js";
import { playSfx } from "../audio.js";
import { firstVisitTip, showTip } from "./cultureTip.js";
import { ticketsNote, chefActions, walkToMachine } from "./ramen.js";
import { gotGoods } from "./goods.js";
import { refreshKuji } from "./gacha.js";
import { loc as locText } from "../i18n.js";
import { YEN100 } from "/shared/gacha.js";
import { RAMEN_STAFF, RAMEN_PLACE, menuItem } from "/shared/ramen.js";
import { gotCard, reveal } from "./photocards.js";
import { kt } from "./kpopText.js";
import { memberById } from "/shared/kpop.js";
import { setLinkedText } from "./names.js";

const $ = id => document.getElementById(id);
let current = null; // { npcId, busy }
let currentProfile = null;
const profileNative = () => currentProfile?.native;
// Names of the flats you can rent (shown in your own language in the note).
const HOME_NAMES = {
  studio: { en: "studio", zh: "单间", ja: "ワンルーム", ko: "원룸", es: "el estudio" },
  onebed: { en: "one-bedroom flat", zh: "一室一厅", ja: "1LDK", ko: "투룸", es: "el piso de un dormitorio" },
  balcony: { en: "flat with a balcony", zh: "带阳台的两居室", ja: "ベランダ付きの部屋", ko: "발코니 있는 집", es: "el piso con balcón" },
};
let myLook = null;
onState(s => { myLook = s.look; });

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

// ------------------------------------------------------------------ the stage
const stage = {
  place: "cafe", spec: null, mood: "normal", moodUntil: 0, talkUntil: 0, blinkUntil: 0, nextBlink: 0,
  face: "", timer: null, S: 1, npcLeft: 0, npcTop: 0,
};

function sizeCanvas(c, w, h) {
  const dpr = window.devicePixelRatio || 1;
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  c.style.width = `${w}px`; c.style.height = `${h}px`;
  const ctx = c.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return ctx;
}

function layoutStage() {
  if (!current) return;
  const box = $("scene-stage");
  const w = box.clientWidth, h = box.clientHeight;
  const back = sizeCanvas($("scene-back"), w, h);
  drawBack(back, stage.place, w, h);
  drawEventOverlay(back, stage.place, currentEvents(), w, h); // lanterns, autumn leaves, rain…
  drawFront(sizeCanvas($("scene-front"), w, h), stage.place, w, h);

  const pl = npcPlacement(stage.place);
  const S = pl.unitScale * h;
  Object.assign(stage, { S, npcLeft: (w - AV_W * S) / 2, npcTop: pl.top * h });
  const npc = $("scene-npc");
  npc.style.left = `${stage.npcLeft}px`;
  npc.style.top = `${stage.npcTop}px`;
  stage.face = "";
  drawNpc();

  const plate = $("scene-plate");
  plate.style.top = `${hasCounter(stage.place) ? h * 0.77 + 10 : h * 0.9}px`;
  placeSpeech(w);
}

function placeSpeech(w) {
  const sp = $("npc-speech");
  const left = stage.npcLeft + AV_W * stage.S * 0.94;
  const room = w - left - 16;
  const narrow = room < 200;
  $("scene-stage").classList.toggle("narrow", narrow);
  if (!narrow) {
    sp.classList.remove("above");
    Object.assign(sp.style, { left: `${left}px`, right: "auto", top: `${stage.npcTop + 4 * stage.S}px`, bottom: "auto", maxWidth: `${Math.min(380, room)}px` });
  } else { // phones: along the bottom of the scene, over the counter, so the goal and the face stay visible
    sp.classList.add("above");
    Object.assign(sp.style, { left: "10px", right: "10px", top: "auto", bottom: "10px", maxWidth: "none" });
  }
}

function currentFace(now) {
  if (stage.mood === "happy" && now < stage.moodUntil) return "happy";
  if (now < stage.talkUntil) return Math.floor(now / 150) % 2 ? "talk" : "normal";
  if (now < stage.blinkUntil) return "blink";
  return stage.mood === "puzzled" ? "puzzled" : "normal";
}

function drawNpc() {
  const now = performance.now();
  const face = currentFace(now);
  if (face === stage.face) return;
  stage.face = face;
  const S = stage.S;
  const ctx = sizeCanvas($("scene-npc"), AV_W * S, AV_H * S);
  ctx.scale(S, S);
  if (stage.facingAway) { ctx.translate(AV_W, 0); ctx.scale(-1, 1); } // turned to the machine / kitchen
  drawAvatar(ctx, stage.spec, { face });
}

function tick() {
  const now = performance.now();
  if (now > stage.nextBlink) {
    stage.blinkUntil = now + 140;
    stage.nextBlink = now + 2500 + Math.random() * 2500;
  }
  drawNpc();
}

/** art: the backdrop (defaults to the character's place); hideNpc: nobody to see (the drive-through speaker box). */
function openStage(npc, { art = null, hideNpc = false } = {}) {
  stage.place = art || npc.scene || "cafe";
  $("scene-npc").classList.toggle("hidden", hideNpc);
  stage.spec = npcSpec(npc.id);
  stage.mood = "normal";
  stage.talkUntil = 0;
  stage.nextBlink = performance.now() + 2000;
  $("scene-board").className = `scene-board hidden board-${stage.place}`;
  $("npc-speech").classList.add("hidden");
  $("npc-speech-text").textContent = ""; // never show the last conversation's line
  clearInterval(stage.timer);
  stage.timer = setInterval(tick, 60);
  requestAnimationFrame(layoutStage);
  const me = $("me-portrait").getContext("2d");
  me.clearRect(0, 0, 96, 96);
  if (myLook) drawHairIcon(me, myLook, 96, 8);
}

/** The character says something: speech bubble + a little talking animation. */
function speak(text) {
  $("npc-speech").classList.remove("hidden");
  $("npc-speech-text").replaceChildren(wordify(text, lineCtx())); // every word can be tapped
  $("npc-speech-text").classList.remove("hidden");
  $("npc-speech-typing").classList.add("hidden");
  $("culture-btn").classList.remove("hidden");
  $("npc-speech").scrollTop = 0;
  stage.talkUntil = performance.now() + Math.min(3200, 300 + text.length * 45);
  const npc = $("scene-npc");
  npc.classList.remove("bounce"); void npc.offsetWidth; npc.classList.add("bounce");
}

function setMood(turn, celebrate) {
  if (celebrate || turn.communication_score === 3) {
    stage.mood = "happy"; stage.moodUntil = performance.now() + (celebrate ? 4000 : 2500);
  } else if (turn.understood === false && !turn.fallback) {
    stage.mood = "puzzled";
  } else {
    stage.mood = "normal";
  }
}

window.addEventListener("resize", () => { if (current) layoutStage(); });

initHandover({
  facingAway(away) {
    stage.facingAway = away;
    stage.face = "";
    $("scene-npc").classList.toggle("preparing", away);
    drawNpc();
  },
  isOpen: () => current !== null,
  profile: () => currentProfile,
  addToLog: node => $("chat-log")?.appendChild(node),
  scroll: () => scrollDown(),
});

// ------------------------------------------------------------------ chat log
function scrollDown() {
  const log = $("dialogue-body");
  log.scrollTop = log.scrollHeight;
}

function addBubble(from, text) {
  const b = el("div", `bubble ${from}`, text);
  $("chat-log").appendChild(b);
  scrollDown();
  return b;
}

// ------------------------------------------------------------------ hearing a line (on demand)
const noVoiceNoted = new Set();

/** Where a character's words come from (for word lookups and the vocabulary book). */
const lineCtx = () => ({ source: "npc", npcId: current?.npcId, place: current?.place, who: current?.who, lang: currentProfile?.target, local: current?.local || [] });

/**
 * A character's line: a chat bubble where every word can be tapped, with 🔊 (hear it once),
 * 🐢 (hear it slowly) and 🌐 (the whole line in your language). Nothing plays by itself.
 */
/** Through the drive-through speaker, a crackly line flickers and hisses. */
function crackle(turn) {
  if (!turn?.static) return;
  playSfx("static");
  const sp = $("npc-speech");
  sp.classList.remove("crackle"); void sp.offsetWidth; sp.classList.add("crackle");
}

function npcLine(text) {
  const lang = currentProfile.target, npcId = current.npcId;
  const bubble = el("div", "bubble npc");
  const words = el("span", "npc-words");
  words.appendChild(wordify(text, lineCtx()));
  bubble.appendChild(words);
  const slot = el("div", "line-slot hidden"); // the translation, or "try guessing first?"
  const controls = el("span", "voice-btns");
  if (canSpeak(lang)) {
    const play = (btn, slow) => {
      btn.onclick = async () => {
        controls.classList.add("playing");
        await speakAloud(text, lang, npcId, { slow });
        controls.classList.remove("playing");
      };
    };
    const hear = el("button", "voice-btn", "🔊");
    hear.title = t("vcHear");
    play(hear, false);
    const slow = el("button", "voice-btn", "🐢");
    slow.title = t("vcSlow");
    play(slow, true);
    controls.append(hear, slow);
  } else if (!noVoiceNoted.has(lang) && !localStorage.getItem(`linguaTown.noVoice.${lang}`)) {
    noVoiceNoted.add(lang);
    localStorage.setItem(`linguaTown.noVoice.${lang}`, "1");
    addNote(`🔇 ${t("vcNone", { lang: langName(lang) })}`);
  }
  controls.appendChild(translateButton(text, { source: "npc", npcId }, slot));
  bubble.append(controls, slot);
  $("chat-log").appendChild(bubble);
  scrollDown();
  return bubble;
}

function addNote(text, cls = "") {
  const n = el("div", `chat-note ${cls}`, text);
  $("chat-log").appendChild(n);
  scrollDown();
  return n;
}

// Little feedback chip under the player's message: rewards being understood, not grammar.
// Plus a "say it better" button: feedback on your sentence, only when you ask for it.
function addFeedback(bubble, turn, said) {
  if (turn.fallback || turn.communication_score == null) return;
  let text, cls;
  if (!turn.understood) {
    text = t("fbUnclear"); cls = "unclear";
  } else {
    const stars = "★".repeat(turn.communication_score) + "☆".repeat(3 - turn.communication_score);
    text = `${t(`fbScore${turn.communication_score}`)} ${stars}`; cls = `s${turn.communication_score}`;
  }
  const row = el("div", "fb-row");
  const btn = el("button", "improve-btn", t("improveBtn"));
  btn.type = "button";
  btn.onclick = () => askImprove(said, row, btn);
  row.append(el("div", `feedback ${cls}`, text), btn);
  if (turn.notebook?.isNew) {
    window.dispatchEvent(new CustomEvent("lt:notebook-new"));
    const chip = el("span", "nb-chip", "📒 +1");
    chip.title = t("nbSaved");
    row.appendChild(chip);
  }
  bubble.after(row);
}

function phraseChip(word, meaning) {
  const chip = el("button", "chip");
  chip.type = "button";
  chip.append(el("b", "", word), el("span", "", ` ${meaning}`));
  chip.title = t("insert");
  chip.onclick = () => insertText(word);
  return chip;
}

async function askCulture() {
  if (!current) return;
  const mine = current;
  const btn = $("culture-btn");
  btn.disabled = true;
  let res;
  try { res = await request("npc:culture", { npcId: mine.npcId }, 30000); } catch { res = { ok: false }; }
  btn.disabled = false;
  if (current !== mine) return;
  if (!res.ok) { addNote(res.error === "rate" ? t("errRate") : t("errCulture"), "warn"); return; }
  const card = el("div", "culture-card");
  card.appendChild(el("div", "culture-title", `🌏 ${res.title}`));
  card.appendChild(el("p", "", res.explanation));
  if (res.contrast) { // how this usually goes back home, compared with here
    const box = el("div", "culture-contrast");
    box.append(el("b", "", `🔁 ${t("cultureContrast")}`), el("div", "", res.contrast));
    card.appendChild(box);
  }
  if (res.next) {
    const next = el("p", "culture-next");
    next.append(el("b", "", `👉 ${t("cultureNext")}: `), document.createTextNode(res.next));
    card.appendChild(next);
  }
  if (res.phrases?.length) {
    card.appendChild(el("div", "culture-sub", t("usefulPhrases")));
    const chips = el("div", "hint-chips");
    for (const p of res.phrases) chips.appendChild(phraseChip(p.phrase, p.meaning));
    card.appendChild(chips);
  }
  $("chat-log").appendChild(card);
  scrollDown();
}

async function askImprove(said, row, btn) {
  if (!current) return;
  const mine = current;
  btn.disabled = true;
  let res;
  try { res = await request("npc:improve", { npcId: mine.npcId, text: said }, 30000); } catch { res = { ok: false }; }
  if (current !== mine) return;
  if (!res.ok) { btn.disabled = false; addNote(res.error === "rate" ? t("errRate") : t("errImprove"), "warn"); return; }
  btn.remove();
  const card = el("div", `improve-card ${res.rating}`);
  card.appendChild(el("div", "improve-title", t({ natural: "rateNatural", ok: "rateOk", unclear: "rateUnclear" }[res.rating])));
  if (res.rating !== "natural") {
    const better = el("button", "improve-better", res.better);
    better.type = "button";
    better.title = t("insert");
    better.onclick = () => insertText(res.better, true);
    card.appendChild(better);
  }
  if (res.why) card.appendChild(el("p", "", res.why));
  if (res.alternatives?.length) {
    card.appendChild(el("div", "culture-sub", t("alsoSay")));
    for (const a of res.alternatives) card.appendChild(el("div", "improve-alt", `• ${a}`));
  }
  // Keep the better version in the notebook (already-natural sentences are collected automatically).
  if (res.suggestionId && res.rating !== "natural") {
    const save = el("button", "btn-small nb-save", t("nbSave"));
    save.type = "button";
    save.onclick = async () => {
      save.disabled = true;
      const r = await request("notebook:save", { suggestionId: res.suggestionId }).catch(() => null);
      save.textContent = r?.ok ? t("nbSavedBtn") : t("errImprove");
    };
    card.appendChild(save);
  }
  row.after(card);
}

/** Returns true the moment the goal is reached. */
function setProgress(turn) {
  if (turn.task_progress) $("goal-progress").textContent = turn.task_progress;
  if (turn.task_complete && !$("goal-box").classList.contains("done")) {
    $("goal-box").classList.add("done");
    $("goal-status").textContent = t("goalDone");
    addNote(`🎉 ${t("goalDone")}`, "success");
    return true;
  }
  return false;
}

function setBusy(busy) {
  if (!current) return;
  current.busy = busy;
  $("chat-send").disabled = busy;
  $("chat-hint").disabled = busy;
  $("chat-mic").disabled = busy;
  if (busy) { // the character is "thinking": dots in the speech bubble
    $("npc-speech").classList.remove("hidden");
    $("npc-speech-text").classList.add("hidden");
    $("npc-speech-typing").classList.remove("hidden");
    $("culture-btn").classList.add("hidden");
  } else {
    $("npc-speech-typing").classList.add("hidden");
    $("npc-speech-text").classList.remove("hidden");
  }
}

function renderShell(title, profile) {
  $("scene-plate").textContent = title;
  $("goal-slot").innerHTML = `
    <div id="goal-box" class="goal-box">
      <div class="goal-head"><span>🎯 ${t("goal")}</span><span id="goal-status" class="goal-status"></span></div>
      <div id="goal-text" class="goal-text"></div>
      <div id="goal-progress" class="goal-progress"></div>
    </div>`;
  $("dialogue-body").innerHTML = `<div id="chat-log" class="chat-log"></div>`;
  $("board-list").innerHTML = "";
  $("dialogue-foot").classList.remove("hidden");
  $("chat-input").value = "";
  $("chat-input").placeholder = t("inputPlaceholder", { lang: langName(profile.target) });
  $("chat-send").textContent = t("send");
  $("chat-hint").textContent = `💡 ${t("hint")}`;
  $("culture-btn").textContent = t("cultureBtn");
  $("culture-btn").classList.add("hidden");
}

// ------------------------------------------------------------------ conversation
/** Open the scene and start a conversation with an NPC. */
/** station: at the drive-through, "speaker" / "window" / "foot" (public/js/ui/driveThru.js). */
export async function openDialogue(npc, profile, { npcName, station = null, art = null }) {
  currentProfile = profile;
  setWordsProfile(profile);
  current = { npcId: npc.id, busy: false, place: npc.scene || "street", who: npcName, station };
  const mine = current;
  renderShell(npcName, profile);
  setupVoiceInput(profile, addNote); // 🎤 push-to-talk (or a one-time tip if this browser can't)
  setTalkingPlace(npc.scene || "street"); // you hear the character's place while talking
  $("dialogue").classList.remove("hidden");
  window.dispatchEvent(new CustomEvent("lt:dialogue", { detail: { open: true, npcId: npc.id } }));
  openStage(npc, { art: art || (station === "speaker" ? "drivethru-speaker" : null), hideNpc: station === "speaker" });
  $("dialogue").classList.toggle("at-speaker", station === "speaker");
  setBusy(true);

  let res;
  try {
    res = await request("npc:open", { npcId: npc.id }, 40000);
  } catch {
    res = { ok: false, error: "timeout" };
  }
  if (current !== mine) return; // closed while loading
  setBusy(false);

  if (!res.ok) {
    $("goal-box").classList.add("hidden");
    $("dialogue-foot").classList.add("hidden");
    $("npc-speech").classList.add("hidden");
    addNote(res.error === "rate" ? t("errRate") : res.error === "coop" ? t("coopFinishFirst") : res.error === "queue" ? kt("fsQueue") : t("errNpc"));
    return;
  }
  if (!station) firstVisitTip(npc.scene); // e.g. how ordering at a taco truck works (once)
  if (npc.id === RAMEN_STAFF) { addNote(ticketsNote()); ramenActions(res.greeting?.reply); } // the meal tickets in your hand
  if (npc.scene === "animestore") refreshKuji().then(() => layoutStage()); // the kuji board behind the clerk shows what's left
  if (station === "fansign") addNote(`✍️ ${kt("fsOne")}`);
  if (res.station) window.dispatchEvent(new CustomEvent("lt:station", { detail: { station: res.station, npcId: npc.id } }));

  $("scene-plate").textContent = station === "speaker" ? `🔊 ${res.npcName}` : `${res.npcName} · ${npcName}`;
  current.who = res.npcName;
  if (res.goal) {
    setLinkedText($("goal-text"), res.goal);
    $("goal-status").textContent = "★".repeat(res.taskLevel || 1);
    if (res.repeat) addNote(`🔁 ${t("practice")}`);
  } else {
    $("goal-box").classList.add("free");
    $("goal-text").textContent = t("freeChat");
  }
  if (res.reference?.items?.length) {
    $("scene-board").classList.remove("hidden");
    $("board-title").textContent = `📋 ${res.reference.title}`;
    for (const m of res.reference.items) {
      const li = el("li");
      // the original name (in the place's own language), the reading in your target language under it: both tappable
      const label = el("span", "board-item");
      label.appendChild(wordify(m.label, { source: "menu", place: current.place, lang: m.lang || profile.target }));
      if (m.reading) { const r = el("small", "board-reading"); r.appendChild(wordify(m.reading, { source: "menu", place: current.place, lang: profile.target })); label.append(r); }
      li.append(label, el("span", "price", m.price));
      $("board-list").appendChild(li);
    }
  }
  if (res.offline) addNote(t("offlineNote"), "warn");
  current.local = res.greeting.expressions || [];
  npcLine(res.greeting.reply);
  speak(res.greeting.reply);
  crackle(res.greeting);
  // Subtle signs that the relationship moved forward since last time (in the player's own language).
  for (const note of res.notes || []) addNote(t(`rel_${note}`, { name: res.npcName }), "rel-note");
  if (res.delivered?.length) playDelivered(res.delivered); // e.g. a thank-you gift at the end of their story
  setProgress(res.greeting);
  $("chat-input").focus();
}

async function send() {
  if (!current || current.busy) return;
  const input = $("chat-input");
  const text = input.value.trim();
  if (!text) return;
  input.value = "";
  voiceSent(text); // (research: was it spoken, and edited before sending?)
  const mine = current;
  const bubble = addBubble("player", text);
  window.dispatchEvent(new CustomEvent("lt:said", { detail: { npcId: mine.npcId } }));
  await takeTurn("npc:say", { npcId: mine.npcId, text }, { bubble, said: text });
}

/** One turn with the character: send it, then show everything that came back (shared by typing and actions like handing over meal tickets). */
async function takeTurn(event, payload, { bubble = null, said = "" } = {}) {
  const mine = current;
  setBusy(true);
  let res;
  try {
    res = await request(event, payload, 40000);
  } catch {
    res = { ok: false, error: "timeout" };
  }
  if (current !== mine) return;
  setBusy(false);
  $("chat-input").focus();

  if (!res.ok) {
    addNote(res.error === "busy" ? t("errBusy") : res.error === "rate" ? t("errRate") : t("errNpc"), "warn");
    return;
  }
  if (bubble) addFeedback(bubble, res, said);
  if (mine.npcId === RAMEN_STAFF) ramenActions(res.reply, true); // the hand-over / machine buttons (with fresh tickets), and the first-time arrow
  current.local = res.expressions || [];
  npcLine(res.reply);
  speak(res.reply);
  crackle(res);
  if (res.fallback) addNote(t("fallbackNote"), "warn");
  const justDone = setProgress(res);
  setMood(res, justDone || res.purchase?.ok);
  if (res.purchase) {
    const p = res.purchase;
    if (p.ok) {
      const item = itemById(p.itemId);
      const label = `${loc(item.colors[p.color])} ${loc(item.name)}${p.size ? ` (${p.size})` : ""}`;
      addNote(p.discount ? t("boughtDiscount", { item: label, price: p.price, saved: p.discount }) : t("bought", { item: label, price: p.price }), "reward-note");
      if (!res.reward) renderState(res.state);
      playPurchase(p);
    } else {
      addNote(p.reason === "coins" ? t("saleFailedCoins", { price: p.price }) : p.reason === "owned" ? t("saleFailedOwned") : t("saleFailed"), "warn");
    }
  }
  if (res.rental) {
    const r = res.rental;
    if (r.ok) {
      addNote(t("rented", { home: loc(HOME_NAMES[r.home], profileNative()), unit: r.unit, price: r.price }), "reward-note");
      if (!res.reward) renderState(res.state);
    } else {
      addNote(r.reason === "coins" ? t("rentFailedCoins", { price: r.price }) : r.reason === "same" ? t("rentFailedSame") : t("rentFailed"), "warn");
    }
  }
  if (res.cultureTip) setTimeout(() => showTip(res.cultureTip.place, res.cultureTip.id), 1500); // e.g. answering いらっしゃいませ
  if (res.exchange) { addNote(`🪙 → ${locText(YEN100)} × ${res.exchange.n} (${res.exchange.yen100})`, "reward-note"); if (res.state) renderState(res.state); }
  if (res.delivered?.some(d => d.goods?.tier)) refreshKuji().then(() => layoutStage()); // a kuji ticket was drawn: the board changes
  if (res.delivered?.length) {
    if (!res.reward && res.state) renderState(res.state);
    playDelivered(res.delivered);
    // a bowl of ramen: slurping is fine (once); leaving afterwards: no tipping (once)
    if (res.delivered.some(d => menuItem(d.item?.id)?.bowl)) { current.servedRamen = true; setTimeout(() => showTip(RAMEN_PLACE, "lt-slurp", { once: true }), 3200); }
    // an album: the photocard inside, shown once it's been handed over
    const cards = res.delivered.filter(d => d.photocard);
    cards.forEach((d, i) => setTimeout(() => gotCard(d.photocard.id), 2600 + i * 4800));
    // Lantern Fox Patrol goods: a blind box's badge, the artbook's store bonus, an Ichiban Kuji prize
    res.delivered.filter(d => d.goods).forEach((d, i) => setTimeout(() => gotGoods(d.goods), 2600 + i * 4800));
  }
  if (res.kmart) { // the convenience store's till: what you bought, the bag, the receipt
    if (!res.reward && res.state) renderState(res.state);
    if (!res.kmart.fixed) basketPaid();
    playCheckout(res.kmart);
  }
  if (res.fanSign) { // the fan-sign: one sentence, then the line moves on
    const name = loc(memberById(res.fanSign.member)?.name);
    if (res.state) renderState(res.state);
    if (res.fanSign.card) setTimeout(() => reveal(res.fanSign.card.id, kt("signed", { name })), 1800);
    else addNote(kt("notPolite", { name }), "warn");
    $("dialogue-foot").classList.add("hidden");
    setTimeout(() => { if (current === mine) $("dialogue-close").click(); }, 7000);
  }
  if (res.mission) { // a notice-board mission finished here (Mango is home!)
    addNote(`🎉 ${res.mission.mission === "lostcat" ? "🐱" : ""} +${res.mission.coins} 🪙`, "reward-note");
    missionDone(res.mission);
    setMood({}, true);
  }
  if (res.reward) {
    addNote(`🪙 ${t("reward", { n: res.reward.coins })}`, "reward-note");
    if (res.reward.noTranslationBonus) addNote(wordsText("bonus", { n: res.reward.noTranslationBonus }), "reward-note");
    renderState(res.state);
    const fresh = res.state?.tasks.find(x => x.id === res.reward.newTaskId);
    if (res.reward.unlocked) showToast(t("unlocked", { n: res.reward.unlockedLevel }), 5000);
    else if (fresh) showToast(`✨ ${t("newTask", { goal: fresh.goal })}`, 4500);
  }
}

// Hoshimaru Ramen: buttons under the goal to hand your meal tickets over the counter (食券を渡す) or
// to go out to the ticket machine; the first time the chef mentions the machine, it's marked on the street.
function ramenActions(reply, fetchState = false) {
  let box = $("ramen-actions");
  if (!box) { box = el("div", "ramen-actions"); box.id = "ramen-actions"; $("goal-slot").append(box); }
  if (fetchState) { // tickets may have been handed over or used up: get them, then redraw
    request("tasks:get", {}).then(s => { if (s?.state) renderState(s.state); setTimeout(() => ramenActions(reply), 0); }).catch(() => {});
    return;
  }
  chefActions(box, reply, {
    handOver: async () => {
      if (!current || current.busy) return;
      addBubble("player", "🎫 食券を渡す");
      await takeTurn("ramen:handTickets", { npcId: RAMEN_STAFF });
    },
    goToMachine: () => { $("dialogue-close").click(); setTimeout(walkToMachine, 250); },
  });
}

async function askHint() {
  if (!current || current.busy) return;
  const mine = current;
  current.busy = true;
  $("chat-hint").disabled = true;
  let res;
  try {
    res = await request("npc:hint", { npcId: mine.npcId }, 30000);
  } catch {
    res = { ok: false };
  }
  if (current !== mine) return;
  current.busy = false;
  $("chat-hint").disabled = false;
  if (!res.ok) { addNote(res.error === "rate" ? t("errRate") : t("errHint"), "warn"); return; }

  const card = el("div", "hint-card");
  card.appendChild(el("div", "hint-title", `💡 ${t("hint")}`));
  const chips = el("div", "hint-chips");
  for (const k of res.keywords) {
    const chip = el("button", "chip");
    chip.type = "button";
    chip.append(el("b", "", k.word), el("span", "", ` ${k.meaning}`));
    chip.title = t("insert");
    chip.onclick = () => insertText(k.word);
    chips.appendChild(chip);
  }
  card.appendChild(chips);
  if (res.starter) {
    const starter = el("button", "starter", res.starter);
    starter.type = "button";
    starter.title = t("insert");
    starter.onclick = () => insertText(res.starter.replace(/[…\.]+$/, ""), true);
    card.appendChild(starter);
  }
  $("chat-log").appendChild(card);
  scrollDown();
  $("chat-input").focus();
}

function insertText(text, replace = false) {
  const input = $("chat-input");
  input.value = replace || !input.value ? text : `${input.value.trimEnd()} ${text}`;
  input.focus();
}

/** Close the scene; the server then updates the NPC's memory of this player. */
export function closeDialogue() {
  if (!current) return;
  const { npcId, servedRamen } = current;
  current = null;
  if (servedRamen) showTip(RAMEN_PLACE, "lt-notip", { once: true });
  stopSpeaking();
  stopVoiceInput();
  clearInterval(stage.timer);
  $("dialogue").classList.add("hidden");
  $("dialogue").classList.remove("at-speaker");
  window.dispatchEvent(new CustomEvent("lt:dialogue", { detail: { open: false, npcId } }));
  document.activeElement?.blur();
  request("npc:close", { npcId }).catch(() => {});
}

export function dialogueOpen() {
  return current !== null;
}

$("chat-send").addEventListener("click", send);
$("chat-hint").addEventListener("click", askHint);
$("culture-btn").addEventListener("click", askCulture);
$("chat-input").addEventListener("keydown", e => {
  if (e.key === "Escape") { e.preventDefault(); $("dialogue-close").click(); return; }
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); }
});
