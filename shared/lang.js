// Which language is a message mostly written in? Used for the co-op language rule (server) and
// the gentle reminder (browser), so a rough guess is fine. Decided by script first: hangul → Korean, kana → Japanese, other CJK
// characters → Chinese (each counts as two letters, as they pack more meaning per character).
// Latin text is Spanish if it has Spanish letters or several common Spanish words, else English.
// Returns a language code, or null when there are no letters at all (numbers, emoji…).
const SPANISH_WORDS = new Set([
  "el", "la", "los", "las", "un", "una", "y", "que", "de", "es", "en", "por", "para", "con", "no", "sí", "si",
  "hola", "gracias", "quiero", "tengo", "cuánto", "cuanto", "dónde", "donde", "qué", "bueno", "muy", "pero",
  "yo", "tú", "tu", "usted", "está", "esta", "son", "hay", "vale", "mi", "me", "te", "se", "lo", "al", "del",
]);

export function detectLang(text) {
  const count = re => (text.match(re) || []).length;
  const hangul = count(/[가-힯ᄀ-ᇿ㄰-㆏]/g);
  const kana = count(/[぀-ヿ]/g);
  const han = count(/[㐀-鿿豈-﫿]/g);
  const latin = count(/[A-Za-zÀ-ÿñÑ]/g);
  if (!hangul && !kana && !han && !latin) return null;

  const cjk = Math.max(hangul, kana + han);
  if (cjk * 2 >= latin) {
    if (hangul >= kana + han) return "ko";
    return kana > 0 ? "ja" : "zh";
  }
  if (/[ñáéíóúü¿¡]/i.test(text)) return "es";
  const words = text.toLowerCase().match(/[a-zñáéíóúü]+/g) || [];
  const spanish = words.filter(w => SPANISH_WORDS.has(w)).length;
  return spanish >= 2 && spanish / words.length >= 0.25 ? "es" : "en";
}

/**
 * Is this message written in the round's language? true / false, or null when it's too short to tell
 * (a number, "ok", an emoji). English and Spanish are told apart cautiously: a message only counts as
 * "not Spanish" when it is clearly English, and vice versa.
 */
export function inLanguage(text, lang) {
  const letters = (text.match(/[\p{L}]/gu) || []).length;
  if (letters < 3) return null;
  const got = detectLang(text);
  if (!got) return null;
  if (got === lang) return true;
  if (lang === "ja" && got === "zh") return null; // kanji-only Japanese looks like Chinese
  const latin = l => l === "en" || l === "es";
  if (latin(got) && latin(lang)) {
    if (lang === "en") return false;          // clearly Spanish (accents or several Spanish words)
    // Spanish round: "en" only means "no Spanish markers found"; reject only longer clearly-English messages.
    const words = text.toLowerCase().match(/[a-z]+/g) || [];
    const english = words.filter(w => ENGLISH_WORDS.has(w)).length;
    return words.length >= 3 && english >= 2 ? false : null;
  }
  return false;
}

const ENGLISH_WORDS = new Set([
  "the", "a", "an", "is", "are", "i", "you", "it", "what", "how", "much", "do", "does", "have", "has", "and", "of",
  "to", "in", "my", "your", "please", "thanks", "thank", "want", "which", "where", "can", "price", "this", "that",
]);
