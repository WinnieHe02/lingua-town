// Culture-tip cards from a place's config (places/<id>.js → cultureTips), in the player's own language:
// shown by a place's own logic (e.g. the drive-through on foot), or once on a first visit when a tip
// says `firstVisit: true`. Each one shown is noted for research (culture_tip).
import { request } from "../net.js";
import { loc } from "../i18n.js";
import { cultureTipsOf } from "/shared/places.js";

const T = {
  tipTitle: { en: "🌏 Culture tip", zh: "🌏 文化小贴士", ja: "🌏 カルチャーのヒント", ko: "🌏 문화 팁", es: "🌏 Nota cultural" },
  gotIt: { en: "Got it", zh: "知道了", ja: "わかった", ko: "알겠어요", es: "Entendido" },
};
const $ = id => document.getElementById(id);
const shown = new Set();

/** Show one tip as a card. once: only ever once in this browser. Returns true if it was shown. */
export function showTip(placeId, tipId, { once = false } = {}) {
  const tip = cultureTipsOf(placeId).find(t => t.id === tipId);
  const k = `linguaTown.tip.${placeId}.${tipId}`;
  if (!tip || shown.has(k) || (once && localStorage.getItem(k))) return false;
  shown.add(k);
  if (once) localStorage.setItem(k, "1");
  request("tip:shown", { place: placeId, id: tipId }).catch(() => {});
  document.querySelector(".tip-card")?.remove();
  const card = document.createElement("div");
  card.className = "tip-card";
  const head = document.createElement("div");
  head.className = "tip-head";
  head.textContent = loc(T.tipTitle);
  const title = document.createElement("b");
  title.textContent = loc(tip.title);
  const text = document.createElement("p");
  text.textContent = loc(tip.text);
  const ok = document.createElement("button");
  ok.className = "btn-small";
  ok.textContent = loc(T.gotIt);
  ok.onclick = () => card.remove();
  card.append(head, title, text, ok);
  ($("dialogue")?.classList.contains("hidden") ? document.body : $("dialogue")).appendChild(card);
  return true;
}

/** The first time you talk to someone at a place: its first-visit tip (if it has one). */
export function firstVisitTip(placeId) {
  const tip = cultureTipsOf(placeId).find(t => t.firstVisit);
  if (tip) showTip(placeId, tip.id, { once: true });
}
