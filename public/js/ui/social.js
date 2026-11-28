// Proximity chat box, other players' info card, and mute / block.
// Mute is local to this browser; block is saved on the server (neither of you sees the other's chat).
import { request, socket } from "../net.js";
import { t, badgeLine } from "../i18n.js";
import { STORAGE_KEY } from "./onboarding.js";
import { showToast } from "./hud.js";
import { inviteToCoop } from "./coop.js";
import { sendWithGuidelines } from "./guidelines.js";
import { startChat } from "./dm.js";
import { DM } from "./dmText.js";
import { loc } from "../i18n.js";

const $ = id => document.getElementById(id);
const MUTE_KEY = `${STORAGE_KEY}.muted`;

export const muted = new Set(JSON.parse(localStorage.getItem(MUTE_KEY) || "[]"));
export const blocked = new Set();
const listeners = new Set();

/** Hidden = muted or blocked: their chat bubbles and messages aren't shown. */
export const isHidden = id => muted.has(id) || blocked.has(id);
export function onSocialChange(fn) { listeners.add(fn); }
const changed = () => listeners.forEach(fn => fn());

export function setBlockedList(ids) {
  blocked.clear();
  for (const id of ids || []) blocked.add(id);
  changed();
}

// ------------------------------------------------------------------ chat box
let nearbyCount = 0;
let partnerNames = [];

function addLine(msg, mine) {
  const log = $("chat-messages");
  const line = document.createElement("div");
  line.className = `chat-line${mine ? " mine" : ""}`;
  const name = document.createElement("b");
  name.textContent = `${msg.name}: `;
  line.append(name, document.createTextNode(msg.text));
  if (mine && msg.heardBy === 0) {
    const note = document.createElement("span");
    note.className = "chat-unheard";
    note.textContent = ` (${t("nobodyHeard")})`;
    line.appendChild(note);
  }
  log.appendChild(line);
  while (log.children.length > 40) log.firstChild.remove();
  log.scrollTop = log.scrollHeight;
}

export function initChat({ myId, onMessage }) {
  $("chat-input-town").placeholder = t("chatPlaceholder");
  $("chat-box").classList.remove("hidden");
  renderNearby();

  socket.off("chat:message");
  socket.on("chat:message", msg => {
    const mine = msg.from === myId();
    if (!mine && isHidden(msg.from)) return;
    addLine(msg, mine);
    onMessage(msg);
  });

  const input = $("chat-input-town");
  input.onkeydown = async e => {
    if (e.key === "Escape") { input.blur(); return; }
    if (e.key !== "Enter" || e.isComposing) return;
    e.preventDefault();
    const text = input.value.trim();
    if (!text) { input.blur(); return; }
    input.value = "";
    try {
      const res = await sendWithGuidelines("chat:send", { text });
      if (!res.ok && res.error === "slow down") showToast(t("chatSlow"));
      if (!res.ok && res.error === "guidelines") input.value = text; // they cancelled: keep what they wrote
    } catch {
      showToast(t("errServer"));
    }
  };
}

export function focusChat() {
  $("chat-input-town").focus();
}

/** Called by the scene with what's around the player, to show "N people can hear you". */
export function setNearby(count, partners) {
  const names = partners.join(", ");
  if (count === nearbyCount && names === partnerNames.join(", ")) return;
  nearbyCount = count;
  partnerNames = partners;
  renderNearby();
}

function renderNearby() {
  $("chat-nearby").textContent = nearbyCount ? t("nearby", { n: nearbyCount }) : t("nobodyNearby");
  $("chat-partner").textContent = partnerNames.length ? `🤝 ${t("partnerNearby", { names: partnerNames.join(", ") })}` : "";
}

// ------------------------------------------------------------------ player card
let cardFor = null;
const cardHooks = new Set();
/** Other modules can add to the player card (friends, guides, reports). */
export function onCardOpen(fn) { cardHooks.add(fn); }
export const cardTarget = () => cardFor;

export function openPlayerCard(info, { isPartner }) {
  cardFor = info;
  $("pc-name").textContent = info.name;
  $("pc-badges").textContent = badgeLine(info);
  $("pc-home").textContent = info.home ? t("homeCard", { unit: info.home.unit }) : "";
  $("pc-partner").textContent = isPartner ? `🤝 ${t("partnerExplain")}` : "";
  $("pc-chat").textContent = loc(DM.chat);
  $("pc-coop").textContent = loc(DM.coop);
  $("pc-coop").title = t("coopInvite");
  renderCardButtons();
  cardHooks.forEach(fn => fn(info));
  $("player-card").classList.remove("hidden");
}

function renderCardButtons() {
  if (!cardFor) return;
  $("pc-mute").textContent = muted.has(cardFor.id) ? t("unmute") : t("mute");
  $("pc-block").textContent = blocked.has(cardFor.id) ? t("unblock") : t("block");
}

export function closePlayerCard() {
  cardFor = null;
  $("player-card").classList.add("hidden");
}

$("pc-close").onclick = closePlayerCard;
$("pc-chat").onclick = () => {
  if (!cardFor) return;
  const target = cardFor;
  closePlayerCard();
  startChat(target);
};
$("pc-coop").onclick = () => {
  if (!cardFor) return;
  inviteToCoop(cardFor);
  closePlayerCard();
};
$("pc-mute").onclick = () => {
  if (!cardFor) return;
  if (muted.has(cardFor.id)) muted.delete(cardFor.id); else muted.add(cardFor.id);
  localStorage.setItem(MUTE_KEY, JSON.stringify([...muted]));
  showToast(muted.has(cardFor.id) ? t("mutedToast", { name: cardFor.name }) : t("unmutedToast", { name: cardFor.name }));
  renderCardButtons();
  changed();
};
$("pc-block").onclick = async () => {
  if (!cardFor) return;
  const target = cardFor;
  const block = !blocked.has(target.id);
  try {
    const res = await request("player:block", { id: target.id, blocked: block });
    if (!res.ok) throw new Error(res.error);
    setBlockedList(res.blocked);
    showToast(block ? t("blockedToast", { name: target.name }) : t("unblockedToast", { name: target.name }));
  } catch {
    showToast(t("errServer"));
  }
  renderCardButtons();
};
