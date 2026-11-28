// Prices in the currency of the language you're learning (the town's rule: English → US dollars,
// Chinese → yuan, Japanese → yen, Korean → won, Spanish → euros). Used where the server adds up
// a bill (the convenience store's till) and where prices are shown.
const FORMAT = {
  en: v => `$${v.toFixed(2)}`,
  zh: v => `${Number.isInteger(v) ? v : v.toFixed(1)}元`,
  ja: v => `¥${Math.round(v).toLocaleString("en-US")}`,
  ko: v => `${Math.round(v).toLocaleString("en-US")}원`,
  es: v => `${v.toFixed(2).replace(".", ",")} €`,
};

/** A price like "$2.49" / "1,800원" for the given language. */
export const money = (v, lang) => (FORMAT[lang] || FORMAT.en)(v);

/** Add up prices without floating-point dust (to the cent). */
export const sum = values => Math.round(values.reduce((a, b) => a + Math.round(b * 100), 0)) / 100;
