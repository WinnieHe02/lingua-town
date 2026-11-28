// Research participation: consent (asked once, after signing up; can be withdrawn any time), a
// 3-question confidence survey right away and again after 7 days, and the 18+ age check that also
// gates chatting with other players. Only consenting adults' data goes into research exports.
import { db } from "./db.js";
import { getPlayer, updatePlayer, allPlayers } from "./store.js";
import { logEvent, pseudonym } from "./analytics.js";

const SECOND_WAVE_DAYS = 7;
const DAY = 86_400_000;

const surveysOf = playerId => db.prepare("SELECT wave, at FROM surveys WHERE player_id = ? ORDER BY at").all(playerId);

/** Which survey wave is due now (1 or 2), or null. */
export function surveyDue(player) {
  if (!player?.research?.consent) return null;
  const done = surveysOf(player.id);
  if (!done.some(s => s.wave === 1)) return 1;
  const first = done.find(s => s.wave === 1);
  if (!done.some(s => s.wave === 2) && Date.now() - first.at >= SECOND_WAVE_DAYS * DAY) return 2;
  return null;
}

/** What the browser needs: has consent been asked, the answer, is a survey due, the age answer. */
export function researchState(player) {
  return {
    asked: player?.research?.consent !== undefined,
    consent: Boolean(player?.research?.consent),
    surveyDue: surveyDue(player),
    adult: player?.adult ?? null, // true / false / null (not asked yet)
  };
}

/** The age question (also asked before your first chat with other players). */
export function setAdult(playerId, adult) {
  const player = getPlayer(playerId);
  if (!player) return null;
  // Saying you're under 18 can't later be flipped from the game (ask the organisers instead).
  if (player.adult === false && adult) return researchState(player);
  updatePlayer(playerId, { adult: Boolean(adult) });
  logEvent(playerId, "age_answer", { adult: Boolean(adult) });
  return researchState(getPlayer(playerId));
}

/** Give or withdraw consent. Only adults can take part. */
export function setConsent(playerId, consent) {
  const player = getPlayer(playerId);
  if (!player) return null;
  const yes = Boolean(consent) && player.adult === true;
  updatePlayer(playerId, { research: { consent: yes, at: new Date().toISOString() } });
  logEvent(playerId, yes ? "consent_given" : "consent_declined");
  return researchState(getPlayer(playerId));
}

/** Save survey answers (each 1–5) for the wave that's due. */
export function submitSurvey(playerId, { q1, q2, q3 }) {
  const player = getPlayer(playerId);
  const wave = surveyDue(player);
  if (!wave) return { error: "not due" };
  const answers = [q1, q2, q3].map(Number);
  if (!answers.every(a => Number.isInteger(a) && a >= 1 && a <= 5)) return { error: "invalid" };
  db.prepare("INSERT INTO surveys (player_id, wave, q1, q2, q3, at) VALUES (?, ?, ?, ?, ?, ?)").run(playerId, wave, ...answers, Date.now());
  logEvent(playerId, "survey", { wave });
  return researchState(getPlayer(playerId));
}

// ---------------------------------------------------------------- for the admin page
const consenting = () => new Set(allPlayers().filter(p => p.research?.consent && p.adult === true).map(p => p.id));

export function surveySummary() {
  const ok = consenting();
  const rows = db.prepare("SELECT * FROM surveys ORDER BY at").all().filter(r => ok.has(r.player_id));
  const mean = (list, k) => (list.length ? Math.round((list.reduce((a, r) => a + r[k], 0) / list.length) * 100) / 100 : null);
  const wave = w => rows.filter(r => r.wave === w);
  const w1 = wave(1), w2 = wave(2);
  // Change for people who answered both times.
  const paired = w2.map(b => ({ b, a: w1.find(a => a.player_id === b.player_id) })).filter(x => x.a);
  const change = k => (paired.length ? Math.round((paired.reduce((s, x) => s + x.b[k] - x.a[k], 0) / paired.length) * 100) / 100 : null);
  return {
    participants: ok.size,
    wave1: { n: w1.length, q1: mean(w1, "q1"), q2: mean(w1, "q2"), q3: mean(w1, "q3") },
    wave2: { n: w2.length, q1: mean(w2, "q1"), q2: mean(w2, "q2"), q3: mean(w2, "q3") },
    change: { n: paired.length, q1: change("q1"), q2: change("q2"), q3: change("q3") },
  };
}

const csv = rows => rows.map(r => r.map(v => {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}).join(",")).join("\n") + "\n";

/** Survey answers of consenting participants, pseudonymised. */
export function surveysCsv() {
  const ok = consenting();
  const rows = db.prepare("SELECT * FROM surveys ORDER BY at").all().filter(r => ok.has(r.player_id));
  return csv([["participant", "wave", "q1_everyday", "q2_strangers", "q3_living", "at"],
    ...rows.map(r => [pseudonym(r.player_id), r.wave, r.q1, r.q2, r.q3, new Date(r.at).toISOString()])]);
}

/** Game events of consenting participants, pseudonymised (no chat content is ever logged). */
export function eventsCsv() {
  const ok = consenting();
  const rows = db.prepare("SELECT * FROM events ORDER BY at").all().filter(r => ok.has(r.player_id));
  return csv([["participant", "at", "type", "data"], ...rows.map(r => [pseudonym(r.player_id), new Date(r.at).toISOString(), r.type, r.data])]);
}
