// The 📒 phrase notebook: expressions you used successfully (collected automatically) and
// "say it better" suggestions you saved. Grouped by place and by what they're for, with a
// checklist of the situations you can now handle at each place.
import { request } from "../net.js";
import { t, loc } from "../i18n.js";
import { BUILDINGS, MARKET } from "/shared/world.js";
import { FUNCTIONS, SITUATIONS } from "/shared/notebook.js";
import { showVocab } from "./vocab.js";
import { WT } from "./wordsText.js";
import { CHARACTERS, DISTRICTS, districtOfPlace } from "/shared/places.js";
import { personName, workplaceName, whereHint, placeIcon } from "/shared/townNames.js";
import { drawAvatar, AV_W, AV_H } from "../avatar.js";
import { npcSpec } from "../npcLooks.js";
import { refreshMet, showOnMap } from "./names.js";
import { wt } from "./wayText.js";

const $ = id => document.getElementById(id);
const PLACE_NAME = {
  ...Object.fromEntries(BUILDINGS.map(b => [b.id, b.name])),
  street: { en: "Bus stop", zh: "公交站", ja: "バス停", ko: "버스 정류장", es: "Parada de autobús" },
  market: MARKET.name,
};
const PLACE_ICON = { cafe: "☕", restaurant: "🍜", clothing: "👕", street: "🚏", matcha: "🍵", post: "📮", apartments: "🏠", bank: "🏦", market: "🏮" };
let view = null;
let place = "all";
let tab = "phrases"; // "phrases" | "vocab" (the vocabulary book, ui/vocab.js) | "people" (Town residents)
let nbProfile = null;

export function initNotebook(p) {
  nbProfile = p;
  $("hud-notebook").textContent = `📒 ${t("notebook")}`;
  $("nb-title").textContent = `📒 ${t("notebook")}`;
}

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function renderPlaces() {
  const box = $("nb-places");
  box.innerHTML = "";
  const all = el("button", `nb-place${place === "all" ? " active" : ""}`);
  all.appendChild(el("div", "nb-place-name", `📒 ${t("nbAll")}`));
  all.onclick = () => { place = "all"; render(); };
  box.appendChild(all);
  box.appendChild(el("div", "nb-meta", t("nbCanHandle")));
  for (const id of Object.keys(SITUATIONS)) {
    const info = view.byPlace[id];
    const done = info.situations.filter(s => s.done).length;
    const b = el("button", `nb-place${place === id ? " active" : ""}`);
    const name = el("div", "nb-place-name");
    name.append(el("span", "", `${PLACE_ICON[id]} ${loc(PLACE_NAME[id])}`), el("span", "", `${done}/${info.situations.length}`));
    const sits = el("div", "nb-sits");
    for (const s of info.situations) sits.appendChild(el("span", s.done ? "done" : "", `${s.done ? "✓" : "○"} ${loc(FUNCTIONS[s.fn])}`));
    b.append(name, sits);
    b.onclick = () => { place = id; render(); };
    box.appendChild(b);
  }
}

function renderEntries() {
  const box = $("nb-entries");
  box.innerHTML = "";
  const entries = view.entries.filter(e => place === "all" || e.place === place).sort((a, b) => b.at - a.at);
  if (!entries.length) { box.appendChild(el("div", "nb-empty", t("nbEmpty"))); return; }
  const groups = new Map();
  for (const e of entries) groups.set(e.fn, [...(groups.get(e.fn) || []), e]);
  for (const [fn, list] of groups) {
    const g = el("div", "nb-group");
    g.appendChild(el("h4", "", `${loc(FUNCTIONS[fn])} · ${list.length}`));
    for (const e of list) {
      const row = el("div", "nb-entry");
      const text = el("div", "nb-text");
      text.append(el("div", "nb-target", e.text), el("div", "nb-meaning", e.meaning));
      const meta = [place === "all" ? `${PLACE_ICON[e.place] || ""} ${loc(PLACE_NAME[e.place])}` : "",
        e.source === "suggested" ? t("nbSuggested") : t("nbUsed", { n: e.uses || 1 })].filter(Boolean).join(" · ");
      text.appendChild(el("div", "nb-meta", meta));
      const del = el("button", "nb-del", "✕");
      del.title = t("nbDelete");
      del.onclick = async () => {
        const res = await request("notebook:delete", { id: e.id }).catch(() => null);
        if (res?.ok) { view = res.notebook; render(); }
      };
      row.append(text, del);
      g.appendChild(row);
    }
    box.appendChild(g);
  }
}

// ---------------------------------------------------------------- 🏘️ Town residents
/** A character's portrait (a silhouette if you haven't met them). */
function portrait(id, known) {
  const c = document.createElement("canvas");
  c.width = AV_W; c.height = AV_H * 0.62;
  c.className = `res-portrait${known ? "" : " unknown"}`;
  const g = c.getContext("2d");
  drawAvatar(g, npcSpec(id));
  if (!known) { g.globalCompositeOperation = "source-in"; g.fillStyle = "#4a4660"; g.fillRect(0, 0, c.width, c.height); }
  return c;
}

async function renderPeople() {
  const box = $("nb-people");
  const residents = await refreshMet();
  if (!residents) return;
  const target = nbProfile?.target || "en";
  const metCount = residents.filter(r => r.met).length;
  $("nb-total").textContent = wt("metCount", { n: metCount, total: residents.length });
  box.replaceChildren(el("p", "res-note", wt("residentsNote")));
  // one section per district (the town, K-Town, Little Tokyo), people you've met first
  const sections = Object.keys(DISTRICTS).map(id => [id, residents.filter(r => districtOfPlace(CHARACTERS.find(x => x.id === r.id)?.scene) === id)]).filter(([, list]) => list.length);
  for (const [districtId, list] of sections) {
  const dName = DISTRICTS[districtId].name;
  const head = el("h4", "res-section", `${placeIcon(districtId === "main" ? "plaza" : districtId)} ${dName[target]}${target !== nbProfile?.native ? ` · ${loc(dName)}` : ""}`);
  head.append(el("span", "res-count", ` ${list.filter(r => r.met).length}/${list.length}`));
  const grid = el("div", "res-grid");
  for (const r of [...list].sort((a, b) => Number(b.met) - Number(a.met))) {
    const c = CHARACTERS.find(x => x.id === r.id);
    if (!c) continue;
    const card = el("div", `res-card${r.met ? "" : " unknown"}`);
    const text = el("div", "res-text");
    if (r.met) {
      const name = el("div", "res-name");
      name.append(el("b", "", personName(c, target)), el("span", "res-native", target !== nbProfile?.native ? ` · ${loc(c.person)}` : ""));
      const rel = [wt(`stage.${r.stage}`), r.favour ? wt("favour") : "", r.gift ? wt("gift") : ""].filter(Boolean).join(" · ");
      const where = el("button", "name-link place", `${placeIcon(c.scene)} ${workplaceName(c, nbProfile.native)}`);
      where.type = "button";
      where.title = wt("showMap");
      where.onclick = () => { $("notebook").classList.add("hidden"); showOnMap({ npc: c.id }); };
      text.append(name, el("div", "res-role", loc(c.name)), where, el("div", "res-rel", `💬 ${rel}`));
    } else {
      const h = whereHint(c.id);
      text.append(el("b", "", "???"), el("div", "res-role", wt("unknown")), el("div", "res-rel", wt(h.key === "district" ? "hintDistrict" : "hintNear", { place: loc(h.name) })));
    }
    card.append(portrait(c.id, r.met), text);
    grid.appendChild(card);
  }
  box.append(head, grid);
  }
}

function render() {
  $("nb-tab-phrases").textContent = loc(WT.tabPhrases);
  $("nb-tab-vocab").textContent = loc(WT.tabVocab);
  $("nb-tab-people").textContent = wt("residents");
  $("nb-tab-phrases").classList.toggle("active", tab === "phrases");
  $("nb-tab-vocab").classList.toggle("active", tab === "vocab");
  $("nb-tab-people").classList.toggle("active", tab === "people");
  $("nb-phrases").classList.toggle("hidden", tab !== "phrases");
  $("nb-vocab").classList.toggle("hidden", tab !== "vocab");
  $("nb-people").classList.toggle("hidden", tab !== "people");
  $("nb-total").textContent = tab === "phrases" ? t("nbTotal", { n: view.entries.length }) : "";
  if (tab === "vocab") { showVocab(); return; }
  if (tab === "people") { renderPeople(); return; }
  renderPlaces();
  renderEntries();
}

$("nb-tab-phrases").addEventListener("click", () => { tab = "phrases"; render(); });
$("nb-tab-vocab").addEventListener("click", () => { tab = "vocab"; render(); });
$("nb-tab-people").addEventListener("click", () => { tab = "people"; render(); });

async function open() {
  const res = await request("notebook:get", {}).catch(() => null);
  if (!res?.ok) return;
  view = res.notebook;
  $("notebook").classList.remove("hidden");
  render();
}

$("hud-notebook").addEventListener("click", () => { $("hud-notebook").blur(); open(); });
$("nb-close").addEventListener("click", () => $("notebook").classList.add("hidden"));
$("notebook").addEventListener("click", e => { if (e.target.id === "notebook") $("notebook").classList.add("hidden"); });
document.addEventListener("keydown", e => { if (e.key === "Escape") $("notebook").classList.add("hidden"); });
