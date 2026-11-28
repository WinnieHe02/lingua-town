// Curated local, natural expressions: what people really say at each kind of place.
// Characters may use ONLY these (never invented slang), and only with players at `minLevel` or
// above (2 = Intermediate, 3 = Advanced). When a character uses one, the player can tap it for a
// short explanation in their own language and save it to the Notebook.
//
// Each country's norms follow the town's prices: Chinese = mainland China, Japanese = Japan,
// Korean = South Korea, Spanish = Spain, English = the US.
//
// ⚠️ Every entry is `reviewed: false` until a native speaker has checked it.
//    `node scripts/expressions-review.mjs` writes the list to send them (docs/expressions-review/).
//
// The entries live in the place configs: places/<id>.js → expressions (one place, or several
// listed in `places`), and places/_common.js for whole groups ("@food", "@shop", "@all").
//
// Fields:
//   id, lang (the language it belongs to), places (where characters may use it),
//   text (as shown), match (what to look for in a character's line; defaults to [text]),
//   meaning / note (in each player's own language; the slot for `lang` itself is left empty),
//   register ("casual" | "service" | "polite" | "neutral"), minLevel, reviewed.

import { PLACE_EXPRESSIONS } from "./places.js";

export const EXPRESSIONS = PLACE_EXPRESSIONS;

export const expressionById = id => EXPRESSIONS.find(e => e.id === id) || null;

/** The expressions a character at `place` may use with a player at `level` learning `lang`. */
export function expressionsFor(lang, place, level) {
  if ((level || 1) < 2) return []; // introduced from Intermediate
  return EXPRESSIONS.filter(e => e.lang === lang && e.places.includes(place) && e.minLevel <= level);
}

const LATIN = new Set(["en", "es"]);
const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Where curated expressions appear in a line: [{ id, start, end }], longest match first, no overlaps.
 * Latin-script matches need whole words (so "vale" doesn't match "Valencia").
 */
export function findExpressions(text, candidates) {
  const found = [];
  for (const e of candidates) {
    for (const m of e.match || [e.text]) {
      const re = LATIN.has(e.lang)
        ? new RegExp(`(?<![\\p{L}\\p{N}])${escape(m.replace(/^[¿¡]|[?!]$/g, ""))}(?![\\p{L}\\p{N}])`, "giu")
        : new RegExp(escape(m), "g");
      for (const hit of String(text).matchAll(re)) found.push({ id: e.id, start: hit.index, end: hit.index + hit[0].length });
    }
  }
  found.sort((a, b) => (b.end - b.start) - (a.end - a.start) || a.start - b.start);
  const kept = [];
  for (const f of found) if (!kept.some(k => f.start < k.end && k.start < f.end)) kept.push(f);
  return kept.sort((a, b) => a.start - b.start);
}
