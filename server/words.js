// Word lookups, full-sentence translations and the vocabulary book.
//  • A lookup explains one word as it's used in its sentence: meaning in the player's own language,
//    how to read it (pinyin, furigana + romaji, romanization, IPA) and a short note.
//  • A full-sentence translation of a character's line is free, but finishing that conversation's
//    task without one earns a small bonus (checked in npcBrain via markTranslated).
//  • The vocabulary book keeps saved words with where they were found.
// Both lookups and translations are cached, rate-limited separately from conversations, and logged
// as research events (which word was looked up and where; never what the player wrote).
import crypto from "node:crypto";
import { getPlayer, updatePlayer } from "./store.js";
import { logEvent } from "./analytics.js";
import { aiAvailable, callJson, logApiError, markTranslated } from "./npcBrain.js";

const LANG = { en: "English", zh: "Chinese (Mandarin, simplified)", ja: "Japanese", ko: "Korean", es: "Spanish" };
const READING = {
  zh: "Hanyu Pinyin with tone marks, syllables separated by spaces (e.g. \"kā fēi\")",
  ja: "the reading in hiragana, then romaji in brackets (e.g. \"こおり (koori)\"); for words written only in kana, just the romaji",
  ko: "Revised Romanization of Korean (e.g. \"aiseu amerikano\")",
  en: "a simple American English IPA transcription between slashes (e.g. /ˈmiːdiəm/)",
  es: "the syllables with the stressed one in capitals, then IPA (e.g. \"me-DIA-no /meˈðjano/\")",
};
const SOURCES = new Set(["npc", "menu", "sign", "receipt", "local"]);
const MAX_VOCAB = 500;
const clamp = (s, n) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);

// ---------------------------------------------------------------- rate limit and cache
const calls = new Map(); // playerId -> timestamps (lookups + translations), separate from conversations
function allow(playerId, perMinute = 30) {
  const now = Date.now();
  const list = (calls.get(playerId) || []).filter(at => now - at < 60_000);
  if (list.length >= perMinute) { calls.set(playerId, list); return false; }
  list.push(now);
  calls.set(playerId, list);
  return true;
}

const cache = new Map(); // key -> result (small LRU)
function remember(k, v) {
  cache.delete(k);
  cache.set(k, v);
  if (cache.size > 3000) cache.delete(cache.keys().next().value);
  return v;
}

// ---------------------------------------------------------------- one word
const WORD_SCHEMA = {
  type: "object",
  properties: {
    headword: { type: "string" },
    reading: { type: "string" },
    meaning: { type: "string" },
    part_of_speech: { type: "string" },
    note: { type: "string" },
  },
  required: ["headword", "reading", "meaning", "part_of_speech", "note"],
  additionalProperties: false,
};

/** Explain a word as used in its sentence. */
export async function lookupWord(playerId, { word, sentence, source, place }) {
  const player = getPlayer(playerId);
  const w = clamp(word, 40), sent = clamp(sentence, 400);
  if (!player || !w) return { error: "invalid" };
  const src = SOURCES.has(source) ? source : "npc";
  logEvent(playerId, "word_lookup", { word: w, source: src, place: clamp(place, 20) || null, lang: player.target, level: player.level });
  if (!aiAvailable()) return { error: "offline" };
  const k = `w|${player.target}|${player.native}|${w}|${sent}`;
  if (cache.has(k)) return { word: cache.get(k) };
  if (!allow(playerId)) return { error: "rate" };
  try {
    const raw = await callJson({
      system: `You are a friendly bilingual dictionary for a learner of ${LANG[player.target]} whose own language is ${LANG[player.native]}.
Explain ONE word (or short fixed expression) exactly as it is used in the given sentence.
- "headword": the dictionary form if it differs (e.g. the infinitive, the singular), otherwise the word itself, in ${LANG[player.target]}.
- "reading": ${READING[player.target]}. For the word as written in the sentence.
- "meaning": its meaning HERE, in ${LANG[player.native]}: a short natural gloss (1–6 words), not a definition.
- "part_of_speech": in ${LANG[player.native]}, one or two words.
- "note": in ${LANG[player.native]}, at most one short sentence that helps a learner (a common collocation, politeness, a false friend), or "" if nothing useful.
If the "word" is a name or a number, say so briefly in "meaning".
If the word is from ANOTHER language mixed into the sentence (e.g. a Spanish word at the taco truck, a Korean word in K-Town),
explain it as a word of that language: "headword" and "reading" in that language, and start "note" with the language's name in ${LANG[player.native]}.`,
      messages: [{ role: "user", content: `Sentence: ${sent || w}\nWord: ${w}` }],
      schema: WORD_SCHEMA,
      maxTokens: 400,
      effort: "low", // a quick dictionary answer
    });
    if (!raw?.meaning) return { error: "unavailable" };
    const result = {
      word: w,
      headword: clamp(raw.headword, 40) || w,
      reading: clamp(raw.reading, 80),
      meaning: clamp(raw.meaning, 80),
      pos: clamp(raw.part_of_speech, 30),
      note: clamp(raw.note, 200),
    };
    return { word: remember(k, result) };
  } catch (err) {
    logApiError("lookup", err);
    return { error: "unavailable" };
  }
}

// ---------------------------------------------------------------- a whole line
const LINE_SCHEMA = { type: "object", properties: { translation: { type: "string" } }, required: ["translation"], additionalProperties: false };

/**
 * Translate a line into the player's language. For a character's line in an open conversation
 * (npcId given), that conversation no longer earns the no-translation bonus.
 */
export async function translateLine(playerId, { text, npcId, source, prompted }) {
  const player = getPlayer(playerId);
  const line = clamp(text, 500);
  if (!player || !line) return { error: "invalid" };
  const src = SOURCES.has(source) ? source : "npc";
  const counted = npcId ? markTranslated(playerId, String(npcId), String(text ?? "").trim()) : false;
  logEvent(playerId, "translate_line", { source: src, npcId: npcId || null, level: player.level, prompted: Boolean(prompted), bonusLost: counted });
  if (src === "sign") return { error: "local" }; // signs come with their translation; this only logs it
  if (!aiAvailable()) return { error: "offline" };
  const k = `t|${player.target}|${player.native}|${line}`;
  if (cache.has(k)) return { translation: cache.get(k) };
  if (!allow(playerId)) return { error: "rate" };
  try {
    const raw = await callJson({
      system: `Translate the ${LANG[player.target]} text into natural, everyday ${LANG[player.native]}. Keep names, prices and numbers. Output only the translation in "translation".`,
      messages: [{ role: "user", content: line }],
      schema: LINE_SCHEMA,
      maxTokens: 600,
      effort: "low",
    });
    if (!raw?.translation) return { error: "unavailable" };
    return { translation: remember(k, clamp(raw.translation, 600)) };
  } catch (err) {
    logApiError("translate", err);
    return { error: "unavailable" };
  }
}

/** The player chose to guess instead of seeing the translation (research only). */
export function guessedFirst(playerId, { source }) {
  const player = getPlayer(playerId);
  if (!player) return { error: "invalid" };
  logEvent(playerId, "translate_guess", { source: SOURCES.has(source) ? source : "npc", level: player.level });
  return { ok: true };
}

// ---------------------------------------------------------------- the vocabulary book
const vocabOf = player => player.vocab || [];

export function vocabList(playerId) {
  const player = getPlayer(playerId);
  return player ? { vocab: vocabOf(player) } : { error: "invalid" };
}

export function vocabAdd(playerId, w) {
  const player = getPlayer(playerId);
  if (!player || !w || typeof w !== "object") return { error: "invalid" };
  const entry = {
    id: crypto.randomBytes(5).toString("hex"),
    word: clamp(w.word, 40),
    headword: clamp(w.headword, 40),
    reading: clamp(w.reading, 80),
    meaning: clamp(w.meaning, 80),
    pos: clamp(w.pos, 30),
    note: clamp(w.note, 240), // local expressions keep their usage note
    sentence: clamp(w.sentence, 400),
    source: SOURCES.has(w.source) ? w.source : "npc",
    place: clamp(w.place, 40),
    who: clamp(w.who, 30), // which character said it
    lang: player.target,
    at: Date.now(),
  };
  if (!entry.word) return { error: "invalid" };
  const list = vocabOf(player);
  const same = list.find(v => v.lang === entry.lang && (v.headword || v.word) === (entry.headword || entry.word) && v.meaning === entry.meaning);
  if (same) return { vocab: list, id: same.id, already: true };
  const vocab = [entry, ...list].slice(0, MAX_VOCAB);
  updatePlayer(playerId, { vocab });
  logEvent(playerId, "vocab_add", { word: entry.word, source: entry.source, place: entry.place || null, lang: entry.lang });
  return { vocab, id: entry.id };
}

export function vocabRemove(playerId, id) {
  const player = getPlayer(playerId);
  if (!player) return { error: "invalid" };
  const vocab = vocabOf(player).filter(v => v.id !== id);
  updatePlayer(playerId, { vocab });
  logEvent(playerId, "vocab_remove", {});
  return { vocab };
}

/** Voice input (research): "heard" when speech became text, "sent" with whether it was edited first. */
export function voiceUsed(playerId, { phase, chars, edited }) {
  const player = getPlayer(playerId);
  if (!player) return { error: "invalid" };
  if (phase === "heard") logEvent(playerId, "voice_input", { lang: player.target, chars: Math.min(500, Number(chars) || 0) });
  else if (phase === "sent") logEvent(playerId, "voice_sent", { lang: player.target, edited: Boolean(edited) });
  return { ok: true };
}

/** A curated local expression was tapped (research). */
export function expressionViewed(playerId, { id }) {
  logEvent(playerId, "expression_view", { id: clamp(id, 30) });
  return { ok: true };
}

/** A review round (research: how often the book is actually used). */
export function vocabReviewed(playerId, { seen, known }) {
  const n = x => Math.max(0, Math.min(500, Number(x) || 0));
  logEvent(playerId, "vocab_review", { seen: n(seen), known: n(known) });
  return { ok: true };
}
