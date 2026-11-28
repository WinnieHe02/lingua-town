// Checks the gacha machines' and the Ichiban Kuji box's rules (shared/gacha.js, shared/anime.js):
// every machine's odds add up to 100 and each has exactly one rare item; every item is a real good with a
// name in all five languages; a simulated 100,000 turns per machine land within 0.5 points of the printed
// odds (the same draw as server/gacha.js); the kuji box adds up; the daily limits are 10; and "today"
// follows the player's own time zone.
//   node scripts/check-gacha.mjs
import crypto from "node:crypto";
import { MACHINES, GACHA_DAILY, KUJI_DAILY, today, validZone } from "../shared/gacha.js";
import { goodById, KUJI_BOX, KUJI_TIERS } from "../shared/anime.js";

const problems = [];
const LANGS = ["en", "zh", "ja", "ko", "es"];
for (const m of MACHINES) {
  const sum = m.items.reduce((a, i) => a + i.odds, 0);
  if (Math.abs(sum - 100) > 1e-9) problems.push(`${m.id}: odds add up to ${sum}, not 100`);
  if (m.items.filter(i => i.rare).length !== 1) problems.push(`${m.id}: should have exactly one rare item`);
  for (const i of m.items) {
    if (!goodById(i.id)) problems.push(`${m.id}: ${i.id} isn't a good (it couldn't go into the binder or be traded)`);
    for (const l of LANGS) if (!i.name?.[l]) problems.push(`${m.id}: ${i.id} has no ${l} name`);
  }
  // the draw, exactly as server/gacha.js does it
  const N = 100000, got = Object.fromEntries(m.items.map(i => [i.id, 0]));
  for (let k = 0; k < N; k++) {
    let r = crypto.randomInt(10000) / 100, item = m.items[m.items.length - 1];
    for (const i of m.items) { if (r < i.odds) { item = i; break; } r -= i.odds; }
    got[item.id]++;
  }
  for (const i of m.items) {
    const pct = (got[i.id] / N) * 100;
    if (Math.abs(pct - i.odds) > 0.5) problems.push(`${m.id}: ${i.id} came out ${pct.toFixed(2)}% of the time, printed ${i.odds}%`);
  }
  console.log(`${m.id}: ${m.items.map(i => `${i.id.replace(/^gc-\w+-/, "")} ${((got[i.id] / N) * 100).toFixed(1)}% (printed ${i.odds}%)`).join(" · ")}`);
}
const tiers = Object.keys(KUJI_BOX);
if (!tiers.every(t => KUJI_TIERS[t])) problems.push("kuji: a tier in the box has no prize");
if (!KUJI_TIERS.last) problems.push("kuji: no Last One prize");
console.log(`kuji box: ${tiers.map(t => `${t.toUpperCase()}×${KUJI_BOX[t]}`).join(" ")} = ${tiers.reduce((a, t) => a + KUJI_BOX[t], 0)} tickets, plus the Last One prize`);
if (GACHA_DAILY !== 10 || KUJI_DAILY !== 10) problems.push(`daily limits are ${GACHA_DAILY} / ${KUJI_DAILY}, not 10 / 10`);
// 23:30 on the US West Coast is already the next day in UTC: the player's day must still be "today" there
const at = Date.UTC(2026, 10, 28, 7, 30); // = 23:30 on 27 Nov in Los Angeles
if (today(at, "America/Los_Angeles") !== "2026-11-27" || today(at) !== "2026-11-28") problems.push("today() doesn't follow the player's time zone");
if (validZone("Not/AZone") !== null || validZone("Asia/Shanghai") !== "Asia/Shanghai") problems.push("validZone() accepts a bad zone or rejects a good one");
console.log(problems.length ? problems.map(p => `✗ ${p}`).join("\n") : "✓ odds, limits and days all check out");
process.exitCode = problems.length ? 1 : 0;
