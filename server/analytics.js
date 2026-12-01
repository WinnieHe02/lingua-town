// Event logging and the numbers on the admin page. Events record what happened and when, never
// what anyone said: e.g. { type: "task_complete", data: { templateId, score } }.
import crypto from "node:crypto";
import { logError } from "./safeLog.js";
import { db } from "./db.js";
import { allPlayers } from "./store.js";
import { placeById, DISTRICTS, districtOfPlace } from "../shared/places.js";

const insert = db.prepare("INSERT INTO events (at, player_id, type, data) VALUES (?, ?, ?, ?)");

export function logEvent(playerId, type, data = null) {
  try {
    insert.run(Date.now(), playerId || null, type, data ? JSON.stringify(data) : null);
  } catch (err) {
    logError("[analytics]", err);
  }
}

// ---------------------------------------------------------------- numbers for the admin page
const DAY = 86_400_000;
const dayStart = t => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);

/** A stable pseudonym for exports (the real id is someone's login on old profiles). */
export const pseudonym = playerId => crypto.createHash("sha256").update(`research:${playerId}`).digest("hex").slice(0, 10);

export function stats() {
  const players = allPlayers().filter(p => p.createdAt);
  const today = dayStart(Date.now());

  // Which days each player came to town (from session starts).
  const days = new Map();
  for (const row of db.prepare("SELECT player_id, at FROM events WHERE type = 'session_start'").all()) {
    if (!days.has(row.player_id)) days.set(row.player_id, new Set());
    days.get(row.player_id).add(dayStart(row.at));
  }

  // Return rates. Day 1: came back the calendar day after signing up. Day 7: came back on day 7.
  // "Within a week": came back on any of days 1–7. Only players whose day has fully passed count.
  const ret = { d1: [0, 0], d7: [0, 0], week: [0, 0] };
  const cohorts = new Map();
  for (const p of players) {
    const c = dayStart(new Date(p.createdAt).getTime());
    const seen = days.get(p.id) || new Set();
    const back = n => seen.has(c + n * DAY);
    const key = dayKey(c);
    const row = cohorts.get(key) || { day: key, signups: 0, d1: [0, 0], d7: [0, 0] };
    row.signups++;
    if (today > c + DAY) { ret.d1[1]++; row.d1[1]++; if (back(1)) { ret.d1[0]++; row.d1[0]++; } }
    if (today > c + 7 * DAY) {
      ret.d7[1]++; row.d7[1]++; if (back(7)) { ret.d7[0]++; row.d7[0]++; }
      ret.week[1]++; if ([1, 2, 3, 4, 5, 6, 7].some(back)) ret.week[0]++;
    }
    cohorts.set(key, row);
  }

  // Daily active players over the last 14 days.
  const active = [];
  for (let i = 13; i >= 0; i--) {
    const d = today - i * DAY;
    active.push({ day: dayKey(d), players: [...days.values()].filter(s => s.has(d)).length });
  }

  const count = type => db.prepare("SELECT COUNT(*) AS n FROM events WHERE type = ?").get(type).n;
  const accounts = db.prepare("SELECT COUNT(*) AS n FROM accounts").get().n;
  const fwStarted = players.filter(p => ["active", "paused", "done"].includes(p.firstWeek?.status)).length;
  const fwDone = players.filter(p => p.firstWeek?.status === "done").length;

  return {
    players: players.length, accounts,
    returns: {
      d1: { rate: pct(...ret.d1), back: ret.d1[0], of: ret.d1[1] },
      d7: { rate: pct(...ret.d7), back: ret.d7[0], of: ret.d7[1] },
      week: { rate: pct(...ret.week), back: ret.week[0], of: ret.week[1] },
    },
    cohorts: [...cohorts.values()].sort((a, b) => b.day.localeCompare(a.day)).slice(0, 21)
      .map(r => ({ ...r, d1: r.d1[1] ? `${pct(...r.d1)}% (${r.d1[0]}/${r.d1[1]})` : "–", d7: r.d7[1] ? `${pct(...r.d7)}% (${r.d7[0]}/${r.d7[1]})` : "–" })),
    active,
    totals: {
      sessions: count("session_start"), tasks: count("task_complete"), conversations: count("conversation"),
      coops: count("coop_complete"), friends: count("friend_added"), invites: count("invite_redeemed"),
      guideThanks: count("guide_thanked"), markets: count("market_opened"), reports: count("report"),
    },
    firstWeek: { started: fwStarted, done: fwDone, rate: pct(fwDone, fwStarted) },
  };
}

// ---------------------------------------------------------------- places, districts, tasks, trades (Milestone 7)
const rowsOf = types => db.prepare(`SELECT player_id, at, type, data FROM events WHERE type IN (${types.map(() => "?").join(",")})`)
  .all(...types).map(r => ({ ...r, data: r.data ? JSON.parse(r.data) : {} }));
const median = xs => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const minutes = secs => Math.round(secs / 6) / 10;
const placeName = id => placeById(id)?.name?.en || DISTRICTS[id]?.name?.en || id;

/** Time per district and per place, tasks per place, photocard trades. */
export function measures() {
  // districts: entries (walked in / joined there), exits, time
  const districts = new Map();
  // how they came in: walked (K-Town's gate), subway (Little Tokyo), friend (jumped to a friend), joined (came into town there)
  const d = id => districts.get(id) || districts.set(id, { id, name: placeName(id), joined: 0, walkedIn: 0, walkedOut: 0, subwayIn: 0, subwayOut: 0, friendIn: 0, left: 0,
    players: new Set(), seconds: 0, visits: [], days: new Map(), tasks: 0, trades: 0 }).get(id);
  const dayOf = at => new Date(at).toISOString().slice(0, 10);
  for (const id of Object.keys(DISTRICTS)) d(id); // every district gets a row (side by side), even before anyone went
  for (const r of rowsOf(["district_enter", "district_exit"])) {
    const x = d(r.data.district);
    x.players.add(r.player_id);
    if (r.type === "district_enter") {
      const how = r.data.reason;
      if (how === "walked") x.walkedIn++; else if (how === "subway") x.subwayIn++; else if (how === "friend") x.friendIn++; else x.joined++;
      if (!x.days.has(r.player_id)) x.days.set(r.player_id, new Set());
      x.days.get(r.player_id).add(dayOf(r.at));
    } else {
      if (r.data.reason === "walked") x.walkedOut++; else if (r.data.reason === "subway") x.subwayOut++; else x.left++;
      x.seconds += r.data.activeSeconds || 0; x.visits.push(r.data.activeSeconds || 0);
    }
  }
  // tasks completed and trades in each district (by the place they happened at)
  for (const r of rowsOf(["task_complete"])) if (r.data.place) { const id = districtOfPlace(r.data.place); if (districts.has(id)) d(id).tasks++; }
  for (const r of rowsOf(["photocard_trade"])) d("ktown").trades += 0.5; // (one row per side)
  for (const r of rowsOf(["goods_trade"])) d("littletokyo").trades += 0.5; // 譲/求 trades of Lantern Fox Patrol goods
  // places: visits and time; tasks offered / tried / done there
  const places = new Map();
  const p = id => places.get(id) || places.set(id, { id, name: placeName(id), visits: 0, players: new Set(), seconds: 0, times: [], started: 0, tried: 0, completed: 0 }).get(id);
  for (const r of rowsOf(["place_visit", "task_start", "task_end", "task_complete"])) {
    if (!r.data.place) continue; // (task completions from before places were recorded)
    const x = p(r.data.place);
    if (r.type === "place_visit") { x.visits++; x.players.add(r.player_id); x.seconds += r.data.activeSeconds || 0; x.times.push(r.data.activeSeconds || 0); }
    if (r.type === "task_start") x.started++;
    if (r.type === "task_end" && r.data.tried) x.tried++;
    if (r.type === "task_complete") x.completed++;
  }
  // photocard trades, followed by their id
  const tr = rowsOf(["photocard_trade_propose", "photocard_trade_accept", "photocard_trade_message", "photocard_trade", "photocard_trade_cancel"]);
  const done = new Map(); // trade id -> minutes
  const cancels = {};
  let korMsgs = 0, korLearnerMsgs = 0, msgs = 0;
  for (const r of tr) {
    if (r.type === "photocard_trade" && r.data.trade) done.set(r.data.trade, r.data.minutes);
    if (r.type === "photocard_trade_cancel") cancels[r.data.reason] = (cancels[r.data.reason] || 0) + 1;
    if (r.type === "photocard_trade_message") { msgs++; if (r.data.target === "ko") { korLearnerMsgs++; if (r.data.korean) korMsgs++; } }
  }
  const count = type => tr.filter(r => r.type === type).length;
  // Hoshimaru Ramen (Little Tokyo): tickets bought, bowls served, kaedama, answering いらっしゃいませ
  const rm = rowsOf(["ramen_ticket", "ramen_served", "ramen_kaedama", "ramen_irasshaimase_reply"]);
  const rmCount = type => rm.filter(r => r.type === type).length;
  const ramen = { tickets: rmCount("ramen_ticket"), buyers: new Set(rm.filter(r => r.type === "ramen_ticket").map(r => r.player_id)).size,
    coins: rm.filter(r => r.type === "ramen_ticket").reduce((a, r) => a + (r.data.coins || 0), 0),
    served: rmCount("ramen_served"), kaedama: rmCount("ramen_kaedama"), greetingReplies: rmCount("ramen_irasshaimase_reply"),
    byItem: Object.entries(rm.filter(r => r.type === "ramen_ticket").reduce((o, r) => ({ ...o, [r.data.item]: (o[r.data.item] || 0) + 1 }), {})) };
  // Kumomaru Hobby (Little Tokyo): blind boxes, Ichiban Kuji, and 譲/求 trades of the goods
  const an = rowsOf(["blindbox_open", "kuji_draw", "goods_get", "goods_trade_propose", "goods_trade_accept", "goods_trade_message", "goods_trade", "goods_trade_cancel"]);
  const anCount = type => an.filter(r => r.type === type).length;
  const gMsgs = an.filter(r => r.type === "goods_trade_message");
  const gDone = an.filter(r => r.type === "goods_trade");
  const anime = {
    blindboxes: anCount("blindbox_open"), secrets: an.filter(r => r.type === "blindbox_open" && r.data.good === "cb-akari-secret").length,
    kuji: anCount("kuji_draw"), kujiLast: an.filter(r => r.type === "kuji_draw" && r.data.last).length,
    kujiTiers: ["a", "b", "c", "d"].map(t => [t, an.filter(r => r.type === "kuji_draw" && r.data.tier === t).length]),
    artbooks: an.filter(r => r.type === "goods_get" && r.data.source === "tokuten").length,
    collectors: new Set(an.filter(r => r.type === "goods_get").map(r => r.player_id)).size,
    proposed: anCount("goods_trade_propose"), accepted: anCount("goods_trade_accept"), done: Math.round(gDone.length / 2),
    learnerMsgs: gMsgs.filter(r => r.data.target === "ja").length, learnerJa: gMsgs.filter(r => r.data.target === "ja" && r.data.japanese).length,
    otherMsgs: gMsgs.filter(r => r.data.target !== "ja").length, otherJa: gMsgs.filter(r => r.data.target !== "ja" && r.data.japanese).length,
    withLearner: Math.round(gDone.filter(r => r.data.learnsJapanese).length), cancels: an.filter(r => r.type === "goods_trade_cancel").reduce((o, r) => ({ ...o, [r.data.reason]: (o[r.data.reason] || 0) + 1 }), {}),
  };
  // the gacha machines, the coin change (両替) and the daily limits (server/gacha.js)
  const ga = rowsOf(["gacha_pull", "gacha_limit", "kuji_limit", "coin_exchange", "kuji_draw", "goods_trade", "task_complete"]);
  const pulls = ga.filter(r => r.type === "gacha_pull");
  const ex = ga.filter(r => r.type === "coin_exchange");
  const gacha = {
    pulls: pulls.length, players: new Set(pulls.map(r => r.player_id)).size, rare: pulls.filter(r => r.data.rare).length, duplicates: pulls.filter(r => r.data.duplicate).length,
    byMachine: Object.entries(pulls.reduce((o, r) => ({ ...o, [r.data.machine]: (o[r.data.machine] || 0) + 1 }), {})),
    limitHits: ga.filter(r => r.type === "gacha_limit").length,
    kujiAtLimit: ga.filter(r => r.type === "kuji_draw" && r.data.drawsToday >= 10).length,
    kujiLimitHits: ga.filter(r => r.type === "kuji_limit").length, // asked for an 11th kuji draw today
    exchanges: ex.length, exchangers: new Set(ex.map(r => r.player_id)).size, yen100: ex.reduce((a, r) => a + (r.data.n || 0), 0),
    exchangeTasks: ga.filter(r => r.type === "task_complete" && r.data.templateId === "anime-exchange").length,
    gachaTrades: Math.round(ga.filter(r => r.type === "goods_trade" && r.data.gachaItems > 0).length / 2),
  };
  // task recommendations (server/tasks.js, shared/taskMix.js): interests, where tasks are done, "Not interested", stage rules
  const rec = rowsOf(["interests_set", "task_complete", "task_not_interested", "task_offered"]);
  const LANGS = ["en", "zh", "ja", "ko", "es"];
  const latest = new Map(); // a player's latest interests
  for (const r of rec.filter(r => r.type === "interests_set")) latest.set(r.player_id, r.data);
  const recs = {
    interests: LANGS.map(l => {
      const sets = [...latest.values()].filter(d => d.target === l);
      const by = {};
      for (const d of sets) for (const c of d.interests || []) by[c] = (by[c] || 0) + 1;
      return { target: l, players: sets.length, skipped: sets.filter(d => !(d.interests || []).length).length, by };
    }).filter(x => x.players),
    doneByDistrict: LANGS.map(l => {
      const done = rec.filter(r => r.type === "task_complete" && r.data.target === l);
      const by = {};
      for (const r of done) { const d = r.data.district || "main"; by[d] = (by[d] || 0) + 1; }
      return { target: l, total: done.length, by };
    }).filter(x => x.total),
    notInterested: Object.entries(rec.filter(r => r.type === "task_not_interested").reduce((o, r) => { for (const c of r.data.categories || []) o[c] = (o[c] || 0) + 1; return o; }, {})),
    offeredByRule: Object.entries(rec.filter(r => r.type === "task_offered").reduce((o, r) => { const k = `${r.data.rule || "?"} / ${r.data.bucket || "?"}`; o[k] = (o[k] || 0) + 1; return o; }, {})),
    categoriesDone: Object.entries(rec.filter(r => r.type === "task_complete").reduce((o, r) => { for (const c of r.data.categories || []) o[c] = (o[c] || 0) + 1; return o; }, {})),
  };
  return {
    ramen,
    anime,
    gacha,
    recs,
    districts: [...districts.values()].map(x => {
      const dayCounts = [...x.days.values()].map(s => s.size);
      return { ...x, players: x.players.size, minutes: minutes(x.seconds), medianMinutes: minutes(median(x.visits) || 0), trades: Math.round(x.trades),
        visitors: dayCounts.length, returners: dayCounts.filter(c => c >= 2).length, returnRate: pct(dayCounts.filter(c => c >= 2).length, dayCounts.length),
        medianDays: median(dayCounts), days: undefined };
    }),
    places: [...places.values()].map(x => ({ ...x, players: x.players.size, minutes: minutes(x.seconds), medianMinutes: minutes(median(x.times) || 0),
      rate: pct(x.completed, x.tried) })).sort((a, b) => b.seconds - a.seconds || b.started - a.started),
    trades: {
      proposed: count("photocard_trade_propose"), accepted: count("photocard_trade_accept"),
      done: done.size || Math.round(count("photocard_trade") / 2), cancels,
      medianMinutes: median([...done.values()].filter(v => v != null)),
      messages: msgs, koreanShare: pct(korMsgs, korLearnerMsgs),
    },
  };
}
