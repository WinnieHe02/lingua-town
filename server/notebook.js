// The 📒 phrase notebook: expressions the player actually used successfully in conversation,
// plus "say it better" suggestions they chose to keep. The character's turn JSON may point out a
// phrase worth keeping; the server only accepts it if the player was understood and the phrase
// really comes from what they wrote (so the model can't invent progress).
import { getPlayer, updatePlayer } from "./store.js";
import { FUNCTION_IDS, SITUATIONS, normalise } from "../shared/notebook.js";

const MAX_ENTRIES = 300;
const LANG = { en: "English", zh: "Chinese", ja: "Japanese", ko: "Korean", es: "Spanish" };

export function phraseSchema() {
  return {
    type: "object",
    properties: {
      save: { type: "boolean" },
      text: { type: "string" },
      meaning: { type: "string" },
      function: { type: "string", enum: [...FUNCTION_IDS, "none"] },
    },
    required: ["save", "text", "meaning", "function"],
    additionalProperties: false,
  };
}

/** The part of the turn instructions about spotting a phrase for the notebook. */
export function phraseInstruction(player) {
  return `- "phrase": if the player's LAST message used a useful, reusable everyday expression in ${LANG[player.target]} that worked
  (you understood it), copy that expression: the part worth remembering, in THEIR words (fix only typos), at most ~10 words.
  Add its meaning as a short, natural translation into ${LANG[player.native]} (not a description) and what it's for ("function"). Skip single words like "yes" / "thanks" alone,
  and anything you didn't understand. Otherwise use { "save": false, "text": "", "meaning": "", "function": "none" }.`;
}

// Words for alphabetic scripts, single characters for Chinese / Japanese / Korean.
const tokens = text => (String(text).toLowerCase().match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]|[\p{L}\p{N}']+/gu) || []);

/** Does the phrase really come from what the player wrote? (most of its words / characters appear there) */
function fromPlayer(phrase, line) {
  const have = new Set(tokens(line));
  const want = tokens(phrase);
  if (want.length < 2) return false;
  return want.filter(w => have.has(w)).length / want.length >= 0.7;
}

function addEntry(playerId, { text, meaning, fn, place, source }) {
  const player = getPlayer(playerId);
  if (!player) return null;
  const notebook = [...(player.notebook || [])];
  const key = normalise(text);
  const existing = notebook.find(e => normalise(e.text) === key && e.lang === player.target);
  if (existing) {
    existing.uses = (existing.uses || 1) + (source === "used" ? 1 : 0);
    existing.at = Date.now();
    updatePlayer(playerId, { notebook });
    return { entry: existing, isNew: false };
  }
  const entry = {
    id: `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
    text: String(text).trim().slice(0, 120), meaning: String(meaning || "").trim().slice(0, 160),
    fn: FUNCTION_IDS.includes(fn) ? fn : "small_talk", place, source, lang: player.target, uses: 1, at: Date.now(),
  };
  notebook.push(entry);
  if (notebook.length > MAX_ENTRIES) notebook.shift();
  updatePlayer(playerId, { notebook });
  return { entry, isNew: true };
}

/** A phrase the character spotted in this turn. Returns { id, isNew } or null. */
export function collectPhrase(playerId, place, phrase, turn, playerLine) {
  if (!phrase?.save || !place) return null;
  if (!turn.understood || (turn.communication_score || 0) < 2) return null;
  const text = String(phrase.text || "").trim();
  if (!text || text.length > 120 || !fromPlayer(text, playerLine)) return null;
  const res = addEntry(playerId, { text, meaning: phrase.meaning, fn: phrase.function, place, source: "used" });
  return res && { id: res.entry.id, isNew: res.isNew };
}

// "Say it better" suggestions the server generated, so only those can be saved (kept briefly per player).
const suggestions = new Map(); // playerId -> [{ id, text, meaning, fn, place }]

export function rememberSuggestion(playerId, s) {
  const id = `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
  const list = [...(suggestions.get(playerId) || []), { id, ...s }].slice(-30);
  suggestions.set(playerId, list);
  return id;
}

export function saveSuggestion(playerId, suggestionId) {
  const s = (suggestions.get(playerId) || []).find(x => x.id === suggestionId);
  if (!s) return null;
  const res = addEntry(playerId, { ...s, source: "suggested" });
  return res && { id: res.entry.id, isNew: res.isNew };
}

export function deleteEntry(playerId, entryId) {
  const player = getPlayer(playerId);
  if (!player) return false;
  updatePlayer(playerId, { notebook: (player.notebook || []).filter(e => e.id !== entryId) });
  return true;
}

/** Everything the notebook panel shows, for the language the player is learning now. */
export function notebookView(playerId) {
  const player = getPlayer(playerId);
  if (!player) return null;
  const entries = (player.notebook || []).filter(e => e.lang === player.target);
  const byPlace = {};
  for (const [place, fns] of Object.entries(SITUATIONS)) {
    const here = entries.filter(e => e.place === place);
    byPlace[place] = {
      count: here.length,
      situations: fns.map(fn => ({ fn, done: here.some(e => e.fn === fn) })),
    };
  }
  return {
    entries: entries.map(({ id, text, meaning, fn, place, source, uses, at }) => ({ id, text, meaning, fn, place, source, uses, at })),
    byPlace,
  };
}
