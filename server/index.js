import express from "express";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Server } from "socket.io";
import { config } from "./config.js";
import { logError, installCrashLogging } from "./safeLog.js";
installCrashLogging(); // crashes are logged without headers or keys
import { registerDevTools } from "./devTools.js";
import { validZone } from "../shared/gacha.js";
import { upsertPlayer, getPlayer, updatePlayer } from "./store.js";
import { createAccount, login, resume, logout, hasAccount, usernameOf } from "./accounts.js";
import { logEvent, pseudonym } from "./analytics.js";
import { researchState, setAdult, setConsent, submitSurvey } from "./research.js";
import { mountAdmin } from "./admin.js";
import crypto from "node:crypto";
import { LANGUAGES, LEVELS, AVATAR_COLORS } from "../shared/world.js";
import { servePlaces } from "./places.js";
import { cultureTipsOf } from "../shared/places.js";
import { enterCar, exitCar, stationFor, isDriveNpc } from "./driveThru.js";
import { FAN_NPC, join as joinFanSign, leave as leaveFanSign, canTalk as fanSignTurn, queueState as fanSignState } from "./fanSign.js";
import * as trade from "./photocards.js";
import {
  npcIsAvailable, openConversation, say, hint, culture, improve, closeConversation, closeAllFor, isTalking, eventCulture,
  ramenHandOver,
} from "./npcBrain.js";
import { publicState, swapTask, focusDistrict, notInterested, setInterests, setTalkingCheck } from "./tasks.js";
import { onDistrictEnter } from "./measure.js";
import { startQuest, pauseQuest, checkArrival } from "./firstWeek.js";
import { updateTutorial } from "./tutorial.js";
import { badgesView, showBadge } from "./badges.js";
import * as subway from "./subway.js";
import * as ramen from "./ramen.js";
import * as gacha from "./gacha.js";
import { db } from "./db.js";
import { residentsView } from "./relationships.js";
import { CHARACTERS } from "../shared/places.js";
import { missionsView, accept as missionAccept, giveUp as missionGiveUp, catchCat } from "./missions.js";
import { lookupWord, translateLine, guessedFirst, vocabList, vocabAdd, vocabRemove, vocabReviewed, expressionViewed, voiceUsed } from "./words.js";
import { initTown, townState, marketOpen } from "./town.js";
import {
  playerByPublicId, requestFriend, respondFriend, removeFriend, redeemInvite, setGuide, thankGuide,
  acceptGuidelines, acceptedGuidelines, report, areFriends,
} from "./social.js";
import { NPCS, CHAT_RANGE, placeOf } from "../shared/world.js";
import { setEquipped, setLook } from "./shop.js";
import { holdItem, useItem, giveToPlayer } from "./deliveries.js";
import * as kmart from "./kmart.js";
import { notebookView, saveSuggestion, deleteEntry } from "./notebook.js";
import { initCoop, invite as coopInvite, respond as coopRespond, say as coopSay, answer as coopAnswer, leave as coopLeave, inCoop, partnerOf } from "./coop.js";
import {
  initMultiplayer, joinWorld, leaveWorld, handleMove, handleChat, setBlocked, broadcastProfile, refreshPlayer, coopPair, emote, positionOf,
  friendsView, notifyPlayer, goTo, isOnline, publicIdOf, dmOpen, dmSay, dmEnd, peerCheck, playersNear, nameOf,
  moveTo,
} from "./multiplayer.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const app = express();
const server = http.createServer(app);
const io = new Server(server);
initMultiplayer(io);
initCoop(io);
initTown(io);

app.set("trust proxy", 1); // behind Render / Railway / a tunnel
app.get("/healthz", (_req, res) => res.send("ok"));
mountAdmin(app);
servePlaces(app); // the browser's copy of places/*.js (without personas or task instructions)
app.use(express.static(path.join(root, "public")));
app.use("/shared", express.static(path.join(root, "shared")));
app.get("/vendor/phaser.min.js", (_req, res) =>
  res.sendFile(path.join(root, "node_modules/phaser/dist/phaser.min.js")));

// Validate a profile coming from the browser. Returns a clean profile or null.
function cleanProfile(p) {
  if (!p || typeof p !== "object") return null;
  const id = String(p.id || "").slice(0, 64);
  const name = String(p.name || "").trim().slice(0, 20);
  const native = LANGUAGES[p.native] ? p.native : null;
  const level = LEVELS.some(l => l.id === Number(p.level)) ? Number(p.level) : null;
  const color = AVATAR_COLORS.includes(p.color) ? p.color : AVATAR_COLORS[0];
  // Older profiles had no target: English and Chinese speakers learned each other's language.
  const wanted = p.target ?? (native === "en" ? "zh" : "en");
  const target = LANGUAGES[wanted] && wanted !== native ? wanted : null;
  if (!/^[\w-]{8,64}$/.test(id) || !name || !native || !target || !level) return null;
  return { id, name, native, target, level, color };
}

// Chatting with other players (town chat, co-op) is for adults: asked once, before the first chat.
function adultOnly(playerId) {
  const adult = getPlayer(playerId)?.adult;
  return adult === true ? null : { error: adult === false ? "minor" : "age" };
}

// What the browser keeps about its player (never the password; the token is the login).
const profileOf = player => ({
  id: player.id, name: player.name, native: player.native, target: player.target, level: player.level, color: player.color,
  username: usernameOf(player.id),
});

setTalkingCheck((playerId, npcId) => isTalking(playerId, npcId)); // (a task you're talking about is never tidied away)
// Walking (or riding) into a district: tasks there first (server/tasks.js), and the browser gets the new list.
onDistrictEnter((playerId, district) => { if (focusDistrict(playerId, district)) notifyPlayer(playerId, "player:state", { state: publicState(playerId) }); });

io.on("connection", socket => {
  const signIn = (player, how) => {
    socket.data.playerId = player.id;
    socket.data.name = player.name;
    console.log(`[join] ${player.name} (${player.native} → ${player.target}, L${player.level}) via ${how}`);
    broadcastProfile(socket.id); // if already in town, others see the new name/color/badges
    return { profile: profileOf(player), state: publicState(player.id), research: researchState(player) };
  };
  const reply = (fn) => async (payload, cb) => {
    if (typeof cb !== "function") return;
    try {
      const res = await fn(payload || {});
      cb(res?.error ? { ok: false, ...res } : { ok: true, ...res });
    } catch (err) {
      logError("[auth]", err);
      cb({ ok: false, error: "server error" });
    }
  };
  const connectionKey = socket.handshake.address || socket.id;

  // ---- accounts: register, log in, resume a saved session, claim an old player, log out
  socket.on("auth:register", reply(async ({ username, password, profile }) => {
    const clean = cleanProfile({ ...profile, id: `p-${crypto.randomUUID()}` });
    if (!clean) return { error: "invalid profile" };
    const res = await createAccount(clean.id, username, password);
    if (res.error) return res;
    const player = upsertPlayer(clean);
    logEvent(player.id, "signup");
    return { token: res.token, ...signIn(player, "sign-up") };
  }));
  socket.on("auth:login", reply(async ({ username, password }) => {
    const res = await login(username, password, connectionKey);
    if (res.error) return res;
    const player = getPlayer(res.playerId);
    if (!player) return { error: "wrong" };
    logEvent(player.id, "login");
    return { token: res.token, ...signIn(player, "login") };
  }));
  socket.on("auth:resume", reply(async ({ token }) => {
    const id = resume(token);
    const player = id && getPlayer(id);
    return player ? signIn(player, "saved session") : { error: "expired" };
  }));
  // Players from before accounts: keep their progress by choosing a username and password.
  socket.on("auth:claim", reply(async ({ username, password }) => {
    const id = socket.data.playerId;
    if (!id) return { error: "no profile" };
    const res = await createAccount(id, username, password);
    if (res.error) return res;
    logEvent(id, "account_claimed");
    return { token: res.token, profile: profileOf(getPlayer(id)) };
  }));
  socket.on("auth:logout", reply(async ({ token }) => { logout(token); return {}; }));

  // Edit your profile (name, languages, level, colour). Before accounts existed, this was also how
  // players identified themselves; that still works for old players without an account, but new
  // players must sign up, and a player with an account must log in first.
  socket.on("profile:save", reply(async profile => {
    const clean = cleanProfile(profile);
    if (!clean) return { error: "invalid profile" };
    const signedIn = socket.data.playerId;
    if (signedIn && signedIn !== clean.id) return { error: "not yours" };
    if (!signedIn) {
      if (!getPlayer(clean.id)) return { error: "sign up" };
      if (hasAccount(clean.id)) return { error: "log in" };
    }
    const player = upsertPlayer(clean);
    return signIn(player, signedIn ? "profile edit" : "old profile");
  }));

  // ---- research consent, the confidence survey, the age question
  socket.on("research:state", reply(async () => (socket.data.playerId ? { research: researchState(getPlayer(socket.data.playerId)) } : { error: "no profile" })));
  socket.on("age:set", reply(async ({ adult }) => (socket.data.playerId ? { research: setAdult(socket.data.playerId, adult) } : { error: "no profile" })));
  socket.on("research:consent", reply(async ({ consent, adult }) => {
    const id = socket.data.playerId;
    if (!id) return { error: "no profile" };
    if (adult !== undefined && getPlayer(id).adult == null) setAdult(id, adult);
    return { research: setConsent(id, consent) };
  }));
  socket.on("research:survey", reply(async answers => {
    const id = socket.data.playerId;
    if (!id) return { error: "no profile" };
    const res = submitSurvey(id, answers);
    return res.error ? res : { research: res };
  }));

  // ---- NPC dialogue
  const withPlayer = handler => async (payload, reply) => {
    if (typeof reply !== "function") return;
    const playerId = socket.data.playerId;
    if (!playerId) return reply({ ok: false, error: "no profile" });
    try {
      const result = await handler(playerId, payload || {});
      reply(result?.error ? { ok: false, ...result } : { ok: true, ...result });
    } catch (err) {
      logError("[npc] handler error:", err);
      reply({ ok: false, error: "server error" });
    }
  };

  socket.on("npc:open", withPlayer(async (playerId, { npcId }) => {
    if (!npcIsAvailable(npcId)) return { error: "unavailable" };
    if (NPCS.find(n => n.id === npcId)?.event === "market" && !marketOpen()) return { error: "unavailable" };
    if (inCoop(socket.id)) return { error: "coop" };
    // The drive-through crew is only reached from the speaker box or the window (or on foot there).
    const station = isDriveNpc(npcId) ? stationFor(socket.id) : null;
    if (isDriveNpc(npcId) && !station) return { error: "far" };
    if (npcId === FAN_NPC && !fanSignTurn(socket.id, playerId)) return { error: "queue" }; // only the fan at the front of the line
    const res = await openConversation(playerId, npcId, { station });
    if (station && res && !res.error) logEvent(playerId, "drivethru_station", { station });
    if (res && !res.error) logEvent(playerId, "conversation", { npcId });
    return res || { error: "unavailable" };
  }));
  // The drive-through: borrow a car at the parking spot, get out again; tips and honks are noted for research.
  socket.on("car:enter", withPlayer(playerId => enterCar(socket.id, playerId)));
  socket.on("car:exit", withPlayer(playerId => exitCar(socket.id, playerId)));
  socket.on("drivethru:note", withPlayer((playerId, { what, id } = {}) => {
    if (!["honk", "queue"].includes(what)) return { error: "invalid" };
    logEvent(playerId, `drivethru_${what}`, { id: typeof id === "string" ? id.slice(0, 40) : null });
    return { ok: true };
  }));
  // A culture-tip card from a place's config was shown (places/<id>.js → cultureTips).
  socket.on("tip:shown", withPlayer((playerId, { place, id } = {}) => {
    const tip = cultureTipsOf(String(place)).find(t => t.id === id);
    if (!tip) return { error: "invalid" };
    logEvent(playerId, "culture_tip", { place, id });
    return { ok: true };
  }));
  socket.on("npc:say", withPlayer(async (playerId, { npcId, text }) => {
    const res = await say(playerId, npcId, text);
    if (res?.purchase?.ok || res?.rental?.ok || res?.delivered?.length) broadcastProfile(socket.id); // everyone sees the new outfit
    return res;
  }));
  socket.on("outfit:set", withPlayer((playerId, { itemId, color, wear }) => {
    const equipped = setEquipped(playerId, { itemId, color, wear: wear !== false });
    if (!equipped) return { error: "not owned" };
    broadcastProfile(socket.id);
    return { state: publicState(playerId) };
  }));
  // ---- the bag: hold something, or eat / drink it
  socket.on("bag:hold", withPlayer((playerId, { uid }) => {
    if (!holdItem(playerId, uid || null)) return { error: "not in bag" };
    broadcastProfile(socket.id);
    return { state: publicState(playerId) };
  }));
  socket.on("bag:use", withPlayer((playerId, { uid }) => {
    const res = useItem(playerId, uid);
    if (!res) return { error: "not usable" };
    if (res.notReady) return { error: "notReady", readyAt: res.readyAt };
    broadcastProfile(socket.id);
    emote(socket.id, res.emoji, res.until - Date.now());
    kmart.afterEat(socket.id, playerId, res.id); // eating ramyeon together at Dalbit 24
    return { used: res, state: publicState(playerId) };
  }));
  // Share something from your bag with a player next to you (e.g. the free half of a 1+1).
  socket.on("bag:give", withPlayer((playerId, { uid, to }) => {
    const peer = peerCheck(socket.id, String(to || ""));
    if (peer.error) return peer;
    const me = positionOf(socket.id);
    if (!me || !playersNear(me.x, me.y, CHAT_RANGE / 2).some(p => p.playerId === peer.them)) return { error: "far" }; // hand to hand

    const moved = giveToPlayer(playerId, String(uid || ""), peer.them, nameOf(playerId));
    if (!moved) return { error: "not in bag" };
    broadcastProfile(socket.id);
    notifyPlayer(peer.them, "bag:gift", { from: nameOf(playerId), id: moved.id });
    sendState(peer.them);
    logEvent(playerId, "item_share", { item: moved.id, to: pseudonym(peer.them), place: placeOf(me.x, me.y).id });
    return { ok: true, state: publicState(playerId) };
  }));
  // ---- Dalbit 24 (the convenience store): basket, hot water / microwave
  socket.on("kmart:take", withPlayer((playerId, p) => kmart.take(socket.id, playerId, p || {})));
  socket.on("kmart:drop", withPlayer((playerId, p) => kmart.drop(playerId, p || {})));
  socket.on("kmart:putback", withPlayer(playerId => kmart.putBack(playerId)));
  socket.on("kmart:basket", withPlayer(playerId => ({ basket: kmart.basketOf(playerId) })));
  socket.on("kmart:cook", withPlayer((playerId, { uid }) => {
    const res = kmart.cook(socket.id, playerId, String(uid || ""));
    if (res.error) return res;
    broadcastProfile(socket.id);
    return { ...res, state: publicState(playerId) };
  }));
  socket.on("look:set", withPlayer((playerId, look) => {
    if (!setLook(playerId, look)) return { error: "no profile" };
    broadcastProfile(socket.id);
    return { state: publicState(playerId) };
  }));
  // ---- the phrase notebook
  socket.on("notebook:get", withPlayer(playerId => ({ notebook: notebookView(playerId) })));
  socket.on("notebook:save", withPlayer((playerId, { suggestionId }) => {
    const res = saveSuggestion(playerId, String(suggestionId || ""));
    return res ? { saved: res } : { error: "unknown suggestion" };
  }));
  socket.on("notebook:delete", withPlayer((playerId, { id }) => (deleteEntry(playerId, String(id || "")) ? { notebook: notebookView(playerId) } : { error: "not found" })));
  socket.on("npc:hint", withPlayer((playerId, { npcId }) => hint(playerId, npcId)));
  socket.on("npc:culture", withPlayer((playerId, { npcId }) => culture(playerId, npcId)));
  socket.on("npc:improve", withPlayer((playerId, { npcId, text }) => improve(playerId, npcId, text)));
  // Word lookups, full-sentence translations and the vocabulary book (server/words.js).
  socket.on("word:lookup", withPlayer((playerId, p) => lookupWord(playerId, p)));
  socket.on("line:translate", withPlayer((playerId, p) => translateLine(playerId, p)));
  socket.on("line:guess", withPlayer((playerId, p) => guessedFirst(playerId, p)));
  socket.on("vocab:get", withPlayer(playerId => vocabList(playerId)));
  socket.on("vocab:add", withPlayer((playerId, p) => vocabAdd(playerId, p.word)));
  socket.on("vocab:remove", withPlayer((playerId, p) => vocabRemove(playerId, String(p.id || ""))));
  socket.on("voice:used", withPlayer((playerId, p) => voiceUsed(playerId, p)));
  socket.on("expr:view", withPlayer((playerId, p) => expressionViewed(playerId, p)));
  socket.on("vocab:reviewed", withPlayer((playerId, p) => vocabReviewed(playerId, p)));
  // Notice-board missions (server/missions.js).
  socket.on("mission:get", withPlayer(playerId => ({ view: missionsView(playerId) })));
  socket.on("mission:accept", withPlayer((playerId, p) => missionAccept(playerId, String(p.id || ""))));
  socket.on("mission:giveup", withPlayer((playerId, p) => missionGiveUp(playerId, String(p.id || ""))));
  socket.on("mission:seen", withPlayer((playerId, p) => { logEvent(playerId, "mission_poster", { mission: String(p.id || "").slice(0, 20) }); return {}; }));
  socket.on("mission:catch", withPlayer(playerId => catchCat(socket.id, playerId)));
  // Badges (server/badges.js) and the Town residents page.
  socket.on("badges:get", withPlayer(playerId => ({ badges: badgesView(playerId) })));
  socket.on("badge:show", withPlayer((playerId, p) => {
    const res = showBadge(playerId, String(p.id || "").slice(0, 20));
    if (!res.error) refreshPlayer(playerId);
    return res;
  }));
  socket.on("residents:get", withPlayer(playerId => {
    // (conversations from before "met" was saved: the event log knows who they talked to)
    const talked = new Set(db.prepare("SELECT DISTINCT json_extract(data, '$.npcId') AS npc FROM events WHERE player_id = ? AND type IN ('task_start', 'expression_used')").all(playerId).map(r => r.npc));
    return { residents: residentsView(getPlayer(playerId), CHARACTERS.filter(c => c.person).map(c => c.id), talked) };
  }));
  // Wayfinding: the "I'm lost" button, and the hint arrow that shows by itself after a minute without progress.
  // The subway to Little Tokyo (server/subway.js).
  socket.on("subway:machine", withPlayer(playerId => subway.machine(socket.id, playerId)));
  socket.on("subway:card", withPlayer(playerId => subway.buyCard(socket.id, playerId)));
  socket.on("subway:pay", withPlayer((playerId, p) => subway.pay(socket.id, playerId, { how: p.how, dest: String(p.dest || ""), wrong: p.wrong, seconds: p.seconds })));
  socket.on("subway:board", withPlayer(playerId => subway.board(socket.id, playerId)));
  // Kumomaru Hobby's gacha machines (server/gacha.js): the odds, your 100-yen coins and today's pulls; turning the handle
  socket.on("gacha:view", withPlayer(playerId => gacha.view(socket.id, playerId)));
  socket.on("gacha:pull", withPlayer((playerId, p) => gacha.pull(socket.id, playerId, String(p.machine || ""))));
  // Hoshimaru Ramen's meal-ticket machine (server/ramen.js)
  socket.on("ramen:machine", withPlayer(playerId => ramen.machine(socket.id, playerId)));
  socket.on("ramen:buy", withPlayer((playerId, p) => ramen.buy(socket.id, playerId, String(p.item || ""))));
  // test-only (DEV_TOOLS=1, server/devTools.js), never through the public tunnel: only a browser or script on this computer
  const h = socket.handshake.headers;
  if (config.devTools && !h["cf-connecting-ip"] && !h["x-forwarded-for"] && /^(::1|127\.0\.0\.1|::ffff:127\.0\.0\.1)$/.test(socket.handshake.address)) registerDevTools(socket, withPlayer);
  socket.on("ramen:handTickets", withPlayer(async playerId => { // 食券を渡す (in the chef's conversation)
    const res = await ramenHandOver(playerId);
    if (res?.delivered?.length) broadcastProfile(socket.id);
    return res;
  }));
  socket.on("way:map", withPlayer((playerId, p) => { logEvent(playerId, "map_open", { source: p.source === "name" ? "name" : "button" }); return {}; }));
  socket.on("way:lost", withPlayer((playerId, p) => {
    const pos = positionOf(socket.id);
    const clean = v => String(v ?? "").slice(0, 40) || null;
    logEvent(playerId, "lost_help", { source: ["button", "auto", "map"].includes(p.source) ? p.source : "button", dest: clean(p.dest), task: clean(p.task),
      from: pos ? placeOf(pos.x, pos.y).id : null, distance: Number.isFinite(p.distance) ? Math.round(p.distance) : null });
    return {};
  }));
  socket.on("tasks:get", withPlayer(playerId => ({ state: publicState(playerId) })));
  socket.on("task:swap", withPlayer((playerId, { taskId }) => {
    const task = publicState(playerId)?.tasks.find(t => t.id === taskId);
    if (!task) return { error: "not found" };
    if (isTalking(playerId, task.npcId)) return { error: "talking" };
    const res = swapTask(playerId, taskId);
    return res ? { ...res, state: publicState(playerId) } : { error: "no other task" };
  }));
  // "Not interested": replace the task, and its categories count less for this player (server/tasks.js)
  socket.on("task:notInterested", withPlayer((playerId, { taskId }) => {
    const task = publicState(playerId)?.tasks.find(t => t.id === taskId);
    if (!task) return { error: "not found" };
    if (isTalking(playerId, task.npcId)) return { error: "talking" };
    const res = notInterested(playerId, taskId);
    return res ? { ...res, state: publicState(playerId) } : { error: "no other task" };
  }));
  // interests: the pop-up after the first task, or Profile (multi-select; skippable)
  socket.on("interests:set", withPlayer((playerId, p) => ({ ...setInterests(playerId, p.interests, String(p.source || "")), state: publicState(playerId) })));
  socket.on("npc:close", withPlayer(async (playerId, { npcId }) => {
    // The memory / relationship update runs in the background; a new favour task is pushed when it's ready.
    closeConversation(playerId, npcId).then(res => {
      if (res?.favourTask) socket.emit("player:state", { state: publicState(playerId), note: "favour", npcId });
      if (res?.quest) {
        socket.emit("player:state", { state: publicState(playerId) });
        if (res.quest.finished) broadcastProfile(socket.id); // everyone sees the new badge
      }
    }).catch(err => logError("[npc] close:", err));
    return {};
  }));

  // ---- multiplayer
  socket.on("world:join", withPlayer((playerId, { at, tz }) => {
    const zone = validZone(tz); // the browser's time zone: daily limits (gacha, kuji) start again at the player's midnight
    if (zone && getPlayer(playerId)?.tz !== zone) updatePlayer(playerId, { tz: zone });
    const res = joinWorld(socket, at);
    if (res) logEvent(playerId, "session_start");
    return res || { error: "no profile" };
  }));
  socket.on("move", data => {
    handleMove(socket.id, data);
    // First Week: walking up to the campus gate (checked with the server's own copy of your position).
    const pos = socket.data.playerId && positionOf(socket.id);
    if (pos && checkArrival(socket.data.playerId, pos.x, pos.y)) socket.emit("player:state", { state: publicState(socket.data.playerId) });
  });

  // ---- the guided tutorial (progress and which HUD buttons are shown)
  socket.on("tutorial:update", withPlayer((playerId, p) => {
    const tutorial = updateTutorial(playerId, {
      step: typeof p.step === "string" ? p.step : undefined,
      skip: p.skip === true, done: p.done === true,
      reveal: typeof p.reveal === "string" ? p.reveal : undefined,
    });
    return tutorial ? { tutorial } : { error: "no player" };
  }));

  // ---- First Week quest chain
  socket.on("quest:start", withPlayer(playerId => (startQuest(playerId) ? { state: publicState(playerId) } : { error: "done" })));
  socket.on("quest:pause", withPlayer(playerId => {
    const task = publicState(playerId)?.tasks.find(t => t.quest);
    if (task && isTalking(playerId, task.npcId)) return { error: "talking" };
    return pauseQuest(playerId) ? { state: publicState(playerId) } : { error: "done" };
  }));
  // Town chat and co-op chat need the community guidelines accepted once.
  socket.on("chat:send", withPlayer((playerId, { text }) => adultOnly(playerId) || (acceptedGuidelines(playerId) ? handleChat(socket.id, text) : { error: "guidelines" })));
  // Direct chats between two players (same rules as town chat: 18+, guidelines accepted).
  socket.on("dm:open", withPlayer((playerId, { id }) => adultOnly(playerId) || (acceptedGuidelines(playerId) ? dmOpen(socket.id, String(id || "")) : { error: "guidelines" })));
  socket.on("dm:say", withPlayer((playerId, { text }) => adultOnly(playerId) || (acceptedGuidelines(playerId) ? dmSay(socket.id, text) : { error: "guidelines" })));
  socket.on("dm:close", withPlayer(playerId => dmEnd(playerId, "left")));

  // ---- the STARMILK fan-sign line at Bom Records (server/fanSign.js)
  socket.on("fansign:join", withPlayer(playerId => joinFanSign(socket.id, playerId)));
  socket.on("fansign:leave", withPlayer(playerId => leaveFanSign(playerId)));
  socket.on("fansign:state", withPlayer(playerId => fanSignState(playerId)));

  // ---- photocard trades between two players (server/photocards.js): same rules as a chat
  const sendState = id => notifyPlayer(id, "player:state", { state: publicState(id) });
  socket.on("trade:propose", withPlayer((playerId, { id, kind }) => adultOnly(playerId) || (acceptedGuidelines(playerId) ? trade.propose(socket.id, String(id || ""), kind === "goods" ? "goods" : "photocard") : { error: "guidelines" })));
  socket.on("trade:answer", withPlayer((playerId, p) => trade.answer(playerId, p)));
  socket.on("trade:offer", withPlayer((playerId, p) => trade.setOffer(playerId, p)));
  socket.on("trade:say", withPlayer((playerId, p) => adultOnly(playerId) || (acceptedGuidelines(playerId) ? trade.say(playerId, p) : { error: "guidelines" })));
  socket.on("trade:cancel", withPlayer(playerId => trade.cancel(playerId)));
  socket.on("trade:confirm", withPlayer(playerId => {
    const res = trade.confirm(playerId);
    if (res.done) for (const id of res.parties || []) sendState(id);
    return res;
  }));
  socket.on("guidelines:accept", withPlayer(playerId => acceptGuidelines(playerId)));

  // ---- the town's shared daily goal and the evening market
  // Sound settings (remembered per player).
  socket.on("settings:sound", withPlayer((playerId, s) => {
    const vol = v => Math.max(0, Math.min(1, Number(v) || 0));
    const sound = { music: vol(s.music), ambience: vol(s.ambience), voices: vol(s.voices), muted: Boolean(s.muted), queue: s.queue !== false };
    updatePlayer(playerId, { sound });
    return { sound };
  }));
  socket.on("town:get", withPlayer(() => ({ town: townState() })));
  socket.on("event:culture", withPlayer(async (playerId, { eventId }) => {
    const res = await eventCulture(playerId, String(eventId || ""));
    return res.error ? res : { card: res };
  }));

  // ---- friends, invite links, guides, reports
  const target = id => playerByPublicId(String(id || ""));
  socket.on("friends:get", withPlayer(playerId => ({ view: friendsView(playerId) })));
  socket.on("friend:request", withPlayer((playerId, { id }) => {
    const them = target(id);
    if (!them) return { error: "invalid" };
    const res = requestFriend(playerId, them.id);
    const me = friendsView(playerId);
    if (res.status === "requested") notifyPlayer(them.id, "friend:requested", { name: socket.data.name || "" });
    if (res.status === "friends") notifyPlayer(them.id, "friend:added", { name: socket.data.name || "" });
    return res.error ? res : { ...res, view: me };
  }));
  socket.on("friend:respond", withPlayer((playerId, { id, accept }) => {
    const them = target(id);
    if (!them) return { error: "invalid" };
    const res = respondFriend(playerId, them.id, Boolean(accept));
    if (res.status === "friends") notifyPlayer(them.id, "friend:added", { name: socket.data.name || "" });
    return res.error ? res : { ...res, view: friendsView(playerId) };
  }));
  socket.on("friend:remove", withPlayer((playerId, { id }) => {
    const them = target(id);
    if (!them) return { error: "invalid" };
    removeFriend(playerId, them.id);
    return { view: friendsView(playerId) };
  }));
  socket.on("friend:goto", withPlayer((playerId, { id }) => {
    const them = target(id);
    if (!them) return { error: "invalid" };
    // You can jump to friends, and newcomers can jump to a guide who's on duty.
    if (!areFriends(playerId, them.id) && !them.guide) return { error: "not friends" };
    if (inCoop(socket.id)) return { error: "coop" };
    return goTo(socket.id, them.id);
  }));
  socket.on("invite:redeem", withPlayer((playerId, { code }) => {
    const res = redeemInvite(playerId, code);
    if (res.error) return res;
    notifyPlayer(res.inviterId, "friend:invited", { name: socket.data.name || "", coins: res.inviterCoins });
    notifyPlayer(res.inviterId, "player:state", { state: publicState(res.inviterId) });
    return { name: res.inviterName, coins: res.coins, state: publicState(playerId) };
  }));
  socket.on("guide:set", withPlayer((playerId, { on }) => {
    const res = setGuide(playerId, on);
    if (!res.error) broadcastProfile(socket.id);
    return res;
  }));
  socket.on("guide:thank", withPlayer((playerId, { id }) => {
    const them = target(id);
    if (!them) return { error: "invalid" };
    const res = thankGuide(playerId, them.id);
    if (res.error) return res;
    notifyPlayer(them.id, "guide:thanked", { name: socket.data.name || "", coins: res.coins, title: res.newTitle });
    notifyPlayer(them.id, "player:state", { state: publicState(them.id) });
    for (const [sid, s] of io.sockets.sockets) if (s.data.playerId === them.id) broadcastProfile(sid); // a new title shows on their tag
    return { ok: true };
  }));
  socket.on("player:report", withPlayer((playerId, { id, reason, note, block }) => {
    const them = target(id);
    if (!them) return { error: "invalid" };
    const res = report(playerId, them.id, { reason, note });
    if (res.error) return res;
    if (block) {
      setBlocked(socket.id, publicIdOf(them.id), true);
      if (partnerOf(socket.id)?.publicId === publicIdOf(them.id)) coopLeave(socket.id, "blocked");
    }
    return { ok: true };
  }));
  socket.on("player:block", withPlayer((_playerId, { id, blocked }) => {
    const res = setBlocked(socket.id, id, blocked !== false);
    // Blocking your co-op partner ends the co-op.
    if (res && blocked !== false && partnerOf(socket.id)?.publicId === id) coopLeave(socket.id, "blocked");
    return res || { error: "invalid" };
  }));

  // ---- co-op tasks
  socket.on("coop:invite", withPlayer((playerId, { id }) => {
    const blocked = adultOnly(playerId);
    if (blocked) return blocked;
    const pair = coopPair(socket.id, id);
    if (!pair.error && getPlayer(pair.to.playerId)?.adult !== true) return { error: "partner age" };
    return pair.error ? pair : coopInvite(pair.from, pair.to);
  }));
  socket.on("coop:respond", withPlayer((playerId, { inviteId, accept }) => (accept && adultOnly(playerId)) || coopRespond(socket.id, inviteId, Boolean(accept))));
  socket.on("coop:say", withPlayer((playerId, { text }) => adultOnly(playerId) || (acceptedGuidelines(playerId) ? coopSay(socket.id, text) : { error: "guidelines" })));
  socket.on("coop:answer", withPlayer((playerId, { choice }) => {
    const res = coopAnswer(socket.id, choice);
    return res.correct && !inCoop(socket.id) ? { ...res, state: publicState(playerId) } : res;
  }));
  socket.on("coop:leave", withPlayer(() => coopLeave(socket.id)));

  socket.on("disconnect", () => {
    coopLeave(socket.id, "disconnected");
    leaveWorld(socket.id);
    if (socket.data.playerId) closeAllFor(socket.data.playerId);
  });
});

server.listen(config.port, () => {
  console.log(`Lingua Town running at http://localhost:${config.port}`);
  if (!config.anthropicApiKey) console.log("(no ANTHROPIC_API_KEY set — AI NPCs will use offline replies)");
});
