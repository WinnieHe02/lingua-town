// The closet: a little dressing room. A big preview of your avatar, category tabs and a grid of
// clothes. Free basics and bought items can be worn; shop items you don't own yet are shown
// locked, with their name in your target language so you know what to ask the shop assistant for.
import { request } from "../net.js";
import { t, loc, langName } from "../i18n.js";
import {
  ITEMS, HAIRS, SKINS, HAIR_COLORS, DEFAULT_WEAR, OPTIONAL_SLOTS, itemLabel,
} from "/shared/items.js";
import { avatarSpec, drawAvatar, drawItemIcon, drawHairIcon, AV_W } from "../avatar.js";
import { renderState, showToast, onState } from "./hud.js";

const $ = id => document.getElementById(id);
const TABS = ["hair", "hat", "face", "neck", "top", "bottom", "shoes"];
// Which item (and colour) represents each tab on its button.
const TAB_ICON = {
  hat: ["cap", "red"], face: ["sunglasses", "black"], neck: ["scarf", "red"],
  top: ["tee", "pink"], bottom: ["skirt", "pink"], shoes: ["sneakers", "red"],
};

let profile = null;
let state = null;       // latest player state from the server
let look = {};          // what the preview shows (may be ahead of the server for a moment)
let equipped = {};
let tab = "top";
let facingLeft = false;

export const closetOpen = () => !$("closet").classList.contains("hidden");

export function initCloset(p) {
  profile = p;
  $("hud-wardrobe").textContent = `👕 ${t("wardrobe")}`;
  $("closet-title").textContent = `👕 ${t("wardrobe")}`;
  $("closet-prev").title = $("closet-next").title = t("turnAround");
  if (closetOpen()) render();
}

onState(s => {
  state = s;
  look = { ...s.look };
  equipped = { ...s.equipped };
  if (closetOpen()) render();
});

// ------------------------------------------------------------------ drawing
function canvas(size, cls) {
  const c = document.createElement("canvas");
  c.width = c.height = size * 2; // crisp on high-DPI screens
  c.style.width = c.style.height = `${size}px`;
  if (cls) c.className = cls;
  return c;
}

function drawPreview() {
  const c = $("closet-avatar");
  const ctx = c.getContext("2d");
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, c.width, c.height);
  const s = c.width / AV_W;
  if (facingLeft) { ctx.translate(c.width, 0); ctx.scale(-s, s); } else ctx.scale(s, s);
  drawAvatar(ctx, avatarSpec(look, equipped));
  $("closet-coins").textContent = `🪙 ${state?.coins ?? 0}`;
}

// ------------------------------------------------------------------ helpers
const owns = (item, color) =>
  item.free || (state?.inventory || []).some(x => x.itemId === item.id && x.color === color);

function wornIn(slot) {
  return equipped[slot] || (OPTIONAL_SLOTS.includes(slot) ? null : DEFAULT_WEAR[slot]);
}

/** "red baseball cap" in a language. */
const itemName = (item, color, lang) => itemLabel(item, color, lang);

function note(text) { $("closet-note").textContent = text; }

// ------------------------------------------------------------------ rendering
function render() {
  drawPreview();
  renderTabs();
  renderSwatches();
  renderGrid();
}

function renderTabs() {
  const bar = $("closet-tabs");
  bar.innerHTML = "";
  for (const id of TABS) {
    const b = document.createElement("button");
    b.className = `closet-tab${id === tab ? " active" : ""}`;
    b.setAttribute("role", "tab");
    b.title = t("tabs")[id];
    const c = canvas(34);
    const ctx = c.getContext("2d");
    if (id === "hair") drawHairIcon(ctx, look, c.width, 4);
    else drawItemIcon(ctx, TAB_ICON[id][0], TAB_ICON[id][1], c.width, 6);
    const label = document.createElement("span");
    label.textContent = t("tabs")[id];
    b.append(c, label);
    b.onclick = () => { tab = id; note(t("closetTip")); render(); };
    bar.appendChild(b);
  }
}

function swatchRow(label, entries, current, onPick) {
  const row = document.createElement("div");
  row.className = "swatch-row";
  const l = document.createElement("span");
  l.textContent = label;
  row.appendChild(l);
  for (const [id, hex] of entries) {
    const b = document.createElement("button");
    b.className = `closet-swatch${id === current ? " active" : ""}`;
    b.style.background = hex;
    b.setAttribute("aria-label", id);
    b.onclick = () => onPick(id);
    row.appendChild(b);
  }
  return row;
}

function renderSwatches() {
  const box = $("closet-swatches");
  box.innerHTML = "";
  if (tab !== "hair") return;
  box.append(
    swatchRow(t("skinLabel"), Object.entries(SKINS), look.skin, id => setLook({ skin: id })),
    swatchRow(t("hairColorLabel"), Object.entries(HAIR_COLORS), look.hairColor, id => setLook({ hairColor: id })),
  );
}

function card({ draw, active, locked, badge, onClick, onHover }) {
  const b = document.createElement("button");
  b.className = `closet-item${active ? " worn" : ""}${locked ? " locked" : ""}`;
  const c = canvas(72);
  draw(c.getContext("2d"), c.width);
  b.appendChild(c);
  if (badge) {
    const s = document.createElement("span");
    s.className = "ci-badge";
    s.textContent = badge;
    b.appendChild(s);
  }
  if (active) {
    const s = document.createElement("span");
    s.className = "ci-check";
    s.textContent = "✓";
    b.appendChild(s);
  }
  b.onclick = onClick;
  b.onmouseenter = b.onfocus = onHover;
  return b;
}

function renderGrid() {
  const grid = $("closet-grid");
  grid.innerHTML = "";
  if (tab === "hair") {
    for (const hair of HAIRS) {
      grid.appendChild(card({
        draw: (ctx, size) => drawHairIcon(ctx, { ...look, hair }, size, 10),
        active: look.hair === hair,
        onClick: () => setLook({ hair }),
      }));
    }
    return;
  }

  const slot = tab;
  const worn = wornIn(slot);
  if (OPTIONAL_SLOTS.includes(slot)) {
    grid.appendChild(card({
      draw: (ctx, size) => {
        ctx.font = `${size * 0.42}px system-ui`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("🚫", size / 2, size / 2);
      },
      active: !worn,
      onClick: () => takeOff(slot),
      onHover: () => note(t("takeOffAll")),
    }));
  }

  const cards = [];
  for (const item of ITEMS.filter(i => i.slot === slot)) {
    for (const color of Object.keys(item.colors)) {
      const has = owns(item, color);
      if (item.special && !has) continue; // earned items (like the First Week jacket) appear once you have them
      const active = worn?.itemId === item.id && worn?.color === color;
      const native = itemName(item, color, profile.native);
      const target = itemName(item, color, profile.target);
      cards.push({
        has,
        el: card({
          draw: (ctx, size) => drawItemIcon(ctx, item.id, color, size, 12),
          active,
          locked: !has,
          badge: has ? null : `🔒 ${item.price}`,
          onClick: () => (has
            ? (active && OPTIONAL_SLOTS.includes(slot) ? takeOff(slot) : wear(item, color))
            : note(t("lockedHint", { price: item.price, lang: langName(profile.target), word: target }))),
          // Names in both languages: a little vocabulary review.
          onHover: () => note(has ? `${native} · ${target}` : t("lockedHint", { price: item.price, lang: langName(profile.target), word: target })),
        }),
      });
    }
  }
  // Things you can wear first, then the shop's items.
  for (const c of [...cards.filter(c => c.has), ...cards.filter(c => !c.has)]) grid.appendChild(c.el);
}

// ------------------------------------------------------------------ changes (shown at once, then saved)
// Every tap is sent at once (the server handles them in order); only the newest reply updates the screen.
let saveSeq = 0;
async function save(event, payload, rollback) {
  const seq = ++saveSeq;
  try {
    const res = await request(event, payload);
    if (!res.ok || !res.state) throw new Error(res.error);
    if (seq === saveSeq) renderState(res.state);
  } catch {
    rollback();
    showToast(t("errServer"));
    render();
  }
}

function wear(item, color) {
  const before = { ...equipped };
  equipped = { ...equipped, [item.slot]: { itemId: item.id, color } };
  note(`${itemName(item, color, profile.native)} · ${itemName(item, color, profile.target)}`);
  render();
  save("outfit:set", { itemId: item.id, color, wear: true }, () => { equipped = before; });
}

function takeOff(slot) {
  const current = equipped[slot];
  if (!current) return;
  const before = { ...equipped };
  delete equipped[slot];
  render();
  save("outfit:set", { itemId: current.itemId, color: current.color, wear: false }, () => { equipped = before; });
}

function setLook(change) {
  const before = { ...look };
  look = { ...look, ...change };
  render();
  save("look:set", look, () => { look = before; });
}

// ------------------------------------------------------------------ open / close
function open() {
  if (!state) return;
  $("closet").classList.remove("hidden");
  note(t("closetTip"));
  render();
}
function close() {
  $("closet").classList.add("hidden");
}

$("hud-wardrobe").addEventListener("click", () => {
  $("hud-wardrobe").blur();
  if (closetOpen()) close(); else open();
});
$("closet-close").addEventListener("click", close);
$("closet").addEventListener("click", e => { if (e.target.id === "closet") close(); });
for (const id of ["closet-prev", "closet-next"]) {
  $(id).addEventListener("click", () => { facingLeft = !facingLeft; drawPreview(); });
}
document.addEventListener("keydown", e => { if (e.key === "Escape" && closetOpen()) close(); });
