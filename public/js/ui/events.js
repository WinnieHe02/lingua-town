// Town events in the browser: a small banner in the HUD (what's on, in your own language), a
// culture card comparing the event with your home culture, and the decorations in town.
import { request, socket } from "../net.js";
import { t, loc } from "../i18n.js";
import { EVENTS } from "/shared/events.js";
import { showToast } from "./hud.js";

const $ = id => document.getElementById(id);
let events = [];
let getScene = () => null;

/** The events that are on right now (for the conversation scenes). */
export const currentEvents = () => events;

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function render() {
  const box = $("event-card");
  box.innerHTML = "";
  box.classList.toggle("hidden", !events.length);
  for (const id of events) {
    const ev = EVENTS[id];
    const row = el("div", "ev-row");
    const text = el("div", "ev-text");
    text.append(el("b", "", `${ev.emoji} ${loc(ev.name)}`), el("div", "fw-note", loc(ev.blurb)));
    const more = el("button", "btn-small ev-more", `🌏 ${t("evMore")}`);
    more.onclick = () => showCard(id, more);
    row.append(text, more);
    box.appendChild(row);
  }
}

async function showCard(id, button) {
  button.disabled = true;
  const res = await request("event:culture", { eventId: id }, 30000).catch(() => null);
  button.disabled = false;
  if (!res?.ok) { showToast(t(res?.error === "rate" ? "errRate" : "errServer")); return; }
  const c = res.card, body = $("ev-modal-body");
  body.innerHTML = "";
  body.append(el("div", "fw-big", EVENTS[id].emoji), el("h2", "", c.title), el("p", "fw-intro", c.explanation));
  if (c.contrast) {
    const box = el("div", "culture-contrast");
    box.append(el("b", "", `🔁 ${t("cultureContrast")}`), el("div", "", c.contrast));
    body.appendChild(box);
  }
  if (c.next) {
    const next = el("p", "culture-next");
    next.append(el("b", "", `👉 ${t("cultureNext")}: `), document.createTextNode(c.next));
    body.appendChild(next);
  }
  if (c.phrases?.length) {
    body.appendChild(el("div", "culture-sub", t("usefulPhrases")));
    for (const p of c.phrases) {
      const row = el("div", "culture-phrase");
      row.append(el("b", "", p.phrase), el("span", "", ` — ${p.meaning}`));
      body.appendChild(row);
    }
  }
  const ok = el("button", "btn-primary", t("fwOk"));
  ok.onclick = () => $("ev-modal").classList.add("hidden");
  const row = el("div", "fw-actions");
  row.appendChild(ok);
  body.appendChild(row);
  $("ev-modal").classList.remove("hidden");
}

function apply(list, announce) {
  const before = events;
  events = list || [];
  render();
  const scene = getScene();
  if (scene?.setEvents) scene.setEvents(events); else setTimeout(() => apply(events, false), 300);
  if (announce) for (const id of events.filter(x => !before.includes(x))) showToast(`${EVENTS[id].emoji} ${loc(EVENTS[id].name)}`, 5000);
}

socket.on("town:state", town => apply(town.events, true));

export async function initEvents(sceneGetter) {
  if (sceneGetter) getScene = sceneGetter;
  const res = await request("town:get", {}).catch(() => null);
  if (res?.ok) apply(res.town.events, false);
}

$("ev-modal").addEventListener("click", e => { if (e.target.id === "ev-modal") $("ev-modal").classList.add("hidden"); });
