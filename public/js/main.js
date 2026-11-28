/* global Phaser */
import { WORLD } from "/shared/world.js";
import { TownScene } from "./TownScene.js";
import { request, socket } from "./net.js";
import { loadProfile, saveProfile, forgetProfile, showOnboarding } from "./ui/onboarding.js";
import { runResearch, askClaim, renderAccountInfo, setResearchProfile, authError } from "./ui/research.js";
import { t, setUiLang, badgeLine } from "./i18n.js";
import { renderState } from "./ui/hud.js";
import { initCloset } from "./ui/closet.js";
import { initBag } from "./ui/bag.js";
import { initNotebook } from "./ui/notebook.js";
import { initFirstWeek } from "./ui/firstWeek.js";
import { initFriends, captureInvite } from "./ui/friends.js";
import { initEvents } from "./ui/events.js";
import { initSound } from "./ui/sound.js";
import { initTouch, isTouch } from "./touch.js";
import { initTutorial } from "./ui/tutorial.js";
import { setWordsProfile } from "./ui/words.js";
import { initMissions } from "./ui/missions.js";
import { initDriveThru } from "./ui/driveThru.js";
import { initPhotocards } from "./ui/photocards.js";
import { initTrade } from "./ui/trade.js";
import { initFanSign } from "./ui/fanSign.js";
import { initKmart } from "./ui/kmart.js";
import { initTownMap } from "./ui/townMap.js";
import { initSubway } from "./ui/subway.js";
import { initRamen } from "./ui/ramen.js";
import { initGacha } from "./ui/gacha.js";
import "./ui/interests.js"; // the interests pop-up after the first task
import { initNames } from "./ui/names.js";
import "./ui/badges.js"; // the new-badge pop-up and town news

const $ = id => document.getElementById(id);
let game = null;

// ---------------------------------------------------------------- signing in
// The browser keeps { ...profile, token } in localStorage. The token is the login (the password is
// never stored); old players from before accounts still have only their id until they claim it.
let research = null;

async function call(event, payload) {
  let res;
  try { res = await request(event, payload); } catch { throw new Error(t("errServer")); }
  if (!res?.ok) throw Object.assign(new Error(authError(res?.error)), { code: res?.error });
  return res;
}

/** A successful sign-in: remember the player and token, show the state. */
function signedIn(res, token) {
  const profile = { ...res.profile, token: token ?? loadProfile()?.token };
  saveProfile(profile);
  setResearchProfile(profile);
  setUiLang(profile.native);
  renderState(res.state);
  research = res.research;
  return profile;
}

const handlers = {
  signup: async (draft, username, password) => {
    const res = await call("auth:register", { username, password, profile: draft });
    return signedIn(res, res.token);
  },
  login: async (username, password) => {
    const res = await call("auth:login", { username, password });
    return signedIn(res, res.token);
  },
  save: async draft => signedIn(await call("profile:save", draft)),
  accountInfo: box => renderAccountInfo(box, {
    onLogout: async () => {
      await request("auth:logout", { token: loadProfile()?.token }).catch(() => {});
      forgetProfile();
      location.reload();
    },
  }),
};

/** Sign in with what this browser remembers. Returns the profile, or null if that's not possible. */
async function resumeSaved() {
  const saved = loadProfile();
  if (!saved) return null;
  setUiLang(saved.native);
  try {
    if (saved.token) return signedIn(await call("auth:resume", { token: saved.token }));
    return signedIn(await call("profile:save", saved)); // an old player without an account yet
  } catch (err) {
    if (err.code === "expired" || err.code === "log in" || err.code === "sign up") forgetProfile();
    return null;
  }
}

// Show a banner while the connection to the server is down (socket.io reconnects by itself).
socket.on("disconnect", () => {
  $("offline-banner").textContent = t("reconnecting");
  $("offline-banner").classList.remove("hidden");
  document.body.classList.add("has-banner"); // (the player card and the buttons move down below it)
});
socket.on("connect", () => { $("offline-banner").classList.add("hidden"); document.body.classList.remove("has-banner"); });

// Toasts and town news sit in the free space next to the player card and the buttons, never over them.
function placeNotices() {
  const left = Math.max(0, ...[$("hud")].filter(Boolean).map(e => e.getBoundingClientRect().right));
  const btns = document.body.classList.contains("touch") ? document.querySelector(".hud-buttons")?.getBoundingClientRect() : null;
  const right = btns && btns.width ? btns.left : window.innerWidth;
  document.documentElement.style.setProperty("--notice-left", `${Math.round(left)}px`);
  document.documentElement.style.setProperty("--notice-right", `${Math.round(right)}px`);
}
window.addEventListener("resize", placeNotices);
setInterval(placeNotices, 1000); // (the task list changes height)

$("hud-help").addEventListener("click", () => {
  $("help-title").textContent = t("helpTitle");
  $("help-list").innerHTML = "";
  for (const line of t("help")) {
    const li = document.createElement("li");
    li.textContent = line;
    $("help-list").appendChild(li);
  }
  $("help").classList.remove("hidden");
  $("hud-help").blur();
});
$("help-close").addEventListener("click", () => $("help").classList.add("hidden"));

function renderHud(profile) {
  $("hud").classList.remove("hidden");
  $("hud-name").textContent = profile.name;
  $("hud-badges").textContent = badgeLine(profile);
  $("hud-profile").textContent = `👤 ${t("profile")}`;
  $("controls-hint").textContent = isTouch() ? t("controlsTouch") : t("controls");
  $("controls-hint").classList.remove("hidden");
}

// Join the shared town (other players, chat). Retries until the scene is ready.
async function joinWorld() {
  const scene = game?.scene.getScene("town");
  if (!scene?.player) { setTimeout(joinWorld, 200); return; }
  try {
    // After a reconnect, keep our current spot instead of respawning.
    const at = scene.worldJoinedOnce ? { x: Math.round(scene.player.x), y: Math.round(scene.player.y) } : null;
    const res = await request("world:join", { at, tz: Intl.DateTimeFormat().resolvedOptions().timeZone }); // (daily limits follow your own midnight)
    if (res.ok) scene.setWorld(res);
  } catch {
    setTimeout(joinWorld, 2000);
  }
}

function startGame(profile) {
  initTouch(); // joystick, tap-to-walk, chat button and a compact layout on touch screens
  renderHud(profile);
  initCloset(profile);
  initBag(profile);
  initNotebook(profile);
  initFirstWeek(profile, () => game?.scene.getScene("town"));
  initFriends(profile, () => game?.scene.getScene("town"));
  initEvents(() => game?.scene.getScene("town"));
  initSound(null, () => game?.scene.getScene("town"));
  initTutorial(profile, () => game?.scene.getScene("town"));
  setWordsProfile(profile); // word lookups and translations know your languages and level
  initMissions(profile, () => game?.scene.getScene("town")); // the notice board's missions
  initDriveThru(profile, () => game?.scene.getScene("town")); // the drive-through: car, speaker, window
  initPhotocards(profile); // 🃏 the photocard binder
  initTrade(profile);      // photocard trades with other players
  initFanSign(profile, () => game?.scene.getScene("town")); // the STARMILK fan-sign line
  initKmart(profile, () => game?.scene.getScene("town"));   // Dalbit 24: shelves, basket, hot water
  initTownMap(profile, () => game?.scene.getScene("town")); // 🗺️ the town map (M), "I'm lost" and the arrow
  initSubway(profile, () => game?.scene.getScene("town")); // 🚇 the subway to Little Tokyo
  initRamen(profile, () => game?.scene.getScene("town")); // 🎫 Hoshimaru Ramen's meal-ticket machine
  initGacha(profile, () => game?.scene.getScene("town")); // 🎰 Kumomaru Hobby's gacha machines and kuji board
  initNames(profile); // tappable names in task text, introductions for people you haven't met
  if (game) {
    game.scene.getScene("town").setProfile(profile);
    return;
  }
  game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: "game",
    backgroundColor: "#a9d98f",
    scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
    physics: { default: "arcade", arcade: { debug: false } },
    // only clicks and taps on the town itself reach it: by default Phaser also takes a mousedown anywhere in
    // the window, so pressing a button on a panel would also tap the sign or person behind the panel
    input: { windowEvents: false },
    pixelArt: false,
    scene: [],
  });
  game.scene.add("town", TownScene, true, { profile, world: WORLD });
  if (new URLSearchParams(location.search).has("debug")) window.__game = game; // (checking things by hand)
  joinWorld();
}

async function boot() {
  captureInvite(); // ?invite=... from a friend's link
  let profile = await resumeSaved();
  if (!profile) profile = await showOnboarding(null, handlers, "signup");
  startGame(profile);
  // Research consent and the confidence survey (only asks what's needed). New players then get the
  // step-by-step tutorial (ui/tutorial.js) instead of a page of instructions.
  await runResearch(research);
  // Old players without an account: offer to keep their progress with a username and password.
  if (!profile.token) {
    const claimed = await askClaim();
    if (claimed) saveProfile({ ...loadProfile(), ...claimed });
  }
}

// After a dropped connection (e.g. the server restarted), tell the server who we are again.
let connectedOnce = false;
socket.on("connect", () => {
  const kicked = !$("kicked").classList.contains("hidden"); // this player took over in another tab
  if (connectedOnce && game && !kicked) {
    resumeSaved().then(profile => { if (profile) joinWorld(); });
  }
  connectedOnce = true;
});

$("hud-profile").addEventListener("click", async () => {
  const updated = await showOnboarding(loadProfile(), handlers, "edit");
  startGame(updated);
});

boot();
