// The guided tutorial: one short step at a time, in the player's own language, with a pulsing
// pointer at the thing to use (a door, a character, a button). A step only moves on when the
// player actually does it: walk → go to the café → talk to the barista → say something → get
// the drink → open the Bag. Progress is saved on the server, so a reload carries on where it was.
//
// During the tutorial it keeps the Bag, Closet, Notebook and Friends buttons hidden until the first time
// each one is useful, and then shows it with a short pointer ("progressive disclosure"). Once the
// tutorial is finished or skipped, every main button is always shown.
import { request } from "../net.js";
import { loc, langName } from "../i18n.js";
import { onState } from "./hud.js";
import { dialogueOpen } from "./dialogue.js";
import { isTouch } from "../touch.js";
import { TUTORIAL_STEPS, REVEALS } from "/shared/tutorial.js";
import { BUILDINGS, NPCS, doorOf, placeOf } from "/shared/world.js";
import { iso } from "../isoKit.js";
import { TUT } from "./tutorialText.js";

const $ = id => document.getElementById(id);
const BUTTON = { bag: "hud-bag", closet: "hud-wardrobe", notebook: "hud-notebook", friends: "hud-friends" };
const REVEAL_TEXT = { bag: "revealBag", closet: "revealCloset", notebook: "revealNotebook", friends: "revealFriends" };

let profile = null;
let getScene = () => null;
let tut = null;          // { step, done, revealed } from the server
let state = null;        // the player's latest state
let talkingTo = null;    // who the conversation is with, if one is open
let walked = 0, lastPos = null; // how far the player has walked during the "walk" step
let itemsBefore = null;  // how many things were in the bag when ordering began
let started = false;
let finishing = false;
const revealQueue = [];
let revealShown = null;  // { id, until }

const text = (key, vars = {}) => {
  const touchKey = `${key}Touch`;
  let s = loc(TUT[isTouch() && TUT[touchKey] ? touchKey : key]);
  for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, v);
  return s;
};

// ---------------------------------------------------------------- the coach card and the pointer
function el(tag, cls, content) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (content != null) e.textContent = content;
  return e;
}

const coach = el("div", "tut-coach hidden");
coach.setAttribute("role", "status");
const coachCount = el("span", "tut-count");
const coachText = el("div", "tut-text");
const coachSkip = el("button", "tut-skip");
coachSkip.type = "button";
const coachOk = el("button", "btn-primary tut-ok hidden");
coachOk.type = "button";
coach.append(coachCount, coachText, coachOk, coachSkip);

const pointer = el("div", "tut-pointer hidden");
const ring = el("div", "tut-ring");
const arrow = el("div", "tut-arrow", "👇");
pointer.append(ring, arrow);

const tip = el("div", "tut-tip hidden"); // the short note when a button first appears

function mount() {
  document.body.append(coach, pointer, tip);
  coachSkip.onclick = () => {
    coachSkip.blur();
    if (tut) tut = { ...tut, revealed: [...REVEALS] }; // skipping shows every button
    save({ skip: true });
    finish(false);
  };
  coachOk.onclick = () => { coach.classList.add("hidden"); document.body.classList.remove("tutorial-on"); };
}

/** Point at a screen rectangle {x, y, w, h}; null hides the pointer. */
function pointAt(r) {
  if (!r) { pointer.classList.add("hidden"); return; }
  const W = window.innerWidth, H = window.innerHeight;
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  const off = cx < 0 || cx > W || cy < 0 || cy > H;
  pointer.classList.remove("hidden");
  pointer.classList.toggle("edge", off);
  if (off) { // somewhere off screen: a compass arrow near you (the middle of the screen), pointing the way
    const angle = Math.atan2(cy - H / 2, cx - W / 2);
    const reach = Math.min(W, H) * 0.3;
    const x = W / 2 + Math.cos(angle) * reach, y = H / 2 + Math.sin(angle) * reach;
    Object.assign(ring.style, { left: `${x - 24}px`, top: `${y - 24}px`, width: "48px", height: "48px" });
    arrow.textContent = "➜";
    Object.assign(arrow.style, { left: `${x - 16}px`, top: `${y - 18}px`, transform: `rotate(${angle}rad)` });
    return;
  }
  const pad = 6;
  Object.assign(ring.style, { left: `${r.x - pad}px`, top: `${r.y - pad}px`, width: `${r.w + pad * 2}px`, height: `${r.h + pad * 2}px` });
  // the arrow sits above the target; for the HUD buttons (a column) and near the top it points from the side
  if (r.y > 60 && !r.side) {
    arrow.textContent = "👇";
    Object.assign(arrow.style, { left: `${cx - 16}px`, top: `${r.y - pad - 40}px`, transform: "" });
  } else {
    const right = r.x + r.w + pad + 40 < W;
    arrow.textContent = right ? "👈" : "👉";
    Object.assign(arrow.style, { left: right ? `${r.x + r.w + pad + 4}px` : `${r.x - pad - 36}px`, top: `${cy - 18}px`, transform: "" });
  }
}

const rectOf = id => {
  const e = $(id);
  if (!e || !e.getClientRects().length) return null; // missing or not shown
  const b = e.getBoundingClientRect();
  return { x: b.left, y: b.top, w: b.width, h: b.height, side: Boolean(e.closest(".hud-buttons")) };
};

/** A map position (with a height above the ground) on screen. */
function worldRect(x, y, z, size) {
  const scene = getScene();
  const cam = scene?.cameras?.main;
  if (!cam) return null;
  const p = iso(x, y, z);
  const canvas = scene.game.canvas.getBoundingClientRect();
  const sx = canvas.left + (p.x - cam.worldView.x) * cam.zoom;
  const sy = canvas.top + (p.y - cam.worldView.y) * cam.zoom;
  const s = size * cam.zoom;
  return { x: sx - s / 2, y: sy - s / 2, w: s, h: s };
}

// ---------------------------------------------------------------- the steps
const stepId = () => (tut && !tut.done ? TUTORIAL_STEPS[tut.step] : null);
const me = () => getScene()?.player;
const barista = () => NPCS.find(n => n.id === "barista");
const baristaRect = () => {
  const n = getScene()?.npcs?.find(x => x.id === "barista") || barista();
  return worldRect(n.x, n.y, 34, 70);
};

/** What to show for the current step: { text, target } (target: a screen rect or null). */
function view(step) {
  const talking = talkingTo === "barista";
  switch (step) {
    case "move": {
      const p = me();
      return { text: text("move"), target: isTouch() ? rectOf("joystick") : p ? worldRect(p.x, p.y, 30, 70) : null };
    }
    case "cafe": {
      const d = doorOf(BUILDINGS.find(b => b.id === "cafe"));
      return { text: text("cafe"), target: worldRect((d.x0 + d.x1) / 2, d.y0, 10, 80) };
    }
    case "talk":
      return { text: text("talk"), target: talkingTo ? null : baristaRect() };
    case "say":
    case "receive":
      if (!talking) return { text: text("talkAgain"), target: talkingTo ? null : baristaRect() };
      return step === "say"
        ? { text: text("say", { lang: langName(profile.target) }), target: rectOf("chat-input") }
        : { text: text("receive"), target: null };
    case "bag":
      return dialogueOpen()
        ? { text: text("bagClose"), target: rectOf("dialogue-close") }
        : { text: text("bag"), target: rectOf("hud-bag") };
    default:
      return null;
  }
}

function save(change) {
  return request("tutorial:update", change)
    .then(res => {
      if (res?.ok && !finishing && res.tutorial.step >= (tut?.step ?? 0)) { tut = res.tutorial; applyReveals(); }
      return res;
    })
    .catch(() => null);
}

function goTo(step) {
  const i = TUTORIAL_STEPS.indexOf(step);
  if (!tut || tut.done || i <= tut.step) return;
  tut = { ...tut, step: i };
  if (step === "bag") reveal("bag", { quiet: true });
  save({ step });
}

/** Has the player done what this step asks? (checked a few times a second) */
function check() {
  const step = stepId();
  const p = me();
  if (!step || !p) return;
  if (step === "move") {
    // add up real steps only (being placed at the spawn point by the server is a jump, not a walk)
    const now = performance.now();
    const d = lastPos ? Math.hypot(p.x - lastPos.x, p.y - lastPos.y) : 0;
    if (lastPos && d < 20 + (now - lastPos.at) * 0.6) walked += d; // faster than ~600 px/s is a jump
    lastPos = { x: p.x, y: p.y, at: now };
    if (walked > 60) goTo("cafe");
  } else if (step === "cafe") {
    if (placeOf(p.x, p.y).id === "cafe" || talkingTo === "barista") goTo("talk");
  }
  if (["talk", "say", "receive"].includes(step)) {
    if (itemsBefore == null) itemsBefore = (state?.items || []).length;
    if ((state?.items || []).length > itemsBefore) goTo("bag");
  }
}

function finish(celebrate) {
  if (finishing) return;
  finishing = true;
  tut = { ...(tut || {}), done: true };
  pointAt(null);
  if (celebrate) {
    coachCount.textContent = "✓";
    coachText.textContent = text("done");
    coachSkip.classList.add("hidden");
    coachOk.textContent = loc(TUT.ok);
    coachOk.classList.remove("hidden");
    coach.classList.add("done");
    setTimeout(() => coachOk.click(), 12000);
  } else {
    coach.classList.add("hidden");
    document.body.classList.remove("tutorial-on");
  }
  applyReveals();
}

// ---------------------------------------------------------------- hidden buttons
function applyReveals() {
  // the tutorial is over (finished or skipped): every button, always
  const shown = new Set(!tut || tut.done ? REVEALS : tut.revealed);
  for (const [id, button] of Object.entries(BUTTON)) $(button)?.classList.toggle("tut-locked", !shown.has(id));
}

/** Show a hidden HUD button (once). Unless `quiet`, it waits for a quiet moment and comes with a short pointer. */
function reveal(id, { quiet = false, textKey } = {}) {
  if (!tut || tut.revealed.includes(id) || revealQueue.some(r => r.id === id)) return;
  if (quiet) unlock(id);
  else revealQueue.push({ id, textKey });
}

function unlock(id) {
  if (tut.revealed.includes(id)) return;
  tut = { ...tut, revealed: [...tut.revealed, id] };
  applyReveals();
  save({ reveal: id });
}

/** When each hidden button first becomes useful. */
function watchReveals() {
  if (!tut || !state) return;
  if ((state.inventory || []).length) reveal("closet");                    // bought (or was given) clothes
  if ((state.items || []).length && tut.done) reveal("bag");               // something in the bag
  const scene = getScene();
  if (scene?.remotes?.size && tut.done) reveal("friends");                 // another player is around
}

function showRevealTip() {
  const now = Date.now();
  if (revealShown && (now > revealShown.until || !rectOf(BUTTON[revealShown.id]))) {
    revealShown = null;
    tip.classList.add("hidden");
  }
  // wait for a quiet moment: no conversation, no tutorial step in progress
  if (revealShown || !revealQueue.length || dialogueOpen() || stepId() || document.body.classList.contains("tutorial-on")) return;
  const { id, textKey } = revealQueue.shift();
  unlock(id);
  revealShown = { id, until: now + 8000 };
  tip.textContent = text(textKey || REVEAL_TEXT[id]);
  tip.classList.remove("hidden");
}

function placeRevealTip() {
  if (!revealShown) return false;
  const r = rectOf(BUTTON[revealShown.id]);
  if (!r) return false;
  pointAt(r);
  const tw = tip.offsetWidth || 240;
  tip.style.left = `${Math.max(8, Math.min(window.innerWidth - tw - 8, r.x + r.w / 2 - tw / 2))}px`;
  tip.style.top = `${r.y + r.h + 10}px`;
  return true;
}

// ---------------------------------------------------------------- the loop
let lastCheck = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (!tut) return;
  if (now - lastCheck > 200) {
    lastCheck = now;
    check();
    watchReveals();
    showRevealTip();
  }
  // stay out of the way while a popup (research consent, profile, help, ...) is open
  const popup = ["onboarding", "rs-modal", "help", "fw-modal", "guidelines", "report", "ev-modal", "kicked"].some(id => $(id) && !$(id).classList.contains("hidden"));
  coach.classList.toggle("tut-away", popup);
  if (popup) { pointAt(null); tip.classList.add("hidden"); return; }
  if (revealShown) tip.classList.remove("hidden");
  const step = stepId();
  if (step) {
    const v = view(step);
    document.body.classList.add("tutorial-on");
    coach.classList.remove("hidden", "done");
    coach.classList.toggle("in-scene", dialogueOpen());
    coachCount.textContent = `${tut.step + 1}/${TUTORIAL_STEPS.length}`;
    if (coachText.textContent !== v.text) coachText.textContent = v.text;
    pointAt(v.target);
    return;
  }
  coach.classList.toggle("in-scene", dialogueOpen());
  if (!placeRevealTip()) pointAt(null);
}

// what the player does, told by the other parts of the game
window.addEventListener("lt:dialogue", e => {
  talkingTo = e.detail.open ? e.detail.npcId : null;
  if (talkingTo === "barista" && ["cafe", "talk"].includes(stepId())) goTo("say");
});
window.addEventListener("lt:said", e => {
  if (e.detail.npcId === "barista" && stepId() === "say") goTo("receive");
});
window.addEventListener("lt:bag-open", () => {
  if (stepId() === "bag") { save({ done: true }); finish(true); }
});
window.addEventListener("lt:notebook-new", () => reveal("notebook"));
window.addEventListener("lt:vocab", () => reveal("notebook", { textKey: "revealVocab" })); // a word saved to the vocabulary book

/** Is the tutorial still running? (other first-time popups wait for it) */
export const tutorialActive = () => !tut || Boolean(stepId()) || document.body.classList.contains("tutorial-on"); // (unknown yet counts as running)

export function initTutorial(p, sceneGetter) {
  profile = p;
  if (sceneGetter) getScene = sceneGetter;
  coachSkip.textContent = loc(TUT.skip);
  if (started) return;
  started = true;
  mount();
  onState(s => {
    state = s;
    // the server's copy, unless ours has already moved further (a save may still be on its way)
    if (s.tutorial && !finishing && (!tut || s.tutorial.done || s.tutorial.step >= tut.step)) {
      tut = { ...s.tutorial, revealed: [...new Set([...s.tutorial.revealed, ...(tut?.revealed || [])])] };
    }
    applyReveals();
  });
  requestAnimationFrame(frame);
}

