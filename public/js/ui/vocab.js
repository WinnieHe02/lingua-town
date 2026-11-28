// The 🔤 vocabulary book, a tab in the Notebook: words saved from characters' lines, menus and
// signs, with their meaning, reading, the sentence they came from and where. Review them as
// flashcards (word and sentence first, then the meaning), or remove them.
import { request } from "../net.js";
import { loc } from "../i18n.js";
import { BUILDINGS, MARKET, placeName } from "/shared/world.js";
import { speak as speakAloud, canSpeak } from "../speech.js";
import { WT } from "./wordsText.js";

const $ = id => document.getElementById(id);
const say = (key, vars = {}) => Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), loc(key.split(".").reduce((o, k) => o[k], WT)));
const PLACE = { ...Object.fromEntries(BUILDINGS.map(b => [b.id, b.name])), market: MARKET.name };
const placeLabel = id => (PLACE[id] || placeName(id) ? loc(PLACE[id] || placeName(id)) : "");

let vocab = [];
let review = null; // { cards, i, shown, known }

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

/** The sentence with the word picked out. */
function sentenceWith(v) {
  const s = el("div", "vb-sentence");
  const i = v.sentence ? v.sentence.indexOf(v.word) : -1;
  if (i < 0) { s.textContent = v.sentence || ""; return s; }
  s.append(v.sentence.slice(0, i), el("mark", "", v.word), v.sentence.slice(i + v.word.length));
  return s;
}

function whereFound(v) {
  const from = WT.from[v.source] ? say(`from.${v.source}`, { who: v.who || "?" }) : "";
  const date = new Date(v.at).toLocaleDateString();
  return [placeLabel(v.place), from, date].filter(Boolean).join(" · ");
}

function hearBtn(v) {
  if (!canSpeak(v.lang)) return null;
  const b = el("button", "voice-btn", "🔊");
  b.type = "button";
  b.onclick = () => speakAloud(v.word, v.lang, "narrator", { slow: true });
  return b;
}

function renderList(box) {
  const top = el("div", "vb-top");
  top.appendChild(el("span", "vb-count", say("vocabTotal", { n: vocab.length })));
  if (vocab.length) {
    const go = el("button", "btn-primary vb-review", say("review"));
    go.type = "button";
    go.onclick = startReview;
    top.appendChild(go);
  }
  box.appendChild(top);
  if (!vocab.length) { box.appendChild(el("div", "nb-empty", say("vocabEmpty"))); return; }
  for (const v of vocab) {
    const row = el("div", "nb-entry vb-entry");
    const text = el("div", "nb-text");
    const head = el("div", "vb-word");
    head.append(el("span", "nb-target", v.headword && v.headword !== v.word ? `${v.word} → ${v.headword}` : v.word));
    if (v.reading) head.appendChild(el("span", "vb-reading", v.reading));
    const h = hearBtn(v);
    if (h) head.appendChild(h);
    text.append(head, el("div", "nb-meaning", [v.meaning, v.pos].filter(Boolean).join(" · ")));
    if (v.note) text.appendChild(el("div", "vb-note", v.note));
    text.append(sentenceWith(v), el("div", "nb-meta", whereFound(v)));
    if (v.source === "local") row.classList.add("vb-local");
    const del = el("button", "nb-del", "✕");
    del.type = "button";
    del.title = say("remove");
    del.onclick = async () => {
      const res = await request("vocab:remove", { id: v.id }).catch(() => null);
      if (res?.ok) { vocab = res.vocab; render(); }
    };
    row.append(text, del);
    box.appendChild(row);
  }
}

function startReview() {
  const cards = [...vocab].sort(() => Math.random() - 0.5).slice(0, 15);
  review = { cards, i: 0, shown: false, known: 0 };
  render();
}

function renderReview(box) {
  const r = review;
  if (r.i >= r.cards.length) {
    request("vocab:reviewed", { seen: r.cards.length, known: r.known }).catch(() => {});
    box.appendChild(el("div", "vb-done", say("reviewDone", { known: r.known, seen: r.cards.length })));
    const back = el("button", "btn-primary", say("back"));
    back.type = "button";
    back.onclick = () => { review = null; render(); };
    box.appendChild(back);
    return;
  }
  const v = r.cards[r.i];
  const card = el("div", "vb-card");
  card.appendChild(el("div", "vb-progress", `${r.i + 1} / ${r.cards.length}`));
  const word = el("div", "vb-big", v.word);
  const h = hearBtn(v);
  if (h) word.appendChild(h);
  card.append(word, sentenceWith(v));
  const actions = el("div", "vb-actions");
  if (!r.shown) {
    const show = el("button", "btn-primary", say("show"));
    show.type = "button";
    show.onclick = () => { r.shown = true; render(); };
    actions.appendChild(show);
  } else {
    card.append(el("div", "vb-reading big", v.reading || ""), el("div", "vb-meaning-big", v.meaning), el("div", "nb-meta", whereFound(v)));
    const next = known => { if (known) r.known++; r.i++; r.shown = false; render(); };
    const knew = el("button", "btn-primary", say("knew"));
    const again = el("button", "btn-small", say("again"));
    knew.type = again.type = "button";
    knew.onclick = () => next(true);
    again.onclick = () => { r.cards.push(v); next(false); }; // see it again at the end
    actions.append(again, knew);
  }
  card.appendChild(actions);
  box.appendChild(card);
  const stop = el("button", "link-btn vb-stop", say("back"));
  stop.type = "button";
  stop.onclick = () => { review = null; render(); };
  box.appendChild(stop);
}

function render() {
  const box = $("nb-vocab");
  box.innerHTML = "";
  if (review) renderReview(box); else renderList(box);
}

export async function showVocab() {
  review = null;
  const res = await request("vocab:get", {}).catch(() => null);
  vocab = res?.ok ? res.vocab : [];
  render();
}

export const vocabCount = () => vocab.length;
window.addEventListener("lt:vocab", e => { vocab = e.detail || vocab; if (!$("nb-vocab").classList.contains("hidden")) render(); });
