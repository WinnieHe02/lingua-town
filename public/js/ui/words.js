// Tappable words and line translations.
//  • wordify(text, ctx): the text with every word tappable. A tap opens a small card: the meaning
//    in the player's own language, how to read it, a note, 🔊, and "Add to vocabulary book".
//  • translateButton(text, ctx, after): a 🌐 button that shows the whole line in the player's
//    language. Beginners see it straight away; others are first asked "Try guessing first?".
// Lookups and translations come from the server (server/words.js), which also logs them for the research.
import { request } from "../net.js";
import { loc } from "../i18n.js";
import { speak as speakAloud, canSpeak } from "../speech.js";
import { WT } from "./wordsText.js";
import { expressionById, findExpressions } from "/shared/expressions.js";

export const BONUS = 3; // shown in the "try guessing" note; the server decides the real bonus

const $ = id => document.getElementById(id);
const say = (key, vars = {}) => Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), loc(WT[key]));
let profile = null;
export const setWordsProfile = p => { profile = p; };

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

// ---------------------------------------------------------------- splitting into words
const segmenters = new Map();
function segments(text, lang) {
  if (typeof Intl !== "undefined" && Intl.Segmenter) {
    if (!segmenters.has(lang)) segmenters.set(lang, new Intl.Segmenter(lang, { granularity: "word" }));
    return [...segmenters.get(lang).segment(text)].map(s => ({ text: s.segment, word: s.isWordLike }));
  }
  // older browsers: split on spaces and punctuation (fine for English, Spanish and Korean)
  return text.split(/([\s.,!?;:¿¡"“”()·…—–-]+)/).filter(Boolean).map(s => ({ text: s, word: /[\p{L}\p{N}]/u.test(s) }));
}

/**
 * The text as a <span> where each word can be tapped.
 * ctx: { lang, source: "npc"|"menu"|"sign"|"receipt", place, who, npcId }
 */
export function wordify(text, ctx = {}) {
  const lang = ctx.lang || profile?.target || "en";
  const box = el("span", "wordy");
  const str = String(text ?? "");
  const addWords = part => {
    for (const s of segments(part, lang)) {
      if (!s.word) { box.appendChild(document.createTextNode(s.text)); continue; }
      const w = el("span", "w", s.text);
      w.onclick = e => { e.stopPropagation(); openCard(w, s.text, { ...ctx, lang, sentence: text }); };
      box.appendChild(w);
    }
  };
  // Curated local expressions the character used (ctx.local, from the server) are one tappable piece.
  const local = (ctx.local || []).map(x => expressionById(x.id)).filter(Boolean);
  let at = 0;
  for (const f of local.length ? findExpressions(str, local) : []) {
    addWords(str.slice(at, f.start));
    const piece = str.slice(f.start, f.end);
    const w = el("span", "w local", piece);
    w.title = say("localTitle");
    w.onclick = e => { e.stopPropagation(); openLocal(w, expressionById(f.id), { ...ctx, lang, sentence: text, piece }); };
    box.appendChild(w);
    at = f.end;
  }
  addWords(str.slice(at));
  return box;
}

/** The card for a curated local expression: no lookup needed, it's explained in shared/expressions.js. */
function openLocal(anchor, exp, ctx) {
  if (!card.isConnected) document.body.appendChild(card);
  cardFor?.classList.remove("w-active");
  cardFor = anchor;
  anchor.classList.add("w-active");
  const native = profile?.native || "en";
  card.innerHTML = "";
  const close = el("button", "wc-close", "✕");
  close.type = "button";
  close.onclick = closeCard;
  const head = el("div", "wc-word");
  head.appendChild(el("span", "", ctx.piece));
  if (canSpeak(ctx.lang)) {
    const hear = el("button", "voice-btn", "🔊");
    hear.type = "button";
    hear.onclick = () => speakAloud(ctx.piece, ctx.lang, ctx.npcId || "narrator", { slow: true });
    head.appendChild(hear);
  }
  const body = el("div", "wc-body");
  body.appendChild(el("div", "wc-local-badge", say("localBadge")));
  const meaning = exp.meaning[native] || exp.meaning.en;
  const note = exp.note[native] || exp.note.en;
  body.append(el("div", "wc-meaning", meaning), el("div", "wc-note", note));
  const key = `${exp.text}|${meaning}`;
  const add = el("button", "btn-small wc-add", savedWords.has(key) ? say("saved") : say("add"));
  add.type = "button";
  add.disabled = savedWords.has(key);
  add.onclick = async () => {
    add.disabled = true;
    const word = { word: ctx.piece, headword: exp.text, reading: "", meaning, note, pos: say("localBadge"), sentence: ctx.sentence, source: "local", place: ctx.place, who: ctx.who };
    const r = await request("vocab:add", { word }).catch(() => null);
    if (r?.ok) { savedWords.add(key); add.textContent = say("saved"); window.dispatchEvent(new CustomEvent("lt:vocab", { detail: r.vocab })); }
    else add.disabled = false;
  };
  body.appendChild(add);
  card.append(close, head, body);
  card.classList.remove("hidden");
  placeCard(anchor);
  request("expr:view", { id: exp.id }).catch(() => {});
}

// ---------------------------------------------------------------- the word card
const card = el("div", "word-card hidden");
card.setAttribute("role", "dialog");
card.addEventListener("click", e => e.stopPropagation());
card.addEventListener("pointerdown", e => e.stopPropagation());
let cardFor = null;
const savedWords = new Set(); // "word|meaning" saved this session (the server dedupes too)

function closeCard() {
  card.classList.add("hidden");
  cardFor?.classList.remove("w-active");
  cardFor = null;
}

function placeCard(anchor) {
  const r = anchor.getBoundingClientRect();
  const W = window.innerWidth, H = window.innerHeight;
  const cw = card.offsetWidth || 260, ch = card.offsetHeight || 160;
  let x = r.left + r.width / 2 - cw / 2;
  x = Math.max(8, Math.min(W - cw - 8, x));
  let y = r.bottom + 8;
  if (y + ch > H - 8) y = Math.max(8, r.top - ch - 8);
  card.style.left = `${x}px`;
  card.style.top = `${y}px`;
}

async function openCard(anchor, word, ctx) {
  if (!card.isConnected) document.body.appendChild(card);
  cardFor?.classList.remove("w-active");
  cardFor = anchor;
  anchor.classList.add("w-active");
  card.innerHTML = "";
  const close = el("button", "wc-close", "✕");
  close.type = "button";
  close.onclick = closeCard;
  const head = el("div", "wc-word");
  head.appendChild(el("span", "", word));
  if (canSpeak(ctx.lang)) {
    const hear = el("button", "voice-btn", "🔊");
    hear.type = "button";
    hear.onclick = () => speakAloud(word, ctx.lang, ctx.npcId || "narrator", { slow: true });
    head.appendChild(hear);
  }
  const body = el("div", "wc-body", say("lookingUp"));
  card.append(close, head, body);
  card.classList.remove("hidden");
  placeCard(anchor);

  let res;
  try { res = await request("word:lookup", { word, sentence: ctx.sentence, source: ctx.source, place: ctx.place }); } catch { res = null; }
  if (cardFor !== anchor) return; // another word was tapped meanwhile
  body.innerHTML = "";
  if (!res?.ok) {
    body.textContent = say(res?.error === "offline" ? "offline" : res?.error === "rate" ? "rate" : "failed");
    placeCard(anchor);
    return;
  }
  const w = res.word;
  if (w.headword && w.headword !== word) head.appendChild(el("span", "wc-head", `→ ${w.headword}`));
  if (w.reading) body.appendChild(el("div", "wc-reading", w.reading));
  const meaning = el("div", "wc-meaning", w.meaning);
  if (w.pos) meaning.appendChild(el("span", "wc-pos", w.pos));
  body.appendChild(meaning);
  if (w.note) body.appendChild(el("div", "wc-note", w.note));
  const key = `${w.headword || w.word}|${w.meaning}`;
  const add = el("button", "btn-small wc-add", savedWords.has(key) ? say("saved") : say("add"));
  add.type = "button";
  add.disabled = savedWords.has(key);
  add.onclick = async () => {
    add.disabled = true;
    const r = await request("vocab:add", { word: { ...w, sentence: ctx.sentence, source: ctx.source, place: ctx.place, who: ctx.who } }).catch(() => null);
    if (r?.ok) { savedWords.add(key); add.textContent = say("saved"); window.dispatchEvent(new CustomEvent("lt:vocab", { detail: r.vocab })); }
    else add.disabled = false;
  };
  body.appendChild(add);
  placeCard(anchor);
}

document.addEventListener("click", e => { if (cardFor && !card.contains(e.target)) closeCard(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && cardFor) { e.stopPropagation(); closeCard(); } }, true);
window.addEventListener("resize", closeCard);

// ---------------------------------------------------------------- whole-line translation
/**
 * A 🌐 button for one line. The translation appears in `slot` (an element you place under the line).
 * ctx: { source, npcId, known } — `known`: a translation we already have (signs), so no server call.
 */
export function translateButton(text, ctx, slot) {
  const btn = el("button", "voice-btn trans-btn", "🌐");
  btn.type = "button";
  btn.title = say("translate");
  let asked = false, shown = false;
  btn.onclick = async e => {
    e.stopPropagation();
    closeCard();
    if (shown) { slot.classList.toggle("hidden"); return; }
    // Intermediate and advanced players are asked to try guessing first (once per line).
    if ((profile?.level || 1) > 1 && !asked) {
      asked = true;
      slot.innerHTML = "";
      slot.classList.remove("hidden");
      const ask = el("div", "guess-box");
      ask.append(el("b", "", say("guessTitle")), el("div", "", say("guessText", { n: BONUS })));
      const row = el("div", "guess-actions");
      const show = el("button", "btn-small", say("showAnyway"));
      const guess = el("button", "btn-small", say("illGuess"));
      show.type = guess.type = "button";
      show.onclick = ev => { ev.stopPropagation(); reveal(true); };
      guess.onclick = ev => {
        ev.stopPropagation();
        slot.classList.add("hidden");
        request("line:guess", { source: ctx.source }).catch(() => {});
      };
      row.append(show, guess);
      ask.appendChild(row);
      slot.appendChild(ask);
      return;
    }
    reveal(asked);
  };
  async function reveal(prompted) {
    slot.innerHTML = "";
    slot.classList.remove("hidden");
    const out = el("div", "line-trans", say("translating"));
    slot.appendChild(out);
    let res;
    try { res = await request("line:translate", { text, npcId: ctx.npcId, source: ctx.source, prompted }); } catch { res = null; }
    if (ctx.known && (!res?.ok)) res = { ok: true, translation: ctx.known }; // signs: we know it already
    if (res?.ok) {
      out.textContent = ctx.known || res.translation;
      shown = true;
      btn.classList.add("on");
    } else {
      out.textContent = say(res?.error === "offline" ? "offline" : res?.error === "rate" ? "rate" : "failed");
    }
  }
  return btn;
}

export const wordsText = say;

// ---------------------------------------------------------------- signs around town
const signCard = el("div", "sign-card hidden");
signCard.addEventListener("click", e => e.stopPropagation());
let signOpenedAt = 0;
const closeSign = () => signCard.classList.add("hidden");

/** A sign was tapped: show it in the language you're learning, word by word, with 🌐 for the whole thing. */
export function openSign(text, { place } = {}) {
  if (!signCard.isConnected) document.body.appendChild(signCard);
  const lang = profile?.target || "en", native = profile?.native || "en";
  const line = text[lang] ?? text.en;
  signCard.innerHTML = "";
  const close = el("button", "wc-close", "✕");
  close.type = "button";
  close.onclick = closeSign;
  const words = el("div", "sign-words");
  // a culture-specific place's own sign: the original (e.g. Spanish) above, tappable in its language; your reading below
  if (text.original) {
    const orig = el("div", "sign-original");
    orig.appendChild(wordify(text.original, { source: "sign", place, lang: text.originalLang || lang }));
    words.appendChild(orig);
  }
  if (!text.original || lang !== text.originalLang) words.appendChild(wordify(line, { source: "sign", place, lang }));
  const slot = el("div", "line-slot hidden");
  const row = el("div", "sign-row");
  row.append(el("span", "sign-hint", say("signTap")), translateButton(line, { source: "sign", known: text[native] ?? text.en }, slot));
  signCard.append(close, words, row, slot);
  signCard.classList.remove("hidden");
  signOpenedAt = performance.now();
}
document.addEventListener("click", e => {
  if (!signCard.classList.contains("hidden") && !signCard.contains(e.target) && performance.now() - signOpenedAt > 400) closeSign();
});
document.addEventListener("keydown", e => { if (e.key === "Escape") closeSign(); });
