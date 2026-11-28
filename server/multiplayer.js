// Real-time multiplayer: who is online, where they are, proximity chat and blocking.
// Movement is client-driven with server sanity checks (speed + bounds); the server
// batches position updates and broadcasts them 10 times a second.
import { trackJoin, trackMove, trackLeave } from "./measure.js";
import crypto from "node:crypto";
import { WORLD, SPAWN, CHAT_RANGE, placeOf, clampToWorld } from "../shared/world.js";
import { getPlayer, updatePlayer } from "./store.js";
import { cleanOutfit } from "./shop.js";
import { cleanLook } from "../shared/items.js";
import { publicHome } from "./housing.js";
import { heldId, speedOf } from "./deliveries.js";
import { DRIVE_THRU } from "../shared/places.js";
import { shownBadgeOf } from "../shared/badges.js";
import { onBadge } from "./badges.js";
import {
  initSocial, recordExchange, recordHeard, guideTitle, isNewcomer, inviteCodeOf, areFriends, canGuide,
} from "./social.js";

const TICK_MS = 100;
const MAX_SPEED = 210 * 1.6;     // px/s allowed (walk speed + slack for lag)
const CHAT_MAX = 200;
const CHAT_COOLDOWN_MS = 600;

const online = new Map();        // socket.id -> presence
let io = null;
let dirty = new Set();           // socket ids whose position changed since the last tick

// The player's real id stays secret (it's their "login" in localStorage); others see a hash.
export function publicIdOf(playerId) {
  return crypto.createHash("sha256").update(`lingua:${playerId}`).digest("hex").slice(0, 12);
}

function publicView(p) {
  const player = getPlayer(p.playerId);
  return {
    id: p.publicId,
    name: player?.name ?? "?",
    native: player?.native,
    target: player?.target,
    level: player?.level,
    color: player?.color,
    outfit: cleanOutfit(player),
    look: cleanLook(player?.look, p.playerId),
    home: publicHome(player),
    holding: heldId(player),
    car: Boolean(p.car),
    badges: player?.badges || [],
    shownBadge: shownBadgeOf(player),
    guide: player?.guide ? guideTitle(player) || "on" : null, // "on" | "guide" | "senior"
    newcomer: isNewcomer(player),
    x: Math.round(p.x),
    y: Math.round(p.y),
    flip: p.flip,
    moving: p.moving,
  };
}

const blockedBy = playerId => new Set(getPlayer(playerId)?.blocked || []);

// True if either player has blocked the other.
function eitherBlocked(a, b) {
  return blockedBy(a.playerId).has(b.publicId) || blockedBy(b.playerId).has(a.publicId);
}

export function initMultiplayer(server) {
  io = server;
  initSocial({ publicId: publicIdOf });
  setInterval(() => {
    if (!dirty.size) return;
    const moves = [...dirty].map(id => online.get(id)).filter(Boolean)
      .map(p => [p.publicId, Math.round(p.x), Math.round(p.y), p.flip ? 1 : 0, p.moving ? 1 : 0]);
    dirty = new Set();
    io.to("town").emit("world:moves", moves);
  }, TICK_MS);
}

/** Put a socket's player into the shared town. Returns the snapshot for that player. */
export function joinWorld(socket, at) {
  const playerId = socket.data.playerId;
  if (!playerId) return null;
  const publicId = publicIdOf(playerId);

  // Same profile open in another tab or window: the newest one wins.
  for (const [sid, p] of online) {
    if (p.playerId === playerId && sid !== socket.id) {
      io.sockets.sockets.get(sid)?.emit("world:kicked", { reason: "duplicate" });
      leaveWorld(sid);
      io.sockets.sockets.get(sid)?.leave("town");
    }
  }

  const existing = online.get(socket.id);
  // A reconnecting client (e.g. after a server restart) keeps its spot; new players spawn on the street.
  const valid = at && Number.isFinite(at.x) && Number.isFinite(at.y);
  const presence = existing || {
    playerId,
    publicId,
    x: valid ? clampToWorld(at.x, at.y).x : SPAWN.x + (Math.random() - 0.5) * 500,
    y: valid ? clampToWorld(at.x, at.y).y : SPAWN.y + (Math.random() - 0.5) * 40,
    flip: false,
    moving: false,
    lastMoveAt: Date.now(),
    lastChatAt: 0,
    car: false, // borrowed a car at the drive-through (server/driveThru.js)
  };
  online.set(socket.id, presence);
  trackJoin(socket.id, playerId, presence.x, presence.y); // research: districts and places (server/measure.js)
  socket.join("town");
  // Friends who are online get a little "X is here" note.
  if (!existing) {
    const name = getPlayer(playerId)?.name;
    for (const [sid, p] of online) if (sid !== socket.id && areFriends(p.playerId, playerId)) io.sockets.sockets.get(sid)?.emit("friend:online", { name });
  }

  const others = [...online.entries()].filter(([sid]) => sid !== socket.id).map(([, p]) => publicView(p));
  if (!existing) socket.to("town").emit("world:joined", publicView(presence));
  else socket.to("town").emit("world:updated", publicView(presence));
  return {
    me: publicView(presence),
    now: Date.now(), // lets everyone agree on where the wandering characters are
    others,
    blocked: getPlayer(playerId)?.blocked || [],
  };
}

export function leaveWorld(socketId) {
  const p = online.get(socketId);
  if (!p) return;
  online.delete(socketId);
  dirty.delete(socketId);
  trackLeave(socketId);
  if (!presenceOf(p.playerId)) { // (still online in another tab: keep it)
    dmEnd(p.playerId, "offline");
    for (const fn of leaveHooks) fn(p.playerId);
  }
  updatePlayer(p.playerId, { lastSeen: Date.now(), lastPlace: placeOf(p.x, p.y).id });
  io.to("town").emit("world:left", { id: p.publicId });
}

/** Profile changes (name, color, outfit...) are pushed to everyone. */
/** A little emoji above someone's head, for everyone in town (e.g. after a coffee). */
export function emote(socketId, emoji, ms) {
  const p = online.get(socketId);
  if (p) io.to("town").emit("world:emote", { id: p.publicId, emoji, ms });
}

export function broadcastProfile(socketId) {
  const p = online.get(socketId);
  if (p) io.to("town").emit("world:updated", publicView(p));
}

/** A player's name tag changed (a new badge, or a different one picked): everyone sees it. */
export function refreshPlayer(playerId) {
  for (const [sid, p] of online) if (p.playerId === playerId) io.to("town").emit("world:updated", publicView(p));
}

/** A short message for everyone in town (e.g. someone brought Mango home). */
export function townNews(kind, data) {
  io?.to("town").emit("town:news", { kind, ...data });
}

// a new badge: the pop-up for its owner, the new name tag for everyone
queueMicrotask(() => onBadge((playerId, id) => { emitTo(playerId, "badge:new", { id }); refreshPlayer(playerId); }));

export function handleMove(socketId, data) {
  const p = online.get(socketId);
  if (!p || !data) return;
  const x = Number(data.x), y = Number(data.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  const now = Date.now();
  const dt = Math.max(0.05, (now - p.lastMoveAt) / 1000);
  const dist = Math.hypot(x - p.x, y - p.y);
  p.lastMoveAt = now;
  // Ignore impossible jumps (teleport hacks, or a stale tab waking up): keep the old position.
  // A coffee boost really does make you faster, so the check allows for it.
  // In a borrowed car you're a bit faster, but you can't leave the drive-through lot.
  const lot = p.car ? DRIVE_THRU?.drive.lot : null;
  const max = p.car ? DRIVE_THRU.drive.carSpeed * 1.6 : MAX_SPEED * speedOf(getPlayer(p.playerId));
  const outside = lot && (x < lot.x - 30 || x > lot.x + lot.w + 30 || y < lot.y - 30 || y > lot.y + lot.h + 30);
  if (dist > max * dt + 40 || outside) {
    io.sockets.sockets.get(socketId)?.emit("world:correct", { x: Math.round(p.x), y: Math.round(p.y) });
    return;
  }
  ({ x: p.x, y: p.y } = clampToWorld(x, y, p)); // (a step never leaves the region you're in)
  trackMove(socketId, p.x, p.y);
  p.flip = Boolean(data.flip);
  p.moving = Boolean(data.moving);
  dirty.add(socketId);
}

/** Get into / out of a borrowed car (checked by server/driveThru.js); everyone sees the car. */
export function setCar(socketId, on) {
  const p = online.get(socketId);
  if (!p) return false;
  p.car = Boolean(on);
  io.to("town").emit("world:updated", publicView(p));
  return true;
}
export const inCar = socketId => Boolean(online.get(socketId)?.car);

/** The server's copy of where a player is (or null). */
export function positionOf(socketId) {
  const p = online.get(socketId);
  return p ? { x: p.x, y: p.y } : null;
}

/** Proximity chat: only players within CHAT_RANGE hear it (and nobody who blocked / was blocked). */
export function handleChat(socketId, text) {
  const from = online.get(socketId);
  if (!from) return { error: "not in town" };
  const clean = String(text ?? "").replace(/\s+/g, " ").trim().slice(0, CHAT_MAX);
  if (!clean) return { error: "empty" };
  const now = Date.now();
  if (now - from.lastChatAt < CHAT_COOLDOWN_MS) return { error: "slow down" };
  from.lastChatAt = now;

  const msg = { from: from.publicId, name: getPlayer(from.playerId)?.name, text: clean, at: now };
  const line = { fromId: from.playerId, name: msg.name, text: clean, at: now, channel: "town" };
  recordHeard(from.playerId, line);
  let heardBy = 0;
  for (const [sid, p] of online) {
    if (sid === socketId) continue;
    if (Math.hypot(p.x - from.x, p.y - from.y) > CHAT_RANGE) continue;
    if (eitherBlocked(from, p)) continue;
    io.sockets.sockets.get(sid)?.emit("chat:message", msg);
    recordHeard(p.playerId, line);         // so a report can include what was said
    recordExchange(from.playerId, p.playerId); // so a guide's help can be recognised
    heardBy++;
  }
  io.sockets.sockets.get(socketId)?.emit("chat:message", { ...msg, heardBy });
  return { heardBy };
}

/** For co-op invites: both players' presence, if they're close enough and haven't blocked each other. */
export function coopPair(socketId, targetPublicId) {
  const from = online.get(socketId);
  const entry = [...online.entries()].find(([, p]) => p.publicId === targetPublicId);
  if (!from || !entry) return { error: "offline" };
  const [toSocketId, to] = entry;
  if (toSocketId === socketId) return { error: "self" };
  if (eitherBlocked(from, to)) return { error: "blocked" };
  if (Math.hypot(from.x - to.x, from.y - to.y) > CHAT_RANGE * 1.5) return { error: "far" };
  return {
    from: { socketId, playerId: from.playerId, publicId: from.publicId },
    to: { socketId: toSocketId, playerId: to.playerId, publicId: to.publicId },
  };
}

export function setBlocked(socketId, targetPublicId, blocked) {
  const p = online.get(socketId);
  if (!p || typeof targetPublicId !== "string" || targetPublicId === p.publicId) return null;
  const list = new Set(getPlayer(p.playerId)?.blocked || []);
  if (blocked) list.add(targetPublicId); else list.delete(targetPublicId);
  updatePlayer(p.playerId, { blocked: [...list] });
  // Blocking the person you're chatting with ends the chat (they're told it ended, not that they were blocked).
  if (blocked && dms.has(p.playerId) && publicIdOf(dms.get(p.playerId).with) === targetPublicId) dmEnd(p.playerId, "left");
  return { blocked: [...list] };
}

// ---------------------------------------------------------------- friends
const presenceOf = playerId => [...online.entries()].find(([, p]) => p.playerId === playerId) || null;
export const isOnline = playerId => Boolean(presenceOf(playerId));

/** One friend (or partner) as the friends panel shows them. */
export function personView(playerId) {
  const player = getPlayer(playerId);
  if (!player) return null;
  const entry = presenceOf(playerId);
  return {
    id: publicIdOf(playerId),
    name: player.name,
    native: player.native, target: player.target, level: player.level,
    badges: player.badges || [],
    shownBadge: shownBadgeOf(player),
    guide: player.guide ? guideTitle(player) || "on" : null,
    newcomer: isNewcomer(player),
    online: Boolean(entry),
    place: entry ? placeOf(entry[1].x, entry[1].y).id : player.lastPlace || null,
    lastSeen: entry ? null : player.lastSeen || null,
  };
}

/** Everything the friends panel needs. */
export function friendsView(playerId) {
  const me = getPlayer(playerId);
  if (!me) return null;
  const friends = (me.friends || []).map(personView).filter(Boolean)
    .sort((a, b) => Number(b.online) - Number(a.online) || (b.lastSeen || 0) - (a.lastSeen || 0));
  const requests = (me.friendRequests || []).map(personView).filter(Boolean);
  const recent = (me.recentPartners || []).map(r => ({ ...personView(r.playerId), at: r.at, friend: areFriends(playerId, r.playerId) }))
    .filter(r => r.name);
  // Guides who are online right now (for newcomers looking for help).
  const guides = [...online.values()].filter(p => p.playerId !== playerId && getPlayer(p.playerId)?.guide)
    .map(p => personView(p.playerId)).filter(g => !(me.blocked || []).includes(g.id));
  return {
    friends, requests, recent, guides,
    inviteCode: inviteCodeOf(playerId),
    me: { guide: Boolean(me.guide), canGuide: canGuide(me), title: guideTitle(me), helped: (me.guideHelped || []).length, newcomer: isNewcomer(me) },
  };
}

/** The server moves a player (the subway): no speed check; research knows how they got there. */
export function moveTo(socketId, x, y, reason) {
  const me = online.get(socketId);
  if (!me) return null;
  if (me.car) setCar(socketId, false);
  ({ x: me.x, y: me.y } = clampToWorld(x, y));
  me.lastMoveAt = Date.now();
  dirty.add(socketId);
  trackMove(socketId, me.x, me.y, reason);
  io.sockets.sockets.get(socketId)?.emit("world:teleport", { x: Math.round(me.x), y: Math.round(me.y), quiet: true });
  return { x: Math.round(me.x), y: Math.round(me.y) };
}

/** Tell a player's open tab something (if they're online). */
export function notifyPlayer(playerId, event, data) {
  const entry = presenceOf(playerId);
  if (entry) io.sockets.sockets.get(entry[0])?.emit(event, data);
  return Boolean(entry);
}

const lastJump = new Map();
/** "Go to friend": the server moves you next to them (so the speed check isn't fooled by the client). */
export function goTo(socketId, targetPlayerId) {
  const me = online.get(socketId);
  const entry = presenceOf(targetPlayerId);
  if (!me) return { error: "not in town" };
  if (!entry) return { error: "offline" };
  if (eitherBlocked(me, entry[1])) return { error: "blocked" };
  const now = Date.now();
  if (now - (lastJump.get(socketId) || 0) < 5000) return { error: "slow down" };
  lastJump.set(socketId, now);
  const t = entry[1];
  if (me.car) setCar(socketId, false); // the borrowed car stays at the drive-through
  ({ x: me.x, y: me.y } = clampToWorld(t.x + (Math.random() < 0.5 ? -26 : 26), t.y + 22));
  me.lastMoveAt = now;
  dirty.add(socketId);
  trackMove(socketId, me.x, me.y, "friend");
  io.sockets.sockets.get(socketId)?.emit("world:teleport", { x: Math.round(me.x), y: Math.round(me.y) });
  return { x: Math.round(me.x), y: Math.round(me.y) };
}

// ---------------------------------------------------------------- direct chats (two players)
// One conversation at a time per player. Either side can end it; going offline or blocking ends it
// too. Lines go into the same "heard" log as town chat, so a report can include them.
const dms = new Map(); // playerId -> { with: playerId, id, lastAt }

const nameOf = playerId => getPlayer(playerId)?.name || "?";
function emitTo(playerId, event, data) {
  for (const [sid, p] of online) if (p.playerId === playerId) io.sockets.sockets.get(sid)?.emit(event, data);
}

/** Start a chat with another player (who must be in town, not blocked, and not already chatting). */
export function dmOpen(socketId, targetPublicId) {
  const from = online.get(socketId);
  if (!from) return { error: "not in town" };
  const entry = [...online.values()].find(p => p.publicId === targetPublicId);
  if (!entry) return { error: "offline" };
  if (entry.playerId === from.playerId) return { error: "self" };
  if (eitherBlocked(from, entry) || getPlayer(entry.playerId)?.adult === false) return { error: "blocked" }; // under-18s don't get chats
  const mine = dms.get(from.playerId);
  if (mine?.with === entry.playerId) return { id: mine.id, with: { id: entry.publicId, name: nameOf(entry.playerId) } };
  if (dms.has(entry.playerId)) return { error: "busy" };
  if (mine) dmEnd(from.playerId, "left"); // starting a new chat leaves the old one
  const id = crypto.randomBytes(6).toString("hex");
  dms.set(from.playerId, { with: entry.playerId, id, lastAt: 0 });
  dms.set(entry.playerId, { with: from.playerId, id, lastAt: 0 });
  emitTo(entry.playerId, "dm:started", { id, with: { id: from.publicId, name: nameOf(from.playerId) }, byThem: true });
  return { id, with: { id: entry.publicId, name: nameOf(entry.playerId) } };
}

export function dmSay(socketId, text) {
  const from = online.get(socketId);
  const dm = from && dms.get(from.playerId);
  if (!dm) return { error: "ended" };
  const clean = String(text ?? "").replace(/\s+/g, " ").trim().slice(0, CHAT_MAX);
  if (!clean) return { error: "empty" };
  const now = Date.now();
  if (now - dm.lastAt < CHAT_COOLDOWN_MS) return { error: "slow down" };
  dm.lastAt = now;
  const msg = { id: dm.id, from: from.publicId, name: nameOf(from.playerId), text: clean, at: now };
  const line = { fromId: from.playerId, name: msg.name, text: clean, at: now, channel: "dm" };
  recordHeard(from.playerId, line);
  recordHeard(dm.with, line);
  recordExchange(from.playerId, dm.with);
  emitTo(dm.with, "dm:message", msg);
  emitTo(from.playerId, "dm:message", msg); // (the sender's other tabs too)
  return { ok: true };
}

/** Two players who may deal with each other directly (photocard trades): same rules as a chat. */
export function peerCheck(socketId, targetPublicId) {
  const from = online.get(socketId);
  if (!from) return { error: "not in town" };
  const entry = [...online.values()].find(p => p.publicId === targetPublicId);
  if (!entry) return { error: "offline" };
  if (entry.playerId === from.playerId) return { error: "self" };
  if (eitherBlocked(from, entry) || getPlayer(entry.playerId)?.adult === false) return { error: "blocked" };
  return { me: from.playerId, them: entry.playerId, myPublic: from.publicId, theirPublic: entry.publicId };
}
/** A line one player sent another outside the town chat (kept for reports, like chats). */
export function recordLine(fromId, toId, text, channel) {
  const line = { fromId, name: nameOf(fromId), text, at: Date.now(), channel };
  recordHeard(fromId, line);
  recordHeard(toId, line);
  recordExchange(fromId, toId);
}
export { emitTo, nameOf };
export const publicIdOfPlayer = playerId => presenceOf(playerId)?.[1].publicId || null;
// Other modules can react when a player leaves town (e.g. end their trade, leave the fan-sign line).
const leaveHooks = new Set();
export const onLeaveTown = fn => leaveHooks.add(fn);

/** End this player's chat. reason: "left" (closed it), "offline" (left town). */
export function dmEnd(playerId, reason = "left") {
  const dm = dms.get(playerId);
  if (!dm) return { error: "ended" };
  dms.delete(playerId);
  dms.delete(dm.with);
  emitTo(dm.with, "dm:ended", { id: dm.id, reason, name: nameOf(playerId) });
  emitTo(playerId, "dm:ended", { id: dm.id, reason: "you" });
  return { ok: true };
}

/** Players in town within `r` of a map point: [{ playerId, socketId, x, y }]. */
export function playersNear(x, y, r) {
  return [...online.entries()].filter(([, p]) => Math.hypot(p.x - x, p.y - y) <= r)
    .map(([socketId, p]) => ({ playerId: p.playerId, socketId, x: p.x, y: p.y }));
}

/** Everyone in town (one entry per player). */
export function onlinePlayerIds() {
  return [...new Set([...online.values()].map(p => p.playerId))];
}
