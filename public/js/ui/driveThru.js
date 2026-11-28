// The drive-through at Maple Drive Coffee (places/drivethru.js): the E prompts in the lot, borrowing
// and parking a car, opening the conversation at the speaker box or the window (or on foot), the
// queue of cars behind you and the odd horn (Intermediate+ / Advanced, if switched on in 🔊 Sound),
// and culture-tip cards. The server checks the car and where you are (server/driveThru.js).
import { request, socket } from "../net.js";
import { loc } from "../i18n.js";
import { showToast } from "./hud.js";
import { isTouch } from "../touch.js";
import { iso, isoDepth } from "../isoKit.js";
import { DRIVE_THRU } from "/shared/places.js";
import { showTip as showTipCard } from "./cultureTip.js";
import { openDialogue } from "./dialogue.js";
import { playSfx, sound } from "../audio.js";
import { carTexture, CAR_ORIGIN } from "../isoTown.js";
import { dtText } from "./driveThruText.js";

const D = DRIVE_THRU?.drive || null;
const $ = id => document.getElementById(id);
const near = (p, pt, r) => Math.hypot(p.x - pt.x, p.y - pt.y) <= r;
const PARK_R = 64;
const HONK_AFTER_MS = 20_000, HONK_EVERY_MS = 25_000, HONKS_MAX = 3;
const QUEUE_COLORS = ["#8fa8ff", "#7bd389", "#f4a6d7"];

let profile = null;
let getScene = () => null;
const queuePressure = () => sound().queue !== false;
const keyHint = () => (isTouch() ? "" : " (E)");

export function initDriveThru(p, sceneGetter) {
  profile = p;
  getScene = sceneGetter;
  if (!D) return;
  // At the window on foot: the crew can't serve you, and a tip explains why.
  window.addEventListener("lt:station", e => {
    station = e.detail.station;
    if (station === "foot") showTip("no-walkups");
    honk.reset(true);
  });
  window.addEventListener("lt:dialogue", e => { if (!e.detail.open) { station = null; honk.reset(false); } });
  window.addEventListener("lt:said", () => honk.reset(true));
  // A server restart forgets the car: get out here too.
  socket.on("connect", () => { const s = getScene(); if (s?.inCar) s.setCarMode(false); });
}

let station = null; // the drive-through conversation that's open: "speaker" | "window" | "foot"

/** What the prompt says near the drive-through, or null. */
export function dtPrompt(scene) {
  if (!D || scene.talkingTo) return null;
  const pos = scene.player, car = scene.inCar;
  if (near(pos, D.speaker, D.speaker.r)) return dtText(car ? "speaker" : "speakerFoot") + keyHint();
  if (near(pos, D.window, D.window.r)) return dtText(car ? "window" : "windowFoot") + keyHint();
  if (D.parking.some(s => near(pos, s, PARK_R))) return dtText(car ? "park" : "borrow") + keyHint();
  return null;
}

/** E / tap near the drive-through. Returns true if it did something. */
export function dtInteract(scene) {
  if (!D || scene.talkingTo) return false;
  const pos = scene.player;
  for (const name of ["speaker", "window"]) {
    const pt = D[name];
    if (!near(pos, pt, pt.r)) continue;
    const npc = scene.npcs.find(n => n.stations);
    if (!npc) return false;
    scene.stopWalking?.();
    scene.talkingTo = { ...npc, x: pos.x, y: pos.y }; // the conversation stays open while you stay here
    openDialogue(npc, profile, { npcName: loc(npc.name), station: scene.inCar ? name : "foot" });
    return true;
  }
  const spot = D.parking.find(s => near(pos, s, PARK_R));
  if (!spot) return false;
  if (scene.inCar) {
    request("car:exit", {}).catch(() => {});
    scene.setCarMode(false);
  } else {
    request("car:enter", {}).then(res => {
      if (!res?.ok) return;
      scene.setCarMode(true, res.spot);
      showTip("speaker-window", { once: true });
    }).catch(() => {});
  }
  return true;
}

// ---------------------------------------------------------------- every frame
let queueCars = null, lastQueueNote = 0, lastLotToast = 0;

/** Parked cars, the queue behind you, and a nudge if you try to drive out of the lot. */
export function dtTick(scene) {
  if (!D) return;
  const lvl = profile?.level || 1;
  // the car you borrowed isn't in its bay any more
  (scene.parkedCars || []).forEach((img, i) => img.setVisible(!(scene.inCar && scene.carSpot === i)));
  // cars waiting behind you at the speaker or the window (from Intermediate, if switched on)
  const waiting = scene.inCar && lvl >= 2 && queuePressure()
    && (near(scene.player, D.speaker, D.speaker.r + 20) || near(scene.player, D.window, D.window.r + 20));
  if (waiting) {
    if (!queueCars) {
      queueCars = QUEUE_COLORS.slice(0, 2).map(c => scene.add.image(0, 0, carTexture(scene, c)).setOrigin(...CAR_ORIGIN));
      if (Date.now() - lastQueueNote > 60_000) { lastQueueNote = Date.now(); request("drivethru:note", { what: "queue" }).catch(() => {}); }
    }
    const y = D.lane.y + D.lane.h / 2, right = D.lot.x + D.lot.w - 30;
    queueCars.forEach((img, i) => {
      const x = Math.min(right, scene.player.x + 88 * (i + 1));
      const p = iso(x, y, Math.sin(Date.now() / 260 + i) > 0.96 ? 1 : 0); // idling engines
      img.setPosition(p.x, p.y).setDepth(isoDepth(x, y)).setVisible(x - scene.player.x > 60);
    });
  } else if (queueCars) {
    queueCars.forEach(img => img.destroy());
    queueCars = null;
  }
  if (scene.inCar) {
    honk.tick(lvl);
    const b = scene.player.body.blocked;
    if ((b.left || b.right || b.up || b.down) && scene.isMoving && Date.now() - lastLotToast > 10_000) {
      const { x, y } = scene.player, L = D.lot;
      if (x < L.x + 16 || x > L.x + L.w - 16 || y < L.y + 16 || y > L.y + L.h - 16) { lastLotToast = Date.now(); showToast(dtText("lotOnly")); }
    }
  }
}

// ---------------------------------------------------------------- the horn (Advanced)
const honk = {
  since: 0, last: 0, count: 0, on: false,
  reset(on) { this.on = on; this.since = Date.now(); if (!on) this.count = 0; },
  tick(lvl) {
    if (!this.on || lvl < 3 || !queuePressure() || !(station === "speaker" || station === "window")) return;
    const now = Date.now();
    if (now - this.since < HONK_AFTER_MS || now - this.last < HONK_EVERY_MS || this.count >= HONKS_MAX) return;
    this.last = now;
    this.count++;
    playSfx("honk", 0.9);
    showToast(dtText("honk"), 3000);
    request("drivethru:note", { what: "honk" }).catch(() => {});
  },
};

// ---------------------------------------------------------------- culture tips
const showTip = (id, opts) => showTipCard(DRIVE_THRU.id, id, opts);
