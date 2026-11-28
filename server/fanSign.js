// The STARMILK fan-sign at Bom Records (places/albumstore.js → fanSign): one member a day (shared/kpop.js),
// a queue of players, and ONE sentence each. Joining needs you to be at the table; when you reach the
// front you have a little while to step up, then the next fan goes. The member answers warmly; if your
// sentence was polite (존댓말 for learners of Korean), you get a signed polaroid for your binder.
import { placeById } from "../shared/places.js";
import { fanSignMember, memberById, GROUP, STORYLINE } from "../shared/kpop.js";
import { positionOf, notifyPlayer, onLeaveTown } from "./multiplayer.js";
import { logEvent } from "./analytics.js";

const PLACE = placeById("albumstore");
const CFG = PLACE?.fanSign;
export const FAN_NPC = "fansign";
const TURN_MS = 90_000; // the fan at the front has this long to step up and speak

let queue = []; // [{ playerId, joinedAt, frontSince }]

const near = pos => pos && CFG && Math.hypot(pos.x - (CFG.table.x + CFG.table.w / 2), pos.y - (CFG.table.y + CFG.table.h / 2)) <= CFG.reach + 40;

function tidy() {
  const now = Date.now();
  if (queue[0] && !queue[0].frontSince) queue[0].frontSince = now;
  while (queue[0] && now - queue[0].frontSince > TURN_MS) { // missed their turn
    const gone = queue.shift();
    notifyPlayer(gone.playerId, "fansign:queue", { position: 0, missed: true });
    if (queue[0]) queue[0].frontSince = now;
  }
}

function announce() {
  tidy();
  const member = fanSignMember().id;
  queue.forEach((q, i) => notifyPlayer(q.playerId, "fansign:queue", { position: i + 1, member, size: queue.length }));
}

export function queueState(playerId) {
  tidy();
  const i = queue.findIndex(q => q.playerId === playerId);
  return { position: i + 1, size: queue.length, member: fanSignMember().id };
}

/** Join the line (you have to be at the table). */
export function join(socketId, playerId) {
  if (!CFG) return { error: "none" };
  if (!near(positionOf(socketId))) return { error: "far" };
  if (!queue.some(q => q.playerId === playerId)) {
    queue.push({ playerId, joinedAt: Date.now(), frontSince: queue.length ? 0 : Date.now() });
    logEvent(playerId, "fansign_join", { size: queue.length });
  }
  announce();
  return queueState(playerId);
}

export function leave(playerId) {
  const before = queue.length;
  queue = queue.filter(q => q.playerId !== playerId);
  if (queue.length !== before) { if (queue[0]) queue[0].frontSince = Date.now(); announce(); }
  return { ok: true };
}

/** May this player talk to the member now (at the front of the line, at the table)? */
export function canTalk(socketId, playerId) {
  tidy();
  if (queue[0]?.playerId !== playerId) return false;
  return near(positionOf(socketId));
}

/** Their sentence was said: off the line, next fan please. */
export function finish(playerId) {
  leave(playerId);
}

/** Who the fan-sign character is today (a persona built from the member). */
export function fanSignPersona(base) {
  const m = fanSignMember();
  return {
    ...base,
    displayName: m.name,
    role: `${m.name.en} (${m.name.ko}), ${m.role} of the fictional K-pop group ${GROUP.name.en}, at a fan-sign at Bom Records`,
    personality: m.personality,
    knowledge: STORYLINE,
  };
}

/** The fan-sign rules for the system prompt. */
export function fanSignBlock(player) {
  const m = fanSignMember();
  return `# A fan-sign (most important)
You are ${m.name.en} at a fan-sign. Each fan gets only a few seconds: this fan steps up and says ONE sentence. Reply warmly and personally
in one or two SHORT sentences (as ${m.name.en}, in your own style), say you're signing their album, and thank them for coming; the staff
then moves the line along, so don't ask questions that need an answer. You may answer a little casually and affectionately, like idols do.
Never quote or invent song lyrics.
Also fill "polite_speech": true if the fan's sentence used the polite register of ${player.target === "ko" ? "Korean (존댓말: endings like -요, -세요, -습니다, -ㅂ니다; casual 반말 like -아/-어, -야, -해 without -요 does NOT count)" : "the language they're using, appropriate when speaking to a celebrity you've just met (e.g. Japanese です/ます, Spanish usted or polite forms, Chinese 您 or polite phrasing, English polite phrasing)"}; false otherwise. In the opening turn (no sentence yet) use false.`;
}

const POLITE_KO = /(요|니다|세요|십시오|죠|해요)\s*[.!?~♡❤💕♥😊🥰😍^]*\s*$/;
/** Server check on top of the model's: for learners of Korean, a Hangul sentence ending in a polite ending. */
export function isPolite(text, target, modelSays) {
  if (!modelSays) return false;
  if (target !== "ko") return true;
  return String(text).split(/(?<=[.!?~])\s+/).some(s => /[가-힣]/.test(s) && POLITE_KO.test(s.trim()));
}

export const todaysMember = () => memberById(fanSignMember().id);

queueMicrotask(() => onLeaveTown(playerId => leave(playerId))); // (once every module has loaded)
setInterval(() => { if (queue.length) announce(); }, 15_000).unref?.();
