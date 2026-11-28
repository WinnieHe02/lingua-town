// The admin page (/admin): players, day-1 and day-7 return rates, daily activity, First Week,
// survey results and reports, plus CSV exports of consenting participants' data.
// Protected with HTTP Basic auth (any username, password = ADMIN_PASSWORD); off when that isn't set.
import crypto from "node:crypto";
import { config } from "./config.js";
import { db } from "./db.js";
import { stats, measures } from "./analytics.js";
import { surveySummary, surveysCsv, eventsCsv } from "./research.js";

const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function authorised(req) {
  if (!config.adminPassword) return false;
  const [kind, value] = String(req.headers.authorization || "").split(" ");
  if (kind !== "Basic" || !value) return false;
  const password = Buffer.from(value, "base64").toString().split(":").slice(1).join(":");
  const a = crypto.createHash("sha256").update(password).digest();
  const b = crypto.createHash("sha256").update(config.adminPassword).digest();
  return crypto.timingSafeEqual(a, b);
}

function guard(req, res, next) {
  if (!config.adminPassword) return res.status(404).send("The admin page is off. Set ADMIN_PASSWORD in .env to turn it on.");
  if (!authorised(req)) return res.set("WWW-Authenticate", 'Basic realm="Lingua Town admin"').status(401).send("Password required.");
  next();
}

const card = (label, value, note = "") => `<div class="card"><div class="label">${esc(label)}</div><div class="value">${esc(value)}</div><div class="note">${esc(note)}</div></div>`;
const rate = r => (r.rate == null ? "–" : `${r.rate}%`);
const table = (head, rows) => `<table><tr>${head.map(h => `<th>${esc(h)}</th>`).join("")}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</table>`;

function page() {
  const s = stats();
  const m = measures();
  const dash = v => (v == null ? "–" : v);
  const sv = surveySummary();
  const max = Math.max(1, ...s.active.map(a => a.players));
  const bars = s.active.map(a => `<div class="bar" title="${esc(a.day)}: ${a.players}"><span style="height:${Math.round((a.players / max) * 100)}%"></span><em>${esc(a.day.slice(5))}</em><b>${a.players}</b></div>`).join("");
  const reports = db.prepare("SELECT at, data FROM reports ORDER BY at DESC LIMIT 20").all().map(r => {
    const d = JSON.parse(r.data);
    return [new Date(r.at).toLocaleString(), d.reporter?.name, d.reported?.name, d.reason, d.note, (d.chat || []).map(l => `${l.from}: ${l.text}`).join(" | ")];
  });
  const q = w => [w.n, w.q1 ?? "–", w.q2 ?? "–", w.q3 ?? "–"];
  return `<!doctype html><html><head><meta charset="utf-8"><title>Lingua Town · admin</title><meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  body { font-family: system-ui, sans-serif; margin: 24px; color: #333048; background: #faf7f2; }
  h1 { margin: 0 0 4px; } h2 { margin: 28px 0 10px; font-size: 18px; }
  .muted { color: #8a8599; font-size: 13px; }
  .cards { display: flex; flex-wrap: wrap; gap: 12px; }
  .card { background: #fff; border-radius: 14px; padding: 12px 16px; min-width: 150px; box-shadow: 0 1px 3px rgba(0,0,0,.08); }
  .label { font-size: 12px; color: #8a8599; } .value { font-size: 28px; font-weight: 800; } .note { font-size: 12px; color: #8a8599; }
  table { border-collapse: collapse; background: #fff; border-radius: 10px; overflow: hidden; font-size: 13px; }
  th, td { padding: 6px 10px; border-bottom: 1px solid #eee; text-align: left; vertical-align: top; } th { background: #f1ecf9; }
  .chart { display: flex; gap: 6px; align-items: flex-end; height: 140px; background: #fff; padding: 12px; border-radius: 14px; }
  .bar { flex: 1; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; font-size: 11px; position: relative; }
  .bar span { width: 100%; background: #8fa8ff; border-radius: 4px 4px 0 0; min-height: 2px; }
  .bar em { font-style: normal; color: #8a8599; } .bar b { position: absolute; top: 0; }
  a.btn { display: inline-block; margin-right: 8px; padding: 6px 12px; border-radius: 999px; background: #333048; color: #fff; text-decoration: none; font-size: 13px; }
</style></head><body>
<h1>🏘️ Lingua Town · admin</h1><div class="muted">Updated ${esc(new Date().toLocaleString())}. Days are in the server's time zone.</div>

<h2>Players and return rates</h2>
<div class="cards">
  ${card("Players", s.players, `${s.accounts} with an account`)}
  ${card("Day-1 return", rate(s.returns.d1), `${s.returns.d1.back} of ${s.returns.d1.of} came back the day after signing up`)}
  ${card("Day-7 return", rate(s.returns.d7), `${s.returns.d7.back} of ${s.returns.d7.of} came back on day 7`)}
  ${card("Back within a week", rate(s.returns.week), `${s.returns.week.back} of ${s.returns.week.of} came back on any of days 1–7`)}
  ${card("First Week finished", s.firstWeek.rate == null ? "–" : `${s.firstWeek.rate}%`, `${s.firstWeek.done} of ${s.firstWeek.started} who started it`)}
</div>
<p class="muted">A return counts when the player came into town (opened the game) on that calendar day. Only players whose day 1 / day 7 is already over are counted.</p>

<h2>Players in town per day (last 14 days)</h2>
<div class="chart">${bars}</div>

<h2>Sign-up cohorts</h2>
${table(["Signed up", "Players", "Day-1 return", "Day-7 return"], s.cohorts.map(c => [c.day, c.signups, c.d1, c.d7]))}

<h2>Activity (all time)</h2>
${table(["Sessions", "Tasks done", "Conversations", "Co-ops", "Friendships", "Invites used", "Guide thanks", "Markets opened", "Reports"],
    [[s.totals.sessions, s.totals.tasks, s.totals.conversations, s.totals.coops, s.totals.friends, s.totals.invites, s.totals.guideThanks, s.totals.markets, s.totals.reports]])}

<h2>Districts</h2>
${m.districts.length ? table(["District", "Walked in", "Walked out", "By subway in", "By subway out", "Jumped to a friend", "Came into town here", "Left town from here", "Players", "Time (min)", "Median stay (min)", "Tasks done", "Trades", "Came back on another day", "Median days"],
    m.districts.map(x => [x.name, x.walkedIn, x.walkedOut, x.subwayIn, x.subwayOut, x.friendIn, x.joined, x.left, x.players, x.minutes, x.medianMinutes, x.tasks, x.trades,
      x.visitors ? `${x.returners} / ${x.visitors} (${x.returnRate}%)` : "–", x.medianDays ?? "–"])) : '<p class="muted">No district data yet.</p>'}
<p class="muted">The transition experiment: K-Town is walk-in (through its gate), Little Tokyo is subway-only, so compare "Walked in" for K-Town with "By subway in" for Little Tokyo, and their stays and return days. "Came back on another day" = players who entered the district on 2+ different days (UTC), out of everyone who entered it; "Median days" = days per player. "Walked in / out" = through the gate. "Came into town here" also counts reconnecting after a server restart. Time is counted when a stay ends (walking out or leaving town), leaving out stretches of more than 2 minutes without moving. A server restart ends everyone's stay ("left town") and starts a new one when they reconnect.</p>

<h2>Task recommendations</h2>
${m.recs.interests.length ? table(["Learning", "Players asked", "Skipped", ...["kpop", "anime", "food", "shopping", "travel", "everyday"]],
    m.recs.interests.map(x => [x.target, x.players, x.skipped, ...["kpop", "anime", "food", "shopping", "travel", "everyday"].map(c => x.by[c] || 0)])) : '<p class="muted">No interests picked yet.</p>'}
${m.recs.doneByDistrict.length ? table(["Learning", "Tasks done", "Main town", "K-Town", "Little Tokyo"],
    m.recs.doneByDistrict.map(x => [x.target, x.total, x.by.main || 0, x.by.ktown || 0, x.by.littletokyo || 0])) : ""}
<p class="muted">Interests: each player's latest choice (the pop-up after their first task, or Profile). "Not interested" by category: ${m.recs.notInterested.map(([k, v]) => `${k} ${v}`).join(" · ") || "none yet"}. Tasks done by category: ${m.recs.categoriesDone.map(([k, v]) => `${k} ${v}`).join(" · ") || "none yet"}. Tasks offered, by stage rule / bucket: ${m.recs.offeredByRule.map(([k, v]) => `${k} ${v}`).join(" · ") || "none yet"} (new = main town only; settledMainTown = learning English; settledDistrict = home district + everyday main-town tasks; explore = another district; here = given on the spot at a place). The ratios are in shared/taskMix.js.</p>

<h2>Little Tokyo: Hoshimaru Ramen</h2>
${table(["Tickets bought", "Players who bought", "Coins spent", "Served (bowls and sides)", "Kaedama served", "Answered いらっしゃいませ"],
    [[m.ramen.tickets, m.ramen.buyers, m.ramen.coins, m.ramen.served, m.ramen.kaedama, m.ramen.greetingReplies]])}
<p class="muted">Tickets by item: ${m.ramen.byItem.length ? m.ramen.byItem.map(([k, v]) => `${k} ${v}`).join(" · ") : "none yet"}. "Served" counts tickets the chef used up (each hand-over needs a ticket). "Answered いらっしゃいませ" = a greeting as the player's first words to the chef (the culture-tip moment).</p>

<h2>Little Tokyo: Kumomaru Hobby (Lantern Fox Patrol goods)</h2>
${table(["Blind boxes opened", "Secret badges", "Ichiban Kuji draws", "Last One prizes", "Artbooks (store bonus)", "Players with goods"],
    [[m.anime.blindboxes, m.anime.secrets, m.anime.kuji, m.anime.kujiLast, m.anime.artbooks, m.anime.collectors]])}
<p class="muted">Kuji prizes drawn: ${m.anime.kujiTiers.map(([t, k]) => `${t.toUpperCase()} ${k}`).join(" · ")}. Everyone draws from one shared box (data/kuji.json).</p>
${table(["譲/求 trades proposed", "Accepted", "Done", "Done with a learner of Japanese", "Learners' messages in Japanese", "Others' messages in Japanese", "Ended without a trade"],
    [[m.anime.proposed, m.anime.accepted, m.anime.done, m.anime.withLearner, `${m.anime.learnerJa} / ${m.anime.learnerMsgs}`, `${m.anime.otherJa} / ${m.anime.otherMsgs}`,
      Object.entries(m.anime.cancels).map(([k, v]) => `${k} ${v}`).join(", ") || "–"]])}
<p class="muted">In a goods trade, a learner of Japanese can only confirm once BOTH players have written in Japanese (kana, or kanji; kana for Chinese speakers), so "Others' messages in Japanese" shows how often non-learners joined in (the phrase buttons: 譲：, 求：, 交換お願いします！…). "Done with a learner" counts trade sides.</p>

<h2>Little Tokyo: gacha machines and the coin change (両替)</h2>
${table(["Gacha pulls", "Players who pulled", "Rare items", "Doubles", "Hit the daily limit", "Coin changes (両替)", "Players who changed", "100-yen coins given", "両替 tasks done", "Trades with gacha items"],
    [[m.gacha.pulls, m.gacha.players, m.gacha.rare, m.gacha.duplicates, m.gacha.limitHits, m.gacha.exchanges, m.gacha.exchangers, m.gacha.yen100, m.gacha.exchangeTasks, m.gacha.gachaTrades]])}
<p class="muted">Pulls by machine: ${m.gacha.byMachine.length ? m.gacha.byMachine.map(([k, v]) => `${k} ${v}`).join(" · ") : "none yet"}. In-game coins only; every machine shows its odds; 10 gacha pulls and 10 Ichiban Kuji draws per player per day (kuji draws that reached the limit: ${m.gacha.kujiAtLimit}; asked for one more after it: ${m.gacha.kujiLimitHits}). Days follow each player's own time zone. The 100-yen coins only come from asking the clerk (coin_exchange events).</p>

<h2>Places: time and tasks</h2>
${m.places.length ? table(["Place", "Visits", "Players", "Time (min)", "Median visit (min)", "Tasks offered", "Tasks tried", "Tasks done", "Done / tried"],
    m.places.map(x => [x.name, x.visits, x.players, x.minutes, x.medianMinutes, x.started, x.tried, x.completed, x.rate == null ? "–" : `${x.rate}%`])) : '<p class="muted">No place data yet.</p>'}
<p class="muted">A visit counts after 3 seconds (walking straight through doesn't). "Offered" = a conversation opened with that place's task; "tried" = the player said something in it.</p>

<h2>Photocard trades</h2>
${table(["Proposed", "Accepted", "Completed", "Cancelled / declined", "Median minutes to complete", "Trade messages", "Korean learners' messages in Korean"],
    [[m.trades.proposed, m.trades.accepted, m.trades.done, Object.entries(m.trades.cancels).map(([k, v]) => `${k}: ${v}`).join(", ") || "0",
      dash(m.trades.medianMinutes), m.trades.messages, m.trades.koreanShare == null ? "–" : `${m.trades.koreanShare}%`]])}

<h2>Confidence survey (consenting adults only)</h2>
<p class="muted">${sv.participants} participants. Answers 1 (not at all) – 5 (very). Q1 everyday situations · Q2 talking with strangers · Q3 living where the language is spoken.</p>
${table(["", "Answers", "Q1", "Q2", "Q3"], [["First login", ...q(sv.wave1)], ["After 7 days", ...q(sv.wave2)], ["Change (same people)", ...q(sv.change)]])}
<p><a class="btn" href="/admin/surveys.csv">⬇ Surveys (CSV)</a><a class="btn" href="/admin/events.csv">⬇ Game events (CSV)</a>
<span class="muted">Pseudonymised; consenting adults only; no chat content.</span></p>

<h2>Latest reports</h2>
${reports.length ? table(["When", "From", "About", "Reason", "Note", "Recent chat"], reports) : '<p class="muted">No reports.</p>'}
</body></html>`;
}

export function mountAdmin(app) {
  app.get("/admin", guard, (_req, res) => res.type("html").send(page()));
  app.get("/admin/surveys.csv", guard, (_req, res) => res.type("text/csv").attachment("lingua-surveys.csv").send(surveysCsv()));
  app.get("/admin/events.csv", guard, (_req, res) => res.type("text/csv").attachment("lingua-events.csv").send(eventsCsv()));
}
