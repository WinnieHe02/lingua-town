// Social features: friends (requests, invite links, "go to friend"), recent co-op partners, the
// 🧭 guide role for helping newcomers, reports, and the community guidelines. Players are always
// referred to by their public id in the browser; real ids (their "login") stay on the server.
import { getPlayer, updatePlayer, allPlayers } from "./store.js";
import { db } from "./db.js";
import { logEvent } from "./analytics.js";
import { FW_BADGE } from "../shared/firstWeek.js";

const INVITE_REWARD = 40;        // coins for both players when someone joins with your link
const INVITE_REWARD_LIMIT = 10;  // rewarded invites per inviter
const INVITE_WINDOW_MS = 24 * 60 * 60 * 1000; // only brand-new players can use an invite link
const THANK_REWARD = 15;         // coins for a guide when a newcomer thanks them
const HELP_WINDOW_MS = 15 * 60 * 1000;
const MAX_FRIENDS = 100;
const RECENT_PARTNERS = 10;
const REPORTS_PER_HOUR = 10;
export const REPORT_REASONS = ["rude", "harassment", "spam", "inappropriate", "other"];

let publicIdOf = () => "";
/** multiplayer.js hands over its id hashing (avoids a circular import). */
export function initSocial({ publicId }) { publicIdOf = publicId; }

export const playerByPublicId = publicId => allPlayers().find(p => publicIdOf(p.id) === publicId) || null;
const uniq = list => [...new Set(list)];

// ---------------------------------------------------------------- friends
export const areFriends = (a, b) => (getPlayer(a)?.friends || []).includes(b);

function befriend(a, b) {
  if (!areFriends(a, b)) { logEvent(a, "friend_added"); logEvent(b, "friend_added"); }
  for (const [x, y] of [[a, b], [b, a]]) {
    const p = getPlayer(x);
    updatePlayer(x, {
      friends: uniq([...(p.friends || []), y]).slice(-MAX_FRIENDS),
      friendRequests: (p.friendRequests || []).filter(id => id !== y),
    });
  }
}

/** Ask to be friends. If they already asked you, you're friends straight away. */
export function requestFriend(playerId, targetId) {
  const me = getPlayer(playerId), them = getPlayer(targetId);
  if (!me || !them || playerId === targetId) return { error: "invalid" };
  if (areFriends(playerId, targetId)) return { status: "friends" };
  if ((them.blocked || []).includes(publicIdOf(playerId)) || (me.blocked || []).includes(publicIdOf(targetId))) return { error: "blocked" };
  if ((me.friendRequests || []).includes(targetId)) { befriend(playerId, targetId); return { status: "friends" }; }
  updatePlayer(targetId, { friendRequests: uniq([...(them.friendRequests || []), playerId]).slice(-50) });
  return { status: "requested" };
}

export function respondFriend(playerId, fromId, accept) {
  const me = getPlayer(playerId);
  if (!me || !(me.friendRequests || []).includes(fromId)) return { error: "expired" };
  if (accept) befriend(playerId, fromId);
  else updatePlayer(playerId, { friendRequests: me.friendRequests.filter(id => id !== fromId) });
  return { status: accept ? "friends" : "declined" };
}

export function removeFriend(playerId, friendId) {
  for (const [x, y] of [[playerId, friendId], [friendId, playerId]]) {
    const p = getPlayer(x);
    if (p) updatePlayer(x, { friends: (p.friends || []).filter(id => id !== y) });
  }
  return { status: "removed" };
}

/** Someone you did a co-op task with (shown under "recent partners"). */
export function rememberPartner(playerId, partnerId) {
  const p = getPlayer(playerId);
  if (!p) return;
  const list = (p.recentPartners || []).filter(x => x.playerId !== partnerId);
  updatePlayer(playerId, { recentPartners: [{ playerId: partnerId, at: Date.now() }, ...list].slice(0, RECENT_PARTNERS) });
}

// ---------------------------------------------------------------- invite links
export function inviteCodeOf(playerId) {
  const p = getPlayer(playerId);
  if (!p) return null;
  if (p.inviteCode) return p.inviteCode;
  let code;
  do code = Math.random().toString(36).slice(2, 10); while (allPlayers().some(x => x.inviteCode === code));
  updatePlayer(playerId, { inviteCode: code });
  return code;
}

/** A new player arrived with someone's invite link: they become friends and both get coins. */
export function redeemInvite(playerId, code) {
  const me = getPlayer(playerId);
  const inviter = allPlayers().find(p => p.inviteCode && p.inviteCode === String(code || ""));
  if (!me || !inviter) return { error: "invalid" };
  if (inviter.id === playerId) return { error: "self" };
  if (me.invitedBy) return { error: "used" };
  if (Date.now() - new Date(me.createdAt).getTime() > INVITE_WINDOW_MS) return { error: "not new" };
  befriend(playerId, inviter.id);
  const rewarded = (inviter.invitesRewarded || 0) < INVITE_REWARD_LIMIT;
  updatePlayer(playerId, { invitedBy: inviter.id, coins: (getPlayer(playerId).coins || 0) + INVITE_REWARD });
  if (rewarded) updatePlayer(inviter.id, { coins: (inviter.coins || 0) + INVITE_REWARD, invitesRewarded: (inviter.invitesRewarded || 0) + 1 });
  console.log(`[invite] ${me.name} joined with ${inviter.name}'s link`);
  logEvent(playerId, "invite_redeemed");
  return { inviterId: inviter.id, inviterName: inviter.name, coins: INVITE_REWARD, inviterCoins: rewarded ? INVITE_REWARD : 0 };
}

// ---------------------------------------------------------------- guides
/** Still finding their feet: hasn't finished First Week and has done fewer than 10 tasks. */
export const isNewcomer = p => Boolean(p) && !(p.badges || []).includes(FW_BADGE.id) && (p.history || []).length < 10;
/** Who may be a guide: settled in, or a fair amount of experience. */
export const canGuide = p => Boolean(p) && ((p.badges || []).includes(FW_BADGE.id) || (p.history || []).length >= 15 || (p.unlockedLevel || 1) >= 2);

export function guideTitle(p) {
  const n = (p?.guideHelped || []).length;
  return n >= 10 ? "senior" : n >= 3 ? "guide" : null;
}

export function setGuide(playerId, on) {
  const p = getPlayer(playerId);
  if (!p) return { error: "invalid" };
  if (on && !canGuide(p)) return { error: "not yet" };
  updatePlayer(playerId, { guide: Boolean(on) });
  return { guide: Boolean(on) };
}

// Recent proximity chat between pairs of players (in memory): how much each side said, and when.
const talk = new Map(); // "a|b" -> [{ from, at }]
const pairKey = (a, b) => [a, b].sort().join("|");

export function recordExchange(fromId, toId) {
  const k = pairKey(fromId, toId), now = Date.now();
  const list = (talk.get(k) || []).filter(x => now - x.at < HELP_WINDOW_MS);
  list.push({ from: fromId, at: now });
  talk.set(k, list.slice(-40));
}

/** A newcomer thanks a guide who really talked with them (both said at least two things recently, or did a co-op). */
export function thankGuide(newcomerId, guideId) {
  const me = getPlayer(newcomerId), guide = getPlayer(guideId);
  if (!me || !guide || newcomerId === guideId) return { error: "invalid" };
  if (!guide.guide) return { error: "not a guide" };
  if (!isNewcomer(me)) return { error: "not newcomer" };
  if ((guide.guideHelped || []).includes(newcomerId)) return { error: "already" };
  const now = Date.now();
  const said = (talk.get(pairKey(newcomerId, guideId)) || []).filter(x => now - x.at < HELP_WINDOW_MS);
  const talked = said.filter(x => x.from === newcomerId).length >= 2 && said.filter(x => x.from === guideId).length >= 2;
  const coop = (me.recentPartners || []).some(x => x.playerId === guideId && now - x.at < 60 * 60 * 1000);
  if (!talked && !coop) return { error: "talk first" };
  const before = guideTitle(guide);
  updatePlayer(guideId, { coins: (guide.coins || 0) + THANK_REWARD, guideHelped: [...(guide.guideHelped || []), newcomerId] });
  const after = guideTitle(getPlayer(guideId));
  console.log(`[guide] ${me.name} thanked ${guide.name} (${(guide.guideHelped || []).length} helped)`);
  logEvent(guideId, "guide_thanked");
  return { coins: THANK_REWARD, title: after, newTitle: after !== before ? after : null };
}

// ---------------------------------------------------------------- guidelines and reports
export const acceptedGuidelines = playerId => Boolean(getPlayer(playerId)?.guidelinesAt);
export function acceptGuidelines(playerId) {
  updatePlayer(playerId, { guidelinesAt: new Date().toISOString() });
  return { ok: true };
}

// What each player recently saw in chat, so a report can include the context (in memory only).
const heard = new Map(); // playerId -> [{ fromId, name, text, at, channel }]
export function recordHeard(playerId, line) {
  const list = heard.get(playerId) || [];
  list.push(line);
  heard.set(playerId, list.slice(-60));
}

const reportsBy = new Map(); // reporterId -> timestamps

export function report(reporterId, targetId, { reason, note }) {
  const me = getPlayer(reporterId), them = getPlayer(targetId);
  if (!me || !them || reporterId === targetId) return { error: "invalid" };
  if (!REPORT_REASONS.includes(reason)) return { error: "reason" };
  const now = Date.now();
  const recent = (reportsBy.get(reporterId) || []).filter(t => now - t < 60 * 60 * 1000);
  if (recent.length >= REPORTS_PER_HOUR) return { error: "too many" };
  reportsBy.set(reporterId, [...recent, now]);
  const chat = (heard.get(reporterId) || []).filter(l => l.fromId === targetId || l.fromId === reporterId).slice(-15)
    .map(l => ({ from: l.fromId === targetId ? "reported" : "reporter", text: l.text, at: new Date(l.at).toISOString(), channel: l.channel }));
  const entry = {
    at: new Date().toISOString(),
    reporter: { id: reporterId, name: me.name },
    reported: { id: targetId, name: them.name },
    reason, note: String(note || "").slice(0, 500), chat,
  };
  db.prepare("INSERT INTO reports (at, data) VALUES (?, ?)").run(now, JSON.stringify(entry));
  console.log(`[report] ${me.name} reported ${them.name}: ${reason}`);
  logEvent(reporterId, "report", { reason });
  return { ok: true };
}
