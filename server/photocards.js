// Photocards (shared/kpop.js): one random member card in every album bought at Bom Records, a signed
// polaroid from the fan-sign, and trades between players.
//
// A trade: one player proposes it to another (from their player card); once accepted, both pick which
// of their cards to offer and talk it over in the trade chat. The trade has to be negotiated: each
// player must send at least one message, and a player learning Korean at least one message in
// Korean (Hangul) before they can confirm. Changing an offer resets both confirmations. When both
// have confirmed, the server checks that each card still belongs to its owner and swaps them in one go.
//
// The same trades work for Little Tokyo's "Lantern Fox Patrol" goods (kind "goods": can badges and
// Ichiban Kuji prizes, server/anime.js), the 譲/求 way: there a learner of Japanese can only confirm
// once BOTH sides have sent a message in Japanese (kana, or kanji; for a Chinese speaker, kana).
import crypto from "node:crypto";
import { getPlayer, updatePlayer } from "./store.js";
import { logEvent, pseudonym } from "./analytics.js";
import { award } from "./badges.js";
import { PHOTOCARDS, photocardById, MEMBERS, HANGUL } from "../shared/kpop.js";
import { goodById, isJapanese } from "../shared/anime.js";
import { peerCheck, recordLine, emitTo, nameOf, publicIdOfPlayer, onLeaveTown } from "./multiplayer.js";

const MAX_CARDS = 200;
const MAX_OFFER = 6;
const CHAT_MAX = 200;
const CHAT_GAP_MS = 800;
const newUid = () => `c${Date.now().toString(36)}${crypto.randomBytes(3).toString("hex")}`;

/** Add a card to a player's binder. Returns the card entry. */
export function giveCard(playerId, cardId, source) {
  const player = getPlayer(playerId);
  if (!player || !photocardById(cardId)) return null;
  const entry = { uid: newUid(), id: cardId, at: Date.now() };
  const cards = [...(player.photocards || []), entry].slice(-MAX_CARDS);
  updatePlayer(playerId, { photocards: cards });
  logEvent(playerId, "photocard_get", { card: cardId, source });
  return entry;
}

/** A random member's card from an album version. */
export function drawCard(version) {
  const m = MEMBERS[Math.floor(Math.random() * MEMBERS.length)];
  return PHOTOCARDS.find(c => c.version === version && c.member === m.id)?.id || null;
}

// ---------------------------------------------------------------- trades
// What can be traded. field: where it's kept on the player; lang / script: the language rule
// ("self": a learner of that language writes in it; "both": a learner can confirm once both sides have).
const KINDS = {
  photocard: { field: "photocards", valid: photocardById, lang: "ko", script: (text) => HANGUL.test(text), rule: "self", event: "photocard_trade" },
  goods: { field: "goods", valid: goodById, lang: "ja", script: (text, native) => isJapanese(text, native), rule: "both", event: "goods_trade" },
};
const kindOf = t => KINDS[t.kind] || KINDS.photocard;

const trades = new Map();   // tradeId -> trade
const tradeOf = new Map();  // playerId -> tradeId
const sideOf = (t, playerId) => (t.a === playerId ? "a" : t.b === playerId ? "b" : null);
const other = side => (side === "a" ? "b" : "a");

/** What each side may see: both offers (card ids), who has confirmed, and what's still needed to confirm. */
function view(t, forPlayer) {
  const me = sideOf(t, forPlayer), them = other(me);
  const K = kindOf(t);
  const cardsOf = side => t.offer[side].map(uid => ({ uid, id: (getPlayer(t[side])[K.field] || []).find(c => c.uid === uid)?.id })).filter(c => c.id);
  return {
    id: t.id,
    kind: t.kind,
    status: t.status,
    with: { id: publicIdOfPlayer(t[them]), name: nameOf(t[them]) },
    mine: cardsOf(me),
    theirs: cardsOf(them),
    confirmed: { me: t.confirmed[me], them: t.confirmed[them] },
    needs: needsOf(t, me),
    theirNeeds: needsOf(t, them),
  };
}

/**
 * What a side still has to do before they may confirm: [] or some of "message", "korean" (photocards:
 * a learner of Korean writes in Korean), "japanese" / "partnerJapanese" (goods: a learner of Japanese
 * waits until both sides have written in Japanese).
 */
function needsOf(t, side) {
  const K = kindOf(t);
  const out = [];
  if (!t.said[side]) out.push("message");
  if (getPlayer(t[side])?.target !== K.lang) return out;
  if (K.rule === "self") { if (!t.korean[side]) out.push("korean"); return out; }
  if (!t.korean[side]) out.push("japanese");
  if (!t.korean[other(side)]) out.push("partnerJapanese");
  return out;
}

function push(t) {
  for (const side of ["a", "b"]) emitTo(t[side], "trade:state", view(t, t[side]));
}

function end(t, reason, by = null) {
  t.status = reason === "done" ? "done" : "ended";
  push(t);
  for (const side of ["a", "b"]) if (tradeOf.get(t[side]) === t.id) tradeOf.delete(t[side]);
  trades.delete(t.id);
  if (reason !== "done") logEvent(by || t.a, `${kindOf(t).event}_cancel`, { trade: t.id, reason, talked: t.said.a || t.said.b, offered: t.offer.a.length + t.offer.b.length, minutes: Math.round((Date.now() - t.at) / 6000) / 10 });
  if (by) emitTo(t[other(sideOf(t, by))], "trade:ended", { reason, name: nameOf(by) });
}

export function propose(socketId, targetPublicId, kind = "photocard") {
  if (!KINDS[kind]) kind = "photocard";
  const peer = peerCheck(socketId, targetPublicId);
  if (peer.error) return peer;
  if (tradeOf.has(peer.me)) return { error: "busy-self" };
  if (tradeOf.has(peer.them)) return { error: "busy" };
  const t = { id: crypto.randomBytes(6).toString("hex"), kind, a: peer.me, b: peer.them, status: "invited", offer: { a: [], b: [] },
    confirmed: { a: false, b: false }, said: { a: false, b: false }, korean: { a: false, b: false }, lastAt: { a: 0, b: 0 }, at: Date.now() };
  trades.set(t.id, t);
  tradeOf.set(t.a, t.id);
  tradeOf.set(t.b, t.id);
  emitTo(t.b, "trade:invite", { id: t.id, kind, from: { id: peer.myPublic, name: nameOf(t.a) } });
  const L = KINDS[kind].lang;
  logEvent(t.a, `${KINDS[kind].event}_propose`, { trade: t.id, with: pseudonym(t.b), ...(kind === "goods"
    ? { learnsJapanese: getPlayer(t.a)?.target === L, partnerLearnsJapanese: getPlayer(t.b)?.target === L }
    : { learnsKorean: getPlayer(t.a)?.target === L, partnerLearnsKorean: getPlayer(t.b)?.target === L }) });
  return { trade: view(t, t.a) };
}

function mine(playerId, id) {
  const t = trades.get(id || tradeOf.get(playerId));
  return t && sideOf(t, playerId) ? t : null;
}

export function answer(playerId, { id, accept }) {
  const t = mine(playerId, id);
  if (!t || t.status !== "invited" || sideOf(t, playerId) !== "b") return { error: "ended" };
  if (!accept) { end(t, "declined", playerId); return { ok: true }; }
  t.status = "open";
  logEvent(playerId, `${kindOf(t).event}_accept`, { trade: t.id, seconds: Math.round((Date.now() - t.at) / 1000) });
  push(t);
  return { trade: view(t, playerId) };
}

export function setOffer(playerId, { uids }) {
  const t = mine(playerId);
  if (!t || t.status !== "open") return { error: "ended" };
  const side = sideOf(t, playerId);
  const owned = new Set((getPlayer(playerId)[kindOf(t).field] || []).map(c => c.uid));
  const clean = [...new Set((Array.isArray(uids) ? uids : []).map(String))].filter(u => owned.has(u)).slice(0, MAX_OFFER);
  t.offer[side] = clean;
  t.confirmed = { a: false, b: false }; // any change means both look again
  push(t);
  return { trade: view(t, playerId) };
}

export function say(playerId, { text }) {
  const t = mine(playerId);
  if (!t || t.status !== "open") return { error: "ended" };
  const side = sideOf(t, playerId);
  const clean = String(text ?? "").replace(/\s+/g, " ").trim().slice(0, CHAT_MAX);
  if (!clean) return { error: "empty" };
  if (Date.now() - t.lastAt[side] < CHAT_GAP_MS) return { error: "slow down" };
  t.lastAt[side] = Date.now();
  t.said[side] = true;
  // (t.korean: whether that side has written in the trade's language: Korean for photocards, Japanese for goods)
  const inLang = kindOf(t).script(clean, getPlayer(playerId)?.native);
  if (inLang) t.korean[side] = true;
  recordLine(playerId, t[other(side)], clean, "trade");
  logEvent(playerId, `${kindOf(t).event}_message`, { trade: t.id, [t.kind === "goods" ? "japanese" : "korean"]: inLang, target: getPlayer(playerId)?.target });
  const msg = { from: publicIdOfPlayer(playerId), name: nameOf(playerId), text: clean, at: Date.now() };
  for (const s of ["a", "b"]) emitTo(t[s], "trade:message", msg);
  push(t);
  return { ok: true };
}

export function confirm(playerId) {
  const t = mine(playerId);
  if (!t || t.status !== "open") return { error: "ended" };
  const side = sideOf(t, playerId);
  if (needsOf(t, side).length) return { error: "needs", needs: needsOf(t, side) };
  if (!t.offer.a.length && !t.offer.b.length) return { error: "empty" };
  t.confirmed[side] = true;
  if (!(t.confirmed.a && t.confirmed.b)) { push(t); return { trade: view(t, playerId) }; }
  // Both agreed: check ownership again and swap in one go.
  const K = kindOf(t);
  const pa = getPlayer(t.a), pb = getPlayer(t.b);
  const ca = pa[K.field] || [], cb = pb[K.field] || [];
  const giveA = ca.filter(c => t.offer.a.includes(c.uid)), giveB = cb.filter(c => t.offer.b.includes(c.uid));
  if (giveA.length !== t.offer.a.length || giveB.length !== t.offer.b.length) {
    t.offer = { a: giveA.map(c => c.uid), b: giveB.map(c => c.uid) };
    t.confirmed = { a: false, b: false };
    push(t);
    return { error: "changed" };
  }
  updatePlayer(t.a, { [K.field]: [...ca.filter(c => !t.offer.a.includes(c.uid)), ...giveB.map(c => ({ ...c, at: Date.now() }))] });
  updatePlayer(t.b, { [K.field]: [...cb.filter(c => !t.offer.b.includes(c.uid)), ...giveA.map(c => ({ ...c, at: Date.now() }))] });
  for (const [who, gave, got] of [[t.a, giveA, giveB], [t.b, giveB, giveA]]) {
    const wrote = who === t.a ? t.korean.a : t.korean.b;
    logEvent(who, K.event, { trade: t.id, with: pseudonym(who === t.a ? t.b : t.a), gave: gave.map(c => c.id), got: got.map(c => c.id),
      ...(t.kind === "goods" ? { learnsJapanese: getPlayer(who)?.target === "ja", japaneseMessages: wrote, bothJapanese: t.korean.a && t.korean.b,
        gachaItems: [...gave, ...got].filter(c => c.id.startsWith("gc-")).length } // capsule toys from the gacha machines
        : { learnsKorean: getPlayer(who)?.target === "ko", koreanMessages: wrote }),
      minutes: Math.round((Date.now() - t.at) / 6000) / 10 });
  }
  end(t, "done");
  for (const who of [t.a, t.b]) award(who, "trader");
  return { done: true, parties: [t.a, t.b] };
}

export function cancel(playerId) {
  const t = mine(playerId);
  if (!t) return { ok: true };
  end(t, "left", playerId);
  return { ok: true };
}

// (registered once every module has loaded: multiplayer.js and this file import each other)
queueMicrotask(() => onLeaveTown(playerId => { const t = mine(playerId); if (t) end(t, "offline", playerId); }));
