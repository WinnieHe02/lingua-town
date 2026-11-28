// 🔊 Sound: volume sliders for music, ambience and voices, and mute-all. Settings are remembered
// per player (on the server, so they follow you to another device, and in this browser).
// Also decides what you hear: the music and ambience of the place you're in (or the place of
// the character you're talking to), the market at night, and rain during a rain event.
import { request } from "../net.js";
import { t } from "../i18n.js";
import { setSound, sound, setPlace, unlockOnFirstGesture } from "../audio.js";
import { DEFAULT_SOUND } from "../audioConfig.js";
import { stopSpeaking } from "../speech.js";
import { placeOf, NPCS } from "/shared/world.js";
import { currentEvents } from "./events.js";
import { dialogueOpen } from "./dialogue.js";
import { STORAGE_KEY } from "./onboarding.js";
import { onState } from "./hud.js";
import { dtText } from "./driveThruText.js";

const $ = id => document.getElementById(id);
const KEY = `${STORAGE_KEY}.sound`;
let getScene = () => null;
let saveTimer = null;

/** Remember the current settings (this browser now, the server shortly after). */
export function saveSound() {
  localStorage.setItem(KEY, JSON.stringify(sound()));
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => request("settings:sound", sound()).catch(() => {}), 600);
}

function render() {
  const s = sound();
  $("snd-title").textContent = `🔊 ${t("sndTitle")}`;
  $("snd-music-label").textContent = `🎵 ${t("sndMusic")}`;
  $("snd-ambience-label").textContent = `🌿 ${t("sndAmbience")}`;
  $("snd-voices-label").textContent = `🗣️ ${t("sndVoices")}`;
  for (const k of ["music", "ambience", "voices"]) $(`snd-${k}`).value = Math.round(s[k] * 100);
  $("snd-queue-label").textContent = dtText("queueSetting");
  $("snd-queue").checked = s.queue !== false;
  $("snd-mute").textContent = s.muted ? `🔇 ${t("sndUnmute")}` : `🔇 ${t("sndMute")}`;
  $("snd-mute").classList.toggle("on", s.muted);
  $("snd-note").textContent = t("sndNote");
  $("hud-sound").textContent = s.muted ? "🔇" : "🔊";
}

for (const k of ["music", "ambience", "voices"]) {
  $(`snd-${k}`).addEventListener("input", e => { setSound({ [k]: Number(e.target.value) / 100 }); saveSound(); });
}
// Drive-through queue pressure (cars waiting behind you, the odd horn): on by default from Intermediate.
$("snd-queue").addEventListener("change", e => { setSound({ queue: e.target.checked }); saveSound(); });
$("snd-mute").addEventListener("click", () => {
  setSound({ muted: !sound().muted });
  if (sound().muted) stopSpeaking();
  saveSound();
  render();
});
$("hud-sound").addEventListener("click", () => { $("hud-sound").blur(); $("sound-panel").classList.toggle("hidden"); render(); });
$("snd-close").addEventListener("click", () => $("sound-panel").classList.add("hidden"));

// ---------------------------------------------------------------- what you hear where you are
let talkingPlace = null;
let ridePlace = null;
/** On the subway you hear the train, wherever the server has moved you meanwhile (null: back to normal). */
export function setRidePlace(place) { ridePlace = place; if (!place) heard = null; }
/** While talking to a character, you hear their place (the scene is full-screen). */
export function setTalkingPlace(place) { talkingPlace = place; }

// Hysteresis at area boundaries: a new area only counts once the player is clearly inside it
// (the same area MARGIN px away in every direction) and has stayed there for DWELL checks.
const MARGIN = 36, DWELL = 3, CHECK_MS = 300; // ≈ 0.9 s
let heard = null;          // the area we're playing now
let candidate = null, seenFor = 0;

function areaAt(scene, x, y) {
  const id = placeOf(x, y).id;
  return scene.marketOpen && id === "plaza" ? "market" : id; // the evening market fills the town square
}

function where() {
  const scene = getScene();
  const rain = currentEvents().includes("rain");
  if (ridePlace) return { place: ridePlace, rain: false };
  // In a conversation you hear the character's place straight away.
  if (dialogueOpen() && talkingPlace) { heard = talkingPlace; candidate = null; return { place: talkingPlace, rain }; }
  if (!scene?.player) return null;
  const { x, y } = scene.player;
  const here = areaAt(scene, x, y);
  if (heard === null) heard = here;
  if (here !== heard) {
    const clearly = [[MARGIN, 0], [-MARGIN, 0], [0, MARGIN], [0, -MARGIN]].every(([dx, dy]) => areaAt(scene, x + dx, y + dy) === here);
    if (clearly && here === candidate) seenFor++;
    else { candidate = clearly ? here : null; seenFor = clearly ? 1 : 0; }
    if (seenFor >= DWELL) { heard = here; candidate = null; seenFor = 0; }
  } else {
    candidate = null; seenFor = 0;
  }
  return { place: heard, rain };
}

/** Load the player's settings and start listening for where they are. */
export function initSound(state, sceneGetter) {
  if (sceneGetter) getScene = sceneGetter;
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* none yet */ }
  setSound({ ...DEFAULT_SOUND, ...(saved || {}), ...(state?.sound || {}) });
  render();
  unlockOnFirstGesture();
  clearInterval(initSound.timer);
  initSound.timer = setInterval(() => {
    const w = where();
    if (w) setPlace(w.place, { rain: w.rain }); // asking again for the same place does nothing
  }, CHECK_MS);
}

// Settings saved on the server win (they follow the player to other devices); applied once per sign-in.
let appliedFor = null;
onState(state => {
  if (!state?.sound || appliedFor === STORAGE_KEY + JSON.stringify(state.sound)) return;
  appliedFor = STORAGE_KEY + JSON.stringify(state.sound);
  setSound(state.sound);
  localStorage.setItem(KEY, JSON.stringify(sound()));
  render();
});

export const npcPlace = npcId => NPCS.find(n => n.id === npcId)?.scene || "street";
