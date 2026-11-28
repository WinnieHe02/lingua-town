// Interests (shared/taskMix.js): never asked during sign-up. Right after a player's first finished task,
// a short optional pop-up asks what they're into (multi-select, skippable); Profile lets them change it
// any time. Interests raise the weight of matching tasks (server/tasks.js), together with what the
// player actually does and the "Not interested" button on each task.
import { request } from "../net.js";
import { loc } from "../i18n.js";
import { onState, renderState, showToast } from "./hud.js";
import { INTERESTS, INTEREST_IDS } from "/shared/taskMix.js";

export { IT } from "./interestsText.js";
import { IT } from "./interestsText.js";
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

let state = null;
let lastCompleted = null;
let asking = false;

/** Chips to pick interests from; calls onChange(list) whenever one is toggled. */
export function interestChips(selected, onChange) {
  const chosen = new Set(selected || []);
  const box = el("div", "interest-chips");
  for (const id of INTEREST_IDS) {
    const b = el("button", `chip interest-chip${chosen.has(id) ? " selected" : ""}`, loc(INTERESTS[id]));
    b.type = "button";
    b.onclick = () => { chosen.has(id) ? chosen.delete(id) : chosen.add(id); b.classList.toggle("selected", chosen.has(id)); onChange([...chosen]); };
    box.append(b);
  }
  return box;
}

async function save(list, source) {
  const res = await request("interests:set", { interests: list, source }).catch(() => null);
  if (res?.state) renderState(res.state);
  return res;
}

/** The pop-up right after the first finished task (once; skippable). */
function ask() {
  if (asking) return;
  asking = true;
  let picked = [];
  const overlay = el("div", "overlay interest-pop");
  const card = el("div", "card interest-card");
  const actions = el("div", "interest-actions");
  const ok = el("button", "btn-primary", loc(IT.save)); ok.type = "button";
  const skip = el("button", "btn-small", loc(IT.skip)); skip.type = "button";
  actions.append(skip, ok);
  card.append(el("h2", "", loc(IT.title)), el("p", "muted", loc(IT.text)), interestChips([], list => { picked = list; }), actions);
  overlay.append(card);
  document.body.append(overlay);
  const close = () => { overlay.remove(); asking = false; };
  ok.onclick = async () => { close(); await save(picked, picked.length ? "popup" : "skip"); if (picked.length) showToast(loc(IT.saved), 4000); };
  skip.onclick = () => { close(); save([], "skip"); };
}

onState(s => {
  state = s;
  // a task was just finished (the count went up) and they've never been asked: ask now
  if (lastCompleted != null && s.completed > lastCompleted && !s.interestsAsked) setTimeout(ask, 2500); // (after the reward)
  lastCompleted = s.completed;
});

/** Profile: the interests, editable (saved as soon as one is toggled). */
export function renderProfileInterests(box) {
  box.replaceChildren(el("div", "ob-label", loc(IT.profile)), interestChips(state?.interests, list => save(list, "profile")));
}
