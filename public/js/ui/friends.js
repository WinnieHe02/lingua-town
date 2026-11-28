// 👥 Friends: the friends panel (requests, who's online and where, "go to friend", guides on duty,
// recent co-op partners, your invite link, and the guide switch), extra buttons on the player card
// (add friend, thank a guide, report), and the town's shared daily goal in the HUD.
import { request, socket } from "../net.js";
import { t, loc, badgeLine } from "../i18n.js";
import { placeName } from "/shared/world.js";
import { showToast, renderState } from "./hud.js";
import { onCardOpen, closePlayerCard, setBlockedList, blocked } from "./social.js";

const $ = id => document.getElementById(id);
const INVITE_KEY = "linguaTown.invite";
let view = null;
let getScene = () => null;
let refreshTimer = null;

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
const button = (cls, text, onclick) => { const b = el("button", cls, text); b.onclick = onclick; return b; };

function ago(ms) {
  const m = Math.round((Date.now() - ms) / 60000);
  if (m < 2) return t("justNow");
  if (m < 60) return t("minsAgo", { n: m });
  if (m < 48 * 60) return t("hoursAgo", { n: Math.round(m / 60) });
  return t("daysAgo", { n: Math.round(m / 1440) });
}
const where = p => (p.online
  ? `🟢 ${p.place ? t("frIn", { place: loc(placeName(p.place)) }) : t("frOnline")}`
  : `⚪ ${p.lastSeen ? t("frSeen", { when: ago(p.lastSeen) }) : ""}`);
const tagsOf = p => `${p.guide ? t(`guideTitle_${p.guide}`) + " · " : p.newcomer ? t("newcomerTag") + " · " : ""}${p.badges?.includes("settled") ? "🏡 " : ""}`;

export async function loadFriends() {
  const res = await request("friends:get", {}).catch(() => null);
  if (res?.ok) view = res.view;
  return view;
}

// ---------------------------------------------------------------- the panel
function person(p, actions) {
  const row = el("div", "fr-row");
  const info = el("div", "fr-info");
  info.append(el("div", "fr-name", p.name), el("div", "fr-meta", `${tagsOf(p)}${where(p)}`));
  const acts = el("div", "fr-acts");
  actions.forEach(a => a && acts.appendChild(a));
  row.append(info, acts);
  return row;
}

function section(title, note) {
  const s = el("section", "fr-section");
  s.appendChild(el("h4", "", title));
  if (note) s.appendChild(el("p", "fr-note", note));
  return s;
}

async function act(event, payload, okText) {
  const res = await request(event, payload).catch(() => null);
  if (!res?.ok) { showToast(errorText(res?.error, payload)); return null; }
  if (res.view) view = res.view;
  if (okText) showToast(okText);
  render();
  return res;
}

function errorText(error, payload = {}) {
  return t({
    "slow down": "goSlow", offline: "goOffline", coop: "coopFinishFirst", blocked: "coopBlocked",
    "talk first": "thankTalkFirst", already: "thankAlready", "not yet": "frGuideLocked",
  }[error] || "errServer", { name: payload.name || "" });
}

async function goTo(p) {
  const res = await act("friend:goto", { id: p.id, name: p.name });
  if (res) close();
}

function render() {
  if (!view) return;
  const body = $("fr-body");
  body.innerHTML = "";

  if (view.requests.length) {
    const s = section(`📨 ${t("frRequests")}`);
    for (const p of view.requests) {
      s.appendChild(person(p, [
        button("btn-small accept", t("frAccept"), () => act("friend:respond", { id: p.id, accept: true }, t("friendAdded", { name: p.name }))),
        button("btn-small", t("frDecline"), () => act("friend:respond", { id: p.id, accept: false })),
      ]));
    }
    body.appendChild(s);
  }

  const fs = section(`👥 ${t("frFriends")} · ${view.friends.length}`, view.friends.length ? null : t("frNone"));
  for (const p of view.friends) {
    const remove = button("icon-btn fr-x", "✕", () => act("friend:remove", { id: p.id }));
    remove.title = t("frRemove");
    fs.appendChild(person(p, [p.online ? button("btn-small", t("frGo"), () => goTo(p)) : null, remove]));
  }
  body.appendChild(fs);

  if (view.guides.length || view.me.newcomer) {
    const s = section(`🧭 ${t("frGuides")}`, t("frGuidesNote"));
    for (const p of view.guides) s.appendChild(person(p, [button("btn-small", t("frGo"), () => goTo(p))]));
    if (!view.guides.length) s.appendChild(el("p", "fr-note", "—"));
    body.appendChild(s);
  }

  if (view.recent.length) {
    const s = section(`🤝 ${t("frRecent")}`);
    for (const p of view.recent) {
      s.appendChild(person({ ...p, lastSeen: p.online ? null : p.at }, [
        p.friend ? el("span", "fr-meta", t("frIsFriend"))
          : button("btn-small", t("frAdd"), () => act("friend:request", { id: p.id }, t("frRequestSent"))),
      ]));
    }
    body.appendChild(s);
  }

  // Your invite link: friends who join with it are added automatically, and you both get coins.
  const inv = section(`🔗 ${t("frInvite")}`, t("frInviteNote", { n: 40 }));
  const link = `${location.origin}/?invite=${view.inviteCode}`;
  const row = el("div", "fr-link");
  const input = el("input", "fr-link-input");
  input.readOnly = true;
  input.value = link;
  input.onclick = () => input.select();
  row.append(input, button("btn-small", t("frCopy"), async () => {
    try { await navigator.clipboard.writeText(link); } catch { input.select(); document.execCommand?.("copy"); }
    showToast(t("frCopied"));
  }));
  inv.appendChild(row);
  body.appendChild(inv);

  // Being a guide.
  const g = section(`🧭 ${t("frGuide")}`, view.me.canGuide ? t("frGuideNote", { n: 15 }) : t("frGuideLocked"));
  if (view.me.canGuide) {
    const on = view.me.guide;
    const toggle = button(`btn-small ${on ? "accept" : ""}`, on ? t("frGuideOn") : t("frGuideOff"), () => act("guide:set", { on: !on }).then(res => {
      if (!res) return;
      view.me.guide = res.guide;
      render();
      // Our own name tag and HUD show the 🧭 straight away.
      const scene = getScene();
      if (scene?.profile) { scene.profile.guide = res.guide ? "on" : null; scene.refreshTags?.(); $("hud-badges").textContent = badgeLine(scene.profile); }
    }));
    const line = el("div", "fr-row");
    line.append(el("div", "fr-meta", `${view.me.title ? t(`guideTitle_${view.me.title}`) + " · " : ""}${t("frHelped", { n: view.me.helped })}`), toggle);
    g.appendChild(line);
  }
  body.appendChild(g);
}

async function open() {
  $("fr-title").textContent = `👥 ${t("friends")}`;
  await loadFriends();
  if (!view) { showToast(t("errServer")); return; }
  $("friends").classList.remove("hidden");
  render();
  clearInterval(refreshTimer);
  refreshTimer = setInterval(async () => { await loadFriends(); render(); }, 5000); // who's online, and where
}

function close() {
  $("friends").classList.add("hidden");
  clearInterval(refreshTimer);
}

// ---------------------------------------------------------------- the player card
let cardInfo = null;
onCardOpen(async info => {
  cardInfo = info;
  $("pc-guide").textContent = info.guide ? t("pcGuideLine", { title: t(`guideTitle_${info.guide}`) }) : info.newcomer ? t("newcomerTag") : "";
  $("pc-report").textContent = t("pcReport");
  $("pc-thank").textContent = t("pcThank");
  $("pc-friend").textContent = "…";
  await loadFriends();
  if (cardInfo !== info || !view) return;
  const isFriend = view.friends.some(f => f.id === info.id);
  $("pc-friend").textContent = isFriend ? t("frIsFriend") : t("frAdd");
  $("pc-friend").disabled = isFriend;
  $("pc-thank").classList.toggle("hidden", !(info.guide && view.me.newcomer));
});

$("pc-friend").onclick = async () => {
  if (!cardInfo) return;
  const res = await act("friend:request", { id: cardInfo.id, name: cardInfo.name });
  if (!res) return;
  $("pc-friend").textContent = res.status === "friends" ? t("frIsFriend") : t("frRequested");
  $("pc-friend").disabled = true;
  if (res.status === "friends") showToast(t("friendAdded", { name: cardInfo.name }));
};
$("pc-thank").onclick = async () => {
  if (!cardInfo) return;
  const res = await request("guide:thank", { id: cardInfo.id }).catch(() => null);
  if (res?.ok) { showToast(t("thankedToast", { name: cardInfo.name })); $("pc-thank").classList.add("hidden"); }
  else showToast(errorText(res?.error, { name: cardInfo.name }));
};

// ---------------------------------------------------------------- reporting
const REASONS = ["rude", "harassment", "spam", "inappropriate", "other"];
let reporting = null;
$("pc-report").onclick = () => {
  if (!cardInfo) return;
  reporting = cardInfo;
  closePlayerCard();
  $("rp-title").textContent = `🚩 ${t("rpTitle", { name: reporting.name })}`;
  $("rp-intro").textContent = t("rpIntro");
  $("rp-reasons").innerHTML = "";
  for (const r of REASONS) {
    const label = el("label", "rp-reason");
    const input = el("input");
    input.type = "radio"; input.name = "rp-reason"; input.value = r;
    label.append(input, document.createTextNode(` ${t(`rp_${r}`)}`));
    $("rp-reasons").appendChild(label);
  }
  $("rp-note").value = "";
  $("rp-note").placeholder = t("rpNote");
  $("rp-block-label").textContent = t("rpBlock");
  $("rp-send").textContent = t("rpSend");
  $("rp-cancel").textContent = t("rpCancel");
  $("report").classList.remove("hidden");
};
$("rp-cancel").onclick = () => $("report").classList.add("hidden");
$("report-form").onsubmit = async e => {
  e.preventDefault();
  const reason = document.querySelector("input[name=rp-reason]:checked")?.value;
  if (!reason) { showToast(t("rpPick")); return; }
  const block = $("rp-block").checked;
  const res = await request("player:report", { id: reporting.id, reason, note: $("rp-note").value, block }).catch(() => null);
  if (!res?.ok) { showToast(t("errServer")); return; }
  $("report").classList.add("hidden");
  showToast(t("rpThanks"));
  if (block) setBlockedList([...blocked, reporting.id]); // the server already blocked them too
};

// ---------------------------------------------------------------- the town's daily goal
function renderTown(town) {
  const box = $("town-goal");
  box.innerHTML = "";
  box.classList.remove("hidden");
  if (town.market) {
    box.classList.add("open");
    box.append(el("b", "", t("townMarket")), el("div", "fw-note", t("townMarketNote")));
  } else {
    box.classList.remove("open");
    const bar = el("div", "tg-bar");
    const fill = el("div", "tg-fill");
    fill.style.width = `${Math.round((town.count / town.goal) * 100)}%`;
    bar.appendChild(fill);
    box.append(el("b", "", t("townGoal", { n: town.count, goal: town.goal })), bar, el("div", "fw-note", t("townGoalNote")));
  }
  getScene()?.setMarket?.(town.market);
}

socket.on("town:state", town => {
  renderTown(town);
  if (town.opened) showToast(t("townOpened"), 7000);
});

// ---------------------------------------------------------------- notifications
socket.on("friend:requested", ({ name }) => showToast(t("friendRequested", { name }), 6000));
socket.on("friend:added", ({ name }) => showToast(t("friendAdded", { name }), 5000));
socket.on("friend:online", ({ name }) => showToast(t("friendOnline", { name }), 4000));
socket.on("friend:invited", ({ name, coins }) => showToast(t("friendInvited", { name, n: coins }), 7000));
socket.on("guide:thanked", ({ name, coins, title }) => {
  showToast(title ? `${t("guideThanked", { name, n: coins })} ${t("guideNewTitle", { title: t(`guideTitle_${title}`) })}` : t("guideThanked", { name, n: coins }), 7000);
});

// ---------------------------------------------------------------- start
/** Remember an invite code from the link (?invite=...) until the player has a profile. */
export function captureInvite() {
  const code = new URLSearchParams(location.search).get("invite");
  if (!code) return;
  sessionStorage.setItem(INVITE_KEY, code);
  const url = new URL(location.href);
  url.searchParams.delete("invite");
  history.replaceState(null, "", url);
}

export async function initFriends(profile, sceneGetter) {
  if (sceneGetter) getScene = sceneGetter;
  // Our own tag shows whether we're a guide or new in town, like everyone else's.
  loadFriends().then(v => {
    if (!v) return;
    profile.guide = v.me.guide ? v.me.title || "on" : null;
    profile.newcomer = v.me.newcomer;
    $("hud-badges").textContent = badgeLine(profile);
    getScene()?.refreshTags?.();
  });
  $("hud-friends").textContent = `👥 ${t("friends")}`;
  const town = await request("town:get", {}).catch(() => null);
  if (town?.ok) {
    renderTown(town.town);
    // The scene may not be ready yet: apply the market again once it is.
    const apply = () => { if (getScene()?.setMarket) getScene().setMarket(town.town.market); else setTimeout(apply, 300); };
    apply();
  }
  const code = sessionStorage.getItem(INVITE_KEY);
  if (code) {
    sessionStorage.removeItem(INVITE_KEY);
    const res = await request("invite:redeem", { code }).catch(() => null);
    if (res?.ok) {
      renderState(res.state);
      showToast(t("inviteRedeemed", { name: res.name, n: res.coins }), 7000);
    }
  }
}

$("hud-friends").addEventListener("click", () => { $("hud-friends").blur(); open(); });
$("fr-close").addEventListener("click", close);
$("friends").addEventListener("click", e => { if (e.target.id === "friends") close(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") { close(); $("report").classList.add("hidden"); } });
