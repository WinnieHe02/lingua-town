// Badges in the browser: the celebration pop-up when you earn one, the 🏅 Badges tab in your
// profile (earned ones with their date and story, locked ones as silhouettes with a hint, and which
// one shows on your name tag), another player's badge when you tap it, and town-wide news.
import { request, socket } from "../net.js";
import { loc, getUiLang } from "../i18n.js";
import { renderState } from "./hud.js";
import { BADGES, badgeById } from "/shared/badges.js";
import { wt } from "./wayText.js";

const $ = id => document.getElementById(id);

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

// ---------------------------------------------------------------- the badge art
/** A round medal with ribbons and the badge's emoji; locked badges are a grey silhouette with "?". */
export function badgeCanvas(id, size = 72, { locked = false } = {}) {
  const b = badgeById(id);
  const dpr = window.devicePixelRatio || 1;
  const c = document.createElement("canvas");
  c.width = c.height = Math.round(size * dpr);
  c.style.width = c.style.height = `${size}px`;
  c.className = "badge-art";
  const g = c.getContext("2d");
  g.scale(dpr, dpr);
  const r = size * 0.34, cx = size / 2, cy = size * 0.42;
  const [c1, c2] = locked ? ["#cfcbd8", "#a9a4b8"] : b?.colors || ["#ffd166", "#f4a259"];
  // ribbons
  g.fillStyle = locked ? "#bdb8c9" : c2;
  for (const dir of [-1, 1]) {
    g.beginPath();
    g.moveTo(cx + dir * r * 0.25, cy + r * 0.6);
    g.lineTo(cx + dir * r * 0.85, size * 0.97);
    g.lineTo(cx + dir * r * 0.5, size * 0.88);
    g.lineTo(cx + dir * r * 0.2, size * 0.98);
    g.lineTo(cx - dir * r * 0.1, cy + r * 0.6);
    g.closePath(); g.fill();
  }
  // the medal
  const grad = g.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r);
  grad.addColorStop(0, "#fff8e0"); grad.addColorStop(0.35, c1); grad.addColorStop(1, c2);
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = grad; g.fill();
  g.lineWidth = Math.max(2, size * 0.04); g.strokeStyle = locked ? "#8f8aa0" : "rgba(90,60,20,.55)"; g.stroke();
  g.beginPath(); g.arc(cx, cy, r * 0.78, 0, Math.PI * 2); g.lineWidth = 1.2; g.strokeStyle = "rgba(255,255,255,.7)"; g.stroke();
  g.textAlign = "center"; g.textBaseline = "middle";
  if (locked) { g.fillStyle = "#6f6a80"; g.font = `900 ${r}px Nunito, system-ui, sans-serif`; g.fillText("?", cx, cy + 1); }
  else { g.font = `${r * 1.05}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`; g.fillText(b?.emoji || "🏅", cx, cy + 1); }
  return c;
}

const fmtDate = at => (at ? new Date(at).toLocaleDateString(getUiLang() === "zh" ? "zh-CN" : getUiLang(), { year: "numeric", month: "short", day: "numeric" }) : "");

// ---------------------------------------------------------------- the pop-up
const queue = [];
let showing = false;

function pop() {
  if (showing || !queue.length) return;
  showing = true;
  const id = queue.shift();
  const b = badgeById(id);
  const box = $("badge-pop-body");
  box.replaceChildren();
  const art = badgeCanvas(id, 120);
  art.classList.add("badge-pop-art");
  const shine = el("div", "badge-pop-shine");
  const head = el("div", "badge-pop-head", wt("newBadge"));
  const name = el("h2", "", loc(b.name));
  const story = el("p", "badge-pop-story", loc(b.story));
  const show = el("button", "btn-small", wt("showIt"));
  show.type = "button";
  show.onclick = async () => { await setShown(id); close(); };
  const ok = el("button", "btn-primary", wt("ok"));
  ok.type = "button";
  ok.onclick = close;
  const row = el("div", "badge-pop-actions");
  row.append(show, ok);
  box.append(shine, art, head, name, story, row);
  $("badge-pop").classList.remove("hidden");
  confetti();
  function close() { $("badge-pop").classList.add("hidden"); showing = false; setTimeout(pop, 300); }
}

function confetti() {
  const box = $("badge-pop-body");
  const colors = ["#ff8fa3", "#ffd166", "#7bd389", "#5ec8e5", "#c39bff"];
  for (let i = 0; i < 26; i++) {
    const c = el("i", "confetti");
    c.style.left = `${Math.random() * 100}%`;
    c.style.background = colors[i % colors.length];
    c.style.animationDelay = `${Math.random() * 0.4}s`;
    c.style.transform = `rotate(${Math.random() * 360}deg)`;
    box.appendChild(c);
    setTimeout(() => c.remove(), 2200);
  }
}

socket.on("badge:new", ({ id }) => {
  if (!badgeById(id)) return;
  queue.push(id);
  // (after the toast or message that came with it)
  setTimeout(pop, 1200);
});

async function setShown(id) {
  const res = await request("badge:show", { id }).catch(() => null);
  if (res?.ok) {
    const s = await request("tasks:get", {}).catch(() => null);
    if (s?.state) renderState(s.state); // our own name tag
  }
  return res;
}

// ---------------------------------------------------------------- the Badges tab (profile)
export async function renderBadgesTab(box) {
  box.replaceChildren(el("p", "muted small", wt("badgesNote")));
  const res = await request("badges:get", {}).catch(() => null);
  if (!res?.ok) return;
  const { earned, shown } = res.badges;
  const has = new Map(earned.map(e => [e.id, e.at]));
  const list = el("div", "badge-list");
  for (const b of [...BADGES].sort((a, z) => Number(has.has(z.id)) - Number(has.has(a.id)))) {
    const mine = has.has(b.id);
    const card = el("div", `badge-card${mine ? "" : " locked"}${shown === b.id ? " shown" : ""}`);
    const text = el("div", "badge-text");
    text.append(el("b", "", mine ? loc(b.name) : wt("locked")));
    if (mine) {
      text.append(el("div", "badge-date", wt("earnedOn", { date: fmtDate(has.get(b.id)) })), el("div", "badge-story", loc(b.story)));
      const btn = el("button", shown === b.id ? "btn-small accent" : "btn-small", shown === b.id ? wt("shown") : wt("showIt"));
      btn.type = "button";
      btn.disabled = shown === b.id;
      btn.onclick = async () => { await setShown(b.id); renderBadgesTab(box); };
      text.appendChild(btn);
    } else {
      text.append(el("div", "badge-story", loc(b.hint)));
    }
    card.append(badgeCanvas(b.id, 64, { locked: !mine }), text);
    list.appendChild(card);
  }
  box.appendChild(list);
  if (shown) {
    const none = el("button", "link-btn", wt("hideBadge"));
    none.type = "button";
    none.onclick = async () => { await setShown(""); renderBadgesTab(box); };
    box.appendChild(none);
  }
}

// ---------------------------------------------------------------- someone else's badge
export function showBadgeInfo(id, ownerName) {
  const b = badgeById(id);
  if (!b) return;
  const box = $("badge-pop-body");
  box.replaceChildren();
  const ok = el("button", "btn-primary", "OK");
  ok.type = "button";
  ok.onclick = () => $("badge-pop").classList.add("hidden");
  box.append(badgeCanvas(id, 96), el("div", "badge-pop-head", wt("badgeOf", { name: ownerName })), el("h2", "", loc(b.name)), el("p", "badge-pop-story", loc(b.story)), ok);
  $("badge-pop").classList.remove("hidden");
}
$("badge-pop").addEventListener("click", e => { if (e.target.id === "badge-pop" && !showing) $("badge-pop").classList.add("hidden"); });

// ---------------------------------------------------------------- town news
socket.on("town:news", ({ kind, name, with: helpers }) => {
  const text = kind === "catHome"
    ? (helpers?.length ? wt("catHomeTeam", { name, with: helpers.join(", ") }) : wt("catHome", { name }))
    : null;
  if (!text) return;
  const bar = $("town-news");
  bar.textContent = text;
  bar.classList.remove("hidden", "show");
  void bar.offsetWidth;
  bar.classList.add("show");
  clearTimeout(bar.timer);
  bar.timer = setTimeout(() => bar.classList.add("hidden"), 9000);
});
