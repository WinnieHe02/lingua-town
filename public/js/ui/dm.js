// A direct chat with one other player: opened from their player card ("💬 Chat"), shown in a
// panel that says who you're talking to, with a clear ✕ (Esc works too). When either of you
// leaves, goes offline or the connection drops, the panel says the chat has ended and stops
// taking messages. Muted and blocked players can't start one with you.
import { request, socket } from "../net.js";
import { t, loc } from "../i18n.js";
import { showToast } from "./hud.js";
import { sendWithGuidelines } from "./guidelines.js";
import { isHidden } from "./social.js";
import { DM } from "./dmText.js";

const $ = id => document.getElementById(id);
const say = (key, vars = {}) => Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), loc(DM[key]));

let chat = null;   // { id, with: { id, name }, ended }
let myId = () => null;

function line(cls, text, name) {
  const row = document.createElement("div");
  row.className = cls;
  if (name) {
    const b = document.createElement("b");
    b.textContent = `${name}: `;
    row.appendChild(b);
  }
  row.appendChild(document.createTextNode(text));
  const log = $("dm-log");
  log.appendChild(row);
  while (log.children.length > 80) log.firstChild.remove();
  log.scrollTop = log.scrollHeight;
}

function render() {
  if (!chat) return;
  $("dm-title").textContent = `💬 ${say("title", { name: chat.with.name })}`;
  $("dm-sub").textContent = chat.ended ? say("endedBadge") : say("sub");
  $("dm").classList.toggle("ended", Boolean(chat.ended));
  $("dm-close").textContent = chat.ended ? say("hide") : say("close");
  $("dm-ended").textContent = chat.ended || "";
  $("dm-ended").classList.toggle("hidden", !chat.ended);
  $("dm-foot").classList.toggle("hidden", Boolean(chat.ended));
  const hint = say("placeholder", { name: chat.with.name });
  $("dm-input").placeholder = document.body.classList.contains("touch") ? hint.replace(/\s*[（(][^()（）]*[)）]$/, "") : hint; // no keyboard on phones
  $("dm-send").textContent = say("send");
}

function show(c, firstLine) {
  chat = { ...c, ended: null };
  $("dm-log").innerHTML = "";
  line("chat-note", firstLine);
  render();
  $("dm").classList.remove("hidden");
}

function hide() {
  chat = null;
  $("dm").classList.add("hidden");
  $("dm-input").blur();
}

/** End it (if it's still going) and close the panel. */
function close() {
  if (chat && !chat.ended) request("dm:close", {}).catch(() => {});
  hide();
}

function ended(text) {
  if (!chat || chat.ended) return;
  chat.ended = text; // shown in the banner where the message box was
  render();
}

/** Start a chat with another player (from their card). */
export async function startChat(info) {
  let res;
  try { res = await sendWithGuidelines("dm:open", { id: info.id }); } catch { showToast(t("errServer")); return; }
  if (!res.ok) {
    const key = { busy: "errBusy", offline: "errOffline", blocked: "errBlocked" }[res.error];
    if (key) showToast(say(key, { name: info.name }), 5000);
    return;
  }
  if (chat?.id !== res.id) show(res, say("startedByMe", { name: res.with.name }));
  $("dm").classList.remove("hidden");
  $("dm-input").focus();
}

async function send() {
  if (!chat || chat.ended) return;
  const input = $("dm-input");
  const text = input.value.trim();
  if (!text) return;
  input.value = "";
  let res;
  try { res = await sendWithGuidelines("dm:say", { text }); } catch { res = { ok: false, error: "server" }; }
  if (res.ok) return;
  if (res.error === "slow down") showToast(t("chatSlow"));
  else if (res.error === "ended") ended(say("endedServer"));
  if (res.error !== "ended") input.value = text; // keep what they wrote
}

export function initDm(getMyId) {
  myId = getMyId;
}

socket.on("dm:started", c => {
  if (isHidden(c.with.id)) { request("dm:close", {}).catch(() => {}); return; } // muted: quietly decline
  show(c, say("startedByThem", { name: c.with.name }));
  showToast(say("newChat", { name: c.with.name }), 4000);
});
socket.on("dm:message", m => {
  if (!chat || m.id !== chat.id) return;
  const mine = m.from === myId();
  line(`chat-line${mine ? " mine" : ""}`, m.text, mine ? null : m.name);
});
socket.on("dm:ended", e => {
  if (!chat || e.id !== chat.id) return;
  if (e.reason === "you") { if (!chat.ended) hide(); return; } // ended in another tab
  ended(say(e.reason === "offline" ? "endedOffline" : "endedLeft", { name: chat.with.name }));
});
// The connection dropped (e.g. the server restarted): the chat is over.
socket.on("disconnect", () => ended(say("endedServer")));

$("dm-close").addEventListener("click", close);
$("dm-send").addEventListener("click", send);
$("dm-input").addEventListener("keydown", e => {
  e.stopPropagation(); // typing here never moves the player
  if (e.key === "Escape") { e.preventDefault(); close(); return; }
  if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); send(); }
});
document.addEventListener("keydown", e => {
  if (e.key !== "Escape" || $("dm").classList.contains("hidden")) return;
  if (!$("dialogue").classList.contains("hidden")) return; // Esc there closes the conversation scene
  close();
});
