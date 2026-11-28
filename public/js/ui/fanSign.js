// The STARMILK fan-sign table at Bom Records (server/fanSign.js): join the line at the table, wait
// for your turn (you're told), then step up and say ONE sentence to today's member. Leaving the store
// takes you out of the line.
import { request, socket } from "../net.js";
import { loc } from "../i18n.js";
import { showToast } from "./hud.js";
import { isTouch } from "../touch.js";
import { placeById } from "/shared/places.js";
import { placeOf } from "/shared/world.js";
import { fanSignMember } from "/shared/kpop.js";
import { openDialogue } from "./dialogue.js";
import { showTip } from "./cultureTip.js";
import { kt } from "./kpopText.js";

const CFG = placeById("albumstore")?.fanSign || null;
let q = { position: 0 };
let profile = null;
const keyHint = () => (isTouch() ? "" : " (E)");
const nearTable = p => CFG && Math.hypot(p.x - (CFG.table.x + CFG.table.w / 2), p.y - (CFG.table.y + CFG.table.h / 2)) <= CFG.reach;

export function initFanSign(p, getScene) {
  profile = p;
  if (!CFG) return;
  socket.on("fansign:queue", s => {
    const was = q.position;
    q = s;
    if (s.missed) showToast(kt("fsMissed"), 5000);
    else if (s.position === 1 && was !== 1) showToast(kt("fsTurnToast"), 5000);
  });
  socket.on("connect", () => { q = { position: 0 }; });
  // walking out of the store leaves the line
  setInterval(() => {
    const s = getScene();
    if (q.position && s?.player && placeOf(s.player.x, s.player.y).id !== "albumstore") {
      q = { position: 0 };
      request("fansign:leave", {}).catch(() => {});
    }
  }, 2000);
}

/** The prompt at the fan-sign table, or null. */
export function fsPrompt(scene) {
  if (!CFG || scene.talkingTo || !nearTable(scene.player)) return null;
  const name = loc(fanSignMember().name);
  if (q.position === 1) return kt("fsTurn", { name }) + keyHint();
  if (q.position > 1) return kt("fsWait", { n: q.position, name });
  return kt("fsJoin") + keyHint();
}

/** E / tap at the table: join the line, or (at the front) step up. Returns true if handled. */
export function fsInteract(scene) {
  if (!CFG || scene.talkingTo || !nearTable(scene.player)) return false;
  showTip("albumstore", "fansign-manners", { once: true });
  if (q.position === 1) {
    const npc = scene.npcs.find(n => n.id === "fansign");
    if (!npc) return false;
    scene.stopWalking?.();
    scene.talkingTo = { ...npc, x: scene.player.x, y: scene.player.y };
    openDialogue(npc, profile, { npcName: loc(fanSignMember().name), station: "fansign", art: "fansign" });
    return true;
  }
  if (q.position > 1) return true;
  request("fansign:join", {}).then(s => { if (s?.position) q = s; }).catch(() => {});
  return true;
}
