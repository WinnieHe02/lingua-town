// "Lantern Fox Patrol" goods (shared/anime.js): drawing a can badge or an Ichiban Kuji prize, the 🎐 tab
// of the collection binder, and the reveal when a blind box, the artbook's bonus or a kuji gives you one.
// Trades (譲/求) are in trade.js.
import { onState } from "./hud.js";
import { GOODS, goodById, goodLabel, animeChar, KUJI_TIERS, ANIME_CHARS } from "/shared/anime.js";
import { MACHINES } from "/shared/gacha.js";
import { loc } from "../i18n.js";
import { gt } from "./goodsText.js";

const $ = id => document.getElementById(id);
let myGoods = []; // [{ uid, id }]
let lang = "en";
const listeners = new Set();
export const ownedGoods = () => myGoods;
export const onGoods = fn => listeners.add(fn);
export const setGoodsLang = l => { lang = l; };

/** A canvas with one good: a round can badge, or a kuji prize card (w × w). */
export function goodCanvas(goodId, w = 56) {
  const g0 = goodById(goodId);
  const c = document.createElement("canvas");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = w * dpr; c.height = w * dpr;
  c.style.width = `${w}px`; c.style.height = `${w}px`;
  const g = c.getContext("2d");
  g.scale(dpr, dpr);
  if (!g0) return c;
  const ch = animeChar(g0.char);
  const R = w / 2;
  g.textAlign = "center"; g.textBaseline = "middle";
  if (g0.type === "gacha") { // a capsule toy: the item on an open capsule, gold rim if it's the rare one
    g.beginPath(); g.arc(R, R, R - 1, 0, Math.PI * 2);
    const bg = g.createLinearGradient(0, 0, 0, w); bg.addColorStop(0, "#ffffff"); bg.addColorStop(1, g0.color);
    g.fillStyle = bg; g.fill();
    g.lineWidth = g0.rare ? 4 : 2; g.strokeStyle = g0.rare ? "#d4a017" : "#c9c3b8"; g.stroke();
    g.beginPath(); g.ellipse(R, w * 0.72, R * 0.62, R * 0.2, 0, 0, Math.PI * 2); g.fillStyle = "rgba(255,255,255,0.75)"; g.fill();
    g.font = `${Math.round(w * 0.46)}px system-ui`; g.fillText(g0.icon, R, R * 0.92);
    if (g0.rare) { g.font = `bold ${Math.round(w * 0.15)}px system-ui`; g.fillStyle = "#8a6a00"; g.fillText("★", w * 0.82, w * 0.2); }
    return c;
  }
  if (g0.type === "badge") {
    // the rim, then the face
    const rim = g0.secret ? ["#fff3b0", "#d4a017"] : g0.tokuten ? ["#dbe9ff", "#3d6bb3"] : ["#ffffff", "#c9c3b8"];
    const rg = g.createLinearGradient(0, 0, w, w); rg.addColorStop(0, rim[0]); rg.addColorStop(1, rim[1]);
    g.beginPath(); g.arc(R, R, R - 1, 0, Math.PI * 2); g.fillStyle = rg; g.fill();
    const face = g.createRadialGradient(R * 0.7, R * 0.6, R * 0.1, R, R, R * 0.9);
    face.addColorStop(0, "#ffffff");
    face.addColorStop(1, g0.secret ? "#f2c84b" : g0.design === "chibi" ? `${ch.color}88` : ch.color);
    g.beginPath(); g.arc(R, R, R * 0.86, 0, Math.PI * 2); g.fillStyle = face; g.fill();
    g.font = `${Math.round(w * (g0.design === "chibi" ? 0.36 : 0.48))}px system-ui`;
    g.fillText(ch.icon, R, R * (g0.design === "chibi" ? 0.95 : 1.02));
    if (g0.design === "chibi" || g0.secret) { // sparkles
      g.fillStyle = "#ffffff";
      for (const [x, y] of [[0.3, 0.3], [0.72, 0.36], [0.68, 0.74]]) { g.beginPath(); g.arc(w * x, w * y, w * 0.035, 0, Math.PI * 2); g.fill(); }
    }
    // the character's name on a ribbon
    g.font = `bold ${Math.round(w * 0.15)}px Nunito, 'Hiragino Sans', system-ui, sans-serif`;
    const label = g0.tokuten ? "特典" : g0.secret ? "SECRET" : ch.name.ja;
    const tw = g.measureText(label).width + w * 0.12;
    g.fillStyle = g0.secret ? "#8a6a00" : g0.tokuten ? "#3d6bb3" : "rgba(58,48,72,0.85)";
    g.beginPath(); g.roundRect(R - tw / 2, w * 0.7, tw, w * 0.19, w * 0.06); g.fill();
    g.fillStyle = "#ffffff"; g.fillText(label, R, w * 0.8);
    // a shine
    g.strokeStyle = "rgba(255,255,255,0.7)"; g.lineWidth = w * 0.04;
    g.beginPath(); g.arc(R, R, R * 0.74, Math.PI * 1.1, Math.PI * 1.4); g.stroke();
  } else { // an Ichiban Kuji prize: a card with its tier
    const t = KUJI_TIERS[g0.tier];
    g.beginPath(); g.roundRect(1, 1, w - 2, w - 2, w * 0.12);
    const bg = g.createLinearGradient(0, 0, 0, w); bg.addColorStop(0, "#fffbe8"); bg.addColorStop(1, g0.tier === "last" ? "#f2c84b" : `${ch.color}66`);
    g.fillStyle = bg; g.fill(); g.strokeStyle = g0.tier === "last" ? "#d4a017" : ch.color; g.lineWidth = 2; g.stroke();
    g.font = `${Math.round(w * 0.42)}px system-ui`;
    g.fillText(t.icon, R, R * 0.92);
    const tier = g0.tier === "last" ? "LAST" : `${g0.tier.toUpperCase()}賞`;
    g.font = `bold ${Math.round(w * 0.17)}px Nunito, 'Hiragino Sans', system-ui, sans-serif`;
    g.fillStyle = "#3a3048"; g.fillText(tier, R, w * 0.84);
  }
  return c;
}

/** The 🎐 tab of the collection binder: badges by character, then the kuji prizes. */
export function renderGoodsBinder(grid, countEl) {
  grid.replaceChildren();
  const distinct = new Set(myGoods.map(x => x.id)).size;
  countEl.textContent = myGoods.length ? gt("goodsCount", { n: distinct, total: GOODS.length }) : gt("goodsEmpty");
  const row = (title, goods) => {
    const r = document.createElement("div");
    r.className = "binder-row";
    const head = document.createElement("div");
    head.className = "binder-head";
    head.textContent = title;
    r.appendChild(head);
    for (const good of goods) {
      const k = myGoods.filter(x => x.id === good.id).length;
      const slot = document.createElement("div");
      slot.className = `binder-slot${good.type !== "kuji" ? " goods-slot" : ""}${k ? "" : " empty"}`;
      slot.title = goodLabel(good, lang);
      slot.appendChild(k ? goodCanvas(good.id, 52) : Object.assign(document.createElement("span"), { textContent: good.type === "gacha" ? (good.rare ? "★" : good.icon) : good.type === "kuji" ? (good.tier === "last" ? "LAST" : `${good.tier.toUpperCase()}賞`) : good.secret ? "？" : animeChar(good.char).name.ja }));
      if (k > 1) slot.appendChild(Object.assign(document.createElement("b"), { className: "binder-n", textContent: `×${k}` }));
      if (k) slot.onclick = () => revealGood(good.id, null, true);
      r.appendChild(slot);
    }
    grid.appendChild(r);
  };
  for (const ch of ANIME_CHARS) row(`${ch.icon} ${ch.name[lang] ?? ch.name.en}`, GOODS.filter(x => x.type === "badge" && x.char === ch.id));
  row(gt("kuji"), GOODS.filter(x => x.type === "kuji"));
  for (const m of MACHINES) row(`${m.icon} ${loc(m.name)}`, GOODS.filter(x => x.type === "gacha" && x.machine === m.id));
}

/** Show one good big. */
export function revealGood(goodId, text, quiet = false) {
  const box = $("card-reveal");
  box.replaceChildren();
  const c = goodCanvas(goodId, 150);
  c.className = "reveal-card";
  const cap = document.createElement("div");
  cap.className = "reveal-cap";
  cap.textContent = text || goodLabel(goodById(goodId), lang);
  box.append(c, cap);
  box.classList.remove("hidden");
  box.onclick = () => box.classList.add("hidden");
  if (!quiet) setTimeout(() => box.classList.add("hidden"), 4500);
}

/** Goods that just arrived (a blind box, the artbook's bonus, a kuji draw), one after another. */
export function gotGoods(goods) {
  goods.got.forEach((x, i) => setTimeout(() => {
    const good = goodById(x.id);
    const extra = good?.secret ? ` ${gt("secret")}` : x.id === "kuji-last" ? ` ${gt("last")}` : "";
    revealGood(x.id, `${gt("got", { good: goodLabel(good, lang) })}${extra}`);
  }, i * 4800));
}

onState(state => {
  if (!state?.goods) return;
  myGoods = state.goods;
  listeners.forEach(fn => fn(myGoods));
});
