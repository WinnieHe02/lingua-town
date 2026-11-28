// Writes the local-expressions list for native-speaker review: one Markdown file and one CSV per
// language in docs/expressions-review/, plus an overview. Re-run after editing shared/expressions.js.
//   node scripts/expressions-review.mjs
// When a reviewer approves an entry, set `reviewed: true` on it (and fix anything they changed).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { EXPRESSIONS } from "../shared/expressions.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "docs", "expressions-review");
fs.mkdirSync(out, { recursive: true });

const LANGS = {
  zh: { name: "Chinese (Mandarin, mainland China)", short: "chinese" },
  ja: { name: "Japanese (Japan)", short: "japanese" },
  ko: { name: "Korean (South Korea)", short: "korean" },
  es: { name: "Spanish (Spain)", short: "spanish" },
  en: { name: "English (United States)", short: "english" },
};
const PLACE = { cafe: "café", restaurant: "restaurant", matcha: "tea house", clothing: "clothing store", market: "street market", post: "post office", bank: "bank & phone store", apartments: "letting agent", street: "street / bus stop" };
const LEVEL = { 2: "Intermediate+", 3: "Advanced only" };
// The explanation in English, or (for English entries, which have no English gloss) in Chinese.
const gloss = (e, field) => e[field].en || `${e[field].zh} (zh)`;
const csvCell = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
const cell = s => String(s).replace(/\|/g, "/");

const overview = ["# Local expressions: native-speaker review", "",
  "Lingua Town's characters may only use the curated expressions below (and only with Intermediate or Advanced",
  "players). Please send each file to a native speaker of that language and region.", "",
  "| Language | Entries | Not yet reviewed | Files to send |", "|---|---|---|---|"];

for (const [code, info] of Object.entries(LANGS)) {
  const list = EXPRESSIONS.filter(e => e.lang === code);
  const pending = list.filter(e => !e.reviewed).length;
  overview.push(`| ${info.name} | ${list.length} | ${pending} | [${info.short}.md](${info.short}.md) · [${info.short}.csv](${info.short}.csv) |`);

  const md = [`# Lingua Town: ${info.name} expressions for review`, "",
    "Thank you for checking these! Lingua Town is a language-learning game: characters (a barista, a waiter, a shop",
    "clerk, a post-office clerk, a bank clerk, a landlord…) may use these expressions with learners. For each one:", "",
    "1. **Natural?** Would a real person in this place actually say it today? (yes / no / only in some regions or ages)",
    "2. **Meaning and note correct?** Anything misleading, too strong, outdated or rude?",
    "3. **Level?** Fine for Intermediate learners, or better kept for Advanced?",
    "4. Is there a **better or more common expression** for the same place we should add?", "",
    "Mark ✅ (fine), ✏️ (fine with your changes) or ❌ (remove) in the last column.", "",
    "| # | Expression | Places | Meaning | Usage note | Level | Register | ✅ / ✏️ / ❌ and comments |",
    "|---|---|---|---|---|---|---|---|"];
  list.forEach((e, i) => {
    const also = (e.match || []).filter(m => m !== e.text);
    md.push(`| ${i + 1} | **${cell(e.text)}**${also.length ? `<br><sub>also: ${cell(also.join(", "))}</sub>` : ""} | ${e.places.map(p => PLACE[p] || p).join(", ")} | ${cell(gloss(e, "meaning"))} | ${cell(gloss(e, "note"))} | ${LEVEL[e.minLevel]} | ${e.register} | ${e.reviewed ? "✅ reviewed" : ""} |`);
  });
  md.push("", `<sub>ids (for the developer): ${list.map(e => e.id).join(", ")}</sub>`, "");
  fs.writeFileSync(path.join(out, `${info.short}.md`), md.join("\n"));

  const header = ["id", "expression", "also matches", "places", "meaning", "usage note", "level", "register", "reviewed", "reviewer: verdict (ok / change / remove)", "reviewer: comments"];
  const csv = [header.map(csvCell).join(",")];
  for (const e of list) {
    csv.push([e.id, e.text, (e.match || []).filter(m => m !== e.text).join("; "), e.places.map(p => PLACE[p] || p).join("; "),
      gloss(e, "meaning"), gloss(e, "note"), LEVEL[e.minLevel], e.register, e.reviewed ? "yes" : "no", "", ""].map(csvCell).join(","));
  }
  fs.writeFileSync(path.join(out, `${info.short}.csv`), "﻿" + csv.join("\n") + "\n"); // BOM so Excel shows CJK correctly
}
overview.push("", `Total: ${EXPRESSIONS.length} entries, ${EXPRESSIONS.filter(e => !e.reviewed).length} not yet reviewed.`, "");
fs.writeFileSync(path.join(out, "README.md"), overview.join("\n"));
console.log(`Wrote ${Object.keys(LANGS).length} languages to docs/expressions-review/ (${EXPRESSIONS.length} entries).`);
