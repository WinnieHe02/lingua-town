// Co-op tasks in the browser: invites, the co-op panel (my half of the info), co-op chat,
// answering, and a gentle nudge when a message isn't in this round's language.
import { request, socket } from "../net.js";
import { t, langName, loc } from "../i18n.js";
import { detectLang } from "../lang.js";
import { showToast, renderState } from "./hud.js";
import { sendWithGuidelines } from "./guidelines.js";

const $ = id => document.getElementById(id);
let current = null;      // latest coop:state
let pendingInvite = null;
let hooks = { showBubble: () => {}, myId: () => null };

export const coopActive = () => current !== null;

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function log(node) {
  const box = $("coop-log");
  box.appendChild(node);
  box.scrollTop = box.scrollHeight;
}
const note = (text, cls = "") => log(el("div", `chat-note ${cls}`, text));

// ------------------------------------------------------------------ inviting
export async function inviteToCoop(target) {
  try {
    const res = await sendWithGuidelines("coop:invite", { id: target.id });
    if (res.error === "minor" || res.error === "age") return;
    if (res.ok) showToast(t("coopInviteSent", { name: target.name }));
    else showToast(t({ far: "coopTooFar", blocked: "coopBlocked", busy: "coopBusy", pending: "coopPending", "partner age": "partnerAge" }[res.error] || "errServer", { name: target.name }));
  } catch {
    showToast(t("errServer"));
  }
}

function showInvite(inv) {
  pendingInvite = inv;
  $("invite-text").textContent = t("coopInvited", { name: inv.from.name, title: loc(inv.title) });
  $("invite-card").classList.remove("hidden");
  clearTimeout(showInvite.timer);
  showInvite.timer = setTimeout(hideInvite, 30_000);
}

function hideInvite() {
  pendingInvite = null;
  $("invite-card").classList.add("hidden");
}

async function respond(accept) {
  if (!pendingInvite) return;
  const { inviteId } = pendingInvite;
  hideInvite();
  try {
    const res = await (accept ? sendWithGuidelines : request)("coop:respond", { inviteId, accept });
    if (res.error === "minor" || res.error === "age") return;
    if (!res.ok) showToast(t("coopExpired"));
  } catch {
    showToast(t("errServer"));
  }
}

// ------------------------------------------------------------------ panel
function render(state) {
  const firstOpen = !current || current.id !== state.id;
  current = state;
  $("coop").classList.remove("hidden");
  $("coop-title").textContent = `🤝 ${state.title} · ${t("coopRound", { n: state.round, total: state.rounds })}`;
  $("coop-lang").textContent = t("coopSpeak", { lang: langName(state.lang) });
  $("coop-partner").textContent = t("coopWith", { name: state.partner.name });
  $("coop-task").textContent = state.task;
  $("coop-card-title").textContent = state.card.title;
  const lines = $("coop-card-lines");
  lines.innerHTML = "";
  for (const line of state.card.lines) lines.appendChild(el("li", "", line));

  const answer = $("coop-answer");
  answer.innerHTML = "";
  if (state.options) {
    answer.appendChild(el("div", "coop-question", state.question));
    state.options.forEach((opt, i) => {
      const b = el("button", "btn-small coop-option", opt);
      b.onclick = () => submitAnswer(i, b);
      answer.appendChild(b);
    });
  } else {
    answer.appendChild(el("div", "muted", t("coopHelperWait", { name: state.partner.name })));
  }
  $("coop-input").placeholder = t("coopInputPlaceholder", { lang: langName(state.lang) });
  $("coop-foot").classList.remove("hidden");
  if (firstOpen) {
    hooks.onStart?.(); // e.g. close an open NPC conversation
    $("coop-log").innerHTML = "";
    note(t("coopStarted", { name: state.partner.name }));
  } else {
    note(t("coopNextRound", { n: state.round, lang: langName(state.lang) }), "success");
  }
}

async function submitAnswer(i, button) {
  for (const b of document.querySelectorAll(".coop-option")) b.disabled = true;
  try {
    const res = await request("coop:answer", { choice: i });
    if (res.state) renderState(res.state);
    // Both of you must talk in this round's language before an answer counts.
    if (res.error === "talk first") { note(`💬 ${t("coopTalkFirst", { lang: langName(res.lang) })}`, "nudge"); return; }
    if (!res.correct) button.classList.add("wrong");
  } catch {
    showToast(t("errServer"));
  } finally {
    for (const b of document.querySelectorAll(".coop-option")) if (!b.classList.contains("wrong")) b.disabled = false;
  }
}

async function send() {
  if (!current) return;
  const input = $("coop-input");
  const text = input.value.trim();
  if (!text) return;
  input.value = "";
  const lang = current.lang;
  try {
    const res = await sendWithGuidelines("coop:say", { text });
    if (res.error === "language") {
      // Not sent: this round is played in one language.
      input.value = text;
      note(`🌐 ${t("coopWrongLang", { lang: langName(res.lang) })}`, "nudge");
      return;
    }
    if (!res.ok) return;
    // Gentle nudge: only for the sender, never blocking, no grammar checking.
    const written = detectLang(text);
    if (written && written !== lang) note(`💡 ${t("coopNudge", { lang: langName(lang) })}`, "nudge");
  } catch {
    showToast(t("errServer"));
  }
}

function close() {
  current = null;
  $("coop").classList.add("hidden");
  document.activeElement?.blur();
}

async function leave() {
  if (current) await request("coop:leave", {}).catch(() => {});
  close();
}

// ------------------------------------------------------------------ wiring
export function initCoopUI(h) {
  hooks = { ...hooks, ...h };
  $("coop-send").textContent = t("send");
  $("coop-leave").textContent = t("coopLeave");
  $("invite-accept").textContent = t("coopAccept");
  $("invite-decline").textContent = t("coopDecline");
}

socket.on("coop:invited", showInvite);
socket.on("coop:declined", ({ reason, name }) =>
  showToast(reason === "timeout" ? t("coopNoAnswer") : t("coopDeclined", { name })));
socket.on("coop:state", render);
socket.on("coop:message", msg => {
  const mine = msg.from === hooks.myId();
  const line = el("div", `bubble ${mine ? "player" : "npc"}`, msg.text);
  log(line);
  hooks.showBubble(msg.from, msg.text);
});
socket.on("coop:feedback", ({ correct, by }) => {
  if (correct) note(`✓ ${t("coopCorrect", { name: by })}`, "success");
  else note(t("coopWrong", { name: by }), "warn");
});
socket.on("coop:done", async ({ coins, perfect }) => {
  note(`🎉 ${t("coopDone")} ${perfect ? t("coopPerfect") : ""}`, "success");
  note(`🪙 ${t("reward", { n: coins })}`, "reward-note");
  $("coop-answer").innerHTML = "";
  $("coop-foot").classList.add("hidden");
  current = null; // the panel stays open to read; closing it is just a close
  showToast(`🤝 ${t("coopDone")} +${coins} 🪙`, 4500);
  try {
    const res = await request("tasks:get", {});
    if (res.ok) renderState(res.state);
  } catch { /* the HUD refreshes on the next update */ }
});
socket.on("coop:ended", ({ reason }) => {
  if (!current) return;
  const why = { left: "coopEndedLeft", disconnected: "coopEndedLeft", blocked: "coopEndedLeft" }[reason?.reason] || "coopEndedLeft";
  showToast(t(why, { name: reason?.name || "" }));
  close();
});

$("coop-send").addEventListener("click", send);
$("coop-input").addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); send(); }
});
$("coop-leave").addEventListener("click", leave);
$("coop-close").addEventListener("click", () => (current ? leave() : close()));
$("invite-accept").addEventListener("click", () => respond(true));
$("invite-decline").addEventListener("click", () => respond(false));
