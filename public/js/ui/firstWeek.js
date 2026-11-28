// "First Week" in the browser: the offer on first login, a progress card at the top of the task
// list, a toast when a step is done, and a small celebration at the end. All the progress itself
// is decided on the server (server/firstWeek.js); this only shows it.
import { request } from "../net.js";
import { t, loc, badgeLine } from "../i18n.js";
import { FW_STEPS, FW_BADGE } from "/shared/firstWeek.js";
import { onState, renderState, showToast } from "./hud.js";
import { itemById, itemLabel } from "/shared/items.js";
import { tutorialActive } from "./tutorial.js";

const $ = id => document.getElementById(id);
let profile = null;
let last = null;
let offered = false;
let getScene = () => null;

export function initFirstWeek(p, sceneGetter) {
  profile = p;
  if (sceneGetter) getScene = sceneGetter;
}

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

async function call(event) {
  try {
    const res = await request(event, {});
    if (res.ok) renderState(res.state);
    else if (res.error === "talking") showToast(t("closeChatFirst"));
  } catch {
    showToast(t("errServer"));
  }
}

// ---------------------------------------------------------------- the card in the task list
function renderCard(fw) {
  const card = $("fw-card");
  card.innerHTML = "";
  card.classList.toggle("hidden", !fw || fw.status === "done" || fw.status === "new");
  if (!fw || fw.status === "done" || fw.status === "new") return;

  const head = el("div", "fw-head");
  head.append(el("b", "", `🧳 ${t("fwTitle")}`), el("span", "fw-count", `${Math.min(fw.step, fw.total)}/${fw.total}`));
  const dots = el("div", "fw-dots");
  FW_STEPS.forEach((s, i) => {
    const d = el("span", `fw-dot${i < fw.step ? " done" : i === fw.step ? " now" : ""}`, i < fw.step ? "✓" : s.icon);
    d.title = loc(s.title);
    dots.appendChild(d);
  });
  card.append(head, dots);

  if (fw.status === "paused") {
    const row = el("div", "fw-row");
    row.append(el("span", "fw-note", t("fwPaused")));
    const resume = el("button", "btn-small fw-btn", t("fwResume"));
    resume.onclick = () => call("quest:start");
    row.append(resume);
    card.appendChild(row);
    return;
  }
  const step = FW_STEPS[fw.step];
  if (step) {
    card.appendChild(el("div", "fw-step", `${step.icon} ${loc(step.title)}`));
    // Steps without a conversation task explain what to do here.
    if (step.id === "campus" && fw.phase === "walk") card.appendChild(el("div", "fw-note", t("fwWalk")));
    if (step.id === "friend") card.appendChild(el("div", "fw-note", t("fwFriend")));
  }
  const pause = el("button", "icon-btn fw-pause", "⏸");
  pause.title = t("fwPause");
  pause.onclick = () => call("quest:pause");
  head.appendChild(pause);
}

// ---------------------------------------------------------------- the offer and the finale
function showOffer() {
  offered = true;
  const box = $("fw-modal-body");
  box.innerHTML = "";
  box.append(el("h2", "", `🧳 ${t("fwOfferTitle")}`), el("p", "fw-intro", t("fwIntro")));
  const list = el("ol", "fw-list");
  for (const s of FW_STEPS) list.appendChild(el("li", "", `${s.icon} ${loc(s.title)}`));
  box.append(list, el("p", "fw-reward", t("fwReward", { badge: `${FW_BADGE.emoji} ${loc(FW_BADGE.name)}` })));
  const row = el("div", "fw-actions");
  const go = el("button", "btn-primary", t("fwStart"));
  const later = el("button", "btn-small", t("fwLater"));
  go.onclick = () => { close(); call("quest:start"); };
  later.onclick = () => { close(); call("quest:pause"); showToast(t("fwLaterNote"), 5000); };
  row.append(go, later);
  box.appendChild(row);
  $("fw-modal").classList.remove("hidden");
}

function showFinale() {
  const box = $("fw-modal-body");
  box.innerHTML = "";
  const jacket = itemLabel(itemById("varsity"), "crimson", profile.native);
  box.append(
    el("div", "fw-big", FW_BADGE.emoji),
    el("h2", "", t("fwDoneTitle", { badge: loc(FW_BADGE.name) })),
    el("p", "fw-intro", t("fwDoneText", { jacket })),
  );
  const row = el("div", "fw-actions");
  const closet = el("button", "btn-primary", t("fwToCloset"));
  closet.onclick = () => { close(); $("hud-wardrobe")?.click(); };
  const ok = el("button", "btn-small", t("fwOk"));
  ok.onclick = close;
  row.append(closet, ok);
  box.appendChild(row);
  $("fw-modal").classList.remove("hidden");
}

const close = () => $("fw-modal").classList.add("hidden");

// Offer it once the "how to play" card and onboarding are out of the way.
function offerWhenFree() {
  if (offered) return;
  const busy = ["help", "onboarding", "rs-modal"].some(id => !$(id).classList.contains("hidden")) || tutorialActive();
  if (busy) { setTimeout(offerWhenFree, 600); return; }
  if (last?.status === "new") showOffer();
}

function showBadge(badges) {
  if (!profile || JSON.stringify(profile.badges || []) === JSON.stringify(badges)) return;
  profile.badges = badges;
  $("hud-badges").textContent = badgeLine(profile);
  getScene()?.refreshTags?.();
}

onState(state => {
  const fw = state.firstWeek;
  if (!fw) return;
  renderCard(fw);
  showBadge(state.badges || []);
  if (last && last.status === "active") {
    if (fw.status === "done") showFinale();
    else if (fw.step > last.step) {
      const done = FW_STEPS[last.step], next = FW_STEPS[fw.step];
      showToast(t("fwStepDone", { done: loc(done.title), next: loc(next.title) }), 6000);
    } else if (fw.phase === "walk" && last.phase !== "walk") {
      showToast(t("fwWalkToast"), 6000);
    }
  }
  last = fw;
  if (fw.status === "new") offerWhenFree();
});
