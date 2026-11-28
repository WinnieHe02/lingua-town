// Names of people and places inside task text: tappable (they show the place on the town map),
// and the first time a text mentions someone you haven't met yet, it says who they are and where
// they work ("Mrs. Park, the building manager at Maple Apartments").
import { request } from "../net.js";
import { CHARACTERS } from "/shared/places.js";
import { TOWN_PLACES, personName, introOf, workplaceName } from "/shared/townNames.js";

let lang = "en";
let met = null; // Set of character ids you've talked to (null until loaded)
const listeners = new Set();

export async function initNames(profile) {
  lang = profile.native;
  await refreshMet();
}

/** Ask the server who you've met (the Town residents page uses the same list). */
export async function refreshMet() {
  const res = await request("residents:get", {}).catch(() => null);
  if (!res?.ok) return null;
  met = new Set(res.residents.filter(r => r.met).map(r => r.id));
  listeners.forEach(fn => fn());
  return res.residents;
}
/** You just started talking to someone. */
export function markMet(npcId) {
  if (!met || met.has(npcId)) return;
  met.add(npcId);
  listeners.forEach(fn => fn());
}
/** Be told when the "met" list changes (to redraw task text). */
export const onNamesChanged = fn => listeners.add(fn);

const PEOPLE = () => CHARACTERS.filter(c => c.person && c.id !== "fansign");
const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const isWordChar = ch => Boolean(ch) && /[\p{L}\p{N}]/u.test(ch) && !/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(ch);

/** Every name to look for in a text: [{ text, kind: "npc" | "place", id }], longest first. */
function terms() {
  const out = [];
  for (const c of PEOPLE()) out.push({ text: personName(c, lang), kind: "npc", id: c.id });
  for (const p of TOWN_PLACES) if (p.name?.[lang]) out.push({ text: p.name[lang], kind: "place", id: p.id });
  return out.filter(t => t.text && t.text.length >= 2).sort((a, b) => b.text.length - a.text.length);
}

/** The text as a fragment with tappable names (and an introduction for people you haven't met). */
export function linkify(text) {
  const frag = document.createDocumentFragment();
  if (!text) return frag;
  const list = terms();
  const re = new RegExp(list.map(t => escape(t.text)).join("|"), "g");
  const introduced = new Set();
  let last = 0;
  for (const m of text.matchAll(re)) {
    const before = text[m.index - 1], after = text[m.index + m[0].length];
    if (isWordChar(m[0][0]) && (isWordChar(before) || isWordChar(after))) continue; // "Max" inside "Maximum"
    const term = list.find(t => t.text === m[0]);
    frag.append(text.slice(last, m.index));
    let label = m[0];
    if (term.kind === "npc" && met && !met.has(term.id) && !introduced.has(term.id)) {
      introduced.add(term.id);
      const c = CHARACTERS.find(x => x.id === term.id);
      // (if the text already says where they work, just add their job)
      label = introOf(term.id, lang, { place: !text.includes(workplaceName(c, lang)) });
    }
    const a = document.createElement("button");
    a.type = "button";
    a.className = `name-link ${term.kind}`;
    a.textContent = label;
    a.onclick = e => { e.stopPropagation(); showOnMap(term.kind === "npc" ? { npc: term.id } : { place: term.id }); };
    frag.append(a);
    last = m.index + m[0].length;
  }
  frag.append(text.slice(last));
  return frag;
}

/** Fill an element with linkified text. */
export function setLinkedText(el, text) {
  el.replaceChildren(linkify(text));
}

/** Open the town map with a place or character highlighted (ui/townMap.js listens). */
export function showOnMap(what) {
  window.dispatchEvent(new CustomEvent("map:show", { detail: what }));
}
