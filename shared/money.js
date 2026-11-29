// Prices are in US dollars everywhere: the whole town is in Los Angeles, USA (shared/places.js ->
// settingOf), whatever language you're learning. (The game's own coins and Little Tokyo's 100-yen gacha
// coins are game items, not prices.) Used where the server adds up a bill (the convenience store's till)
// and where prices are shown.
const usd = v => "$" + v.toFixed(2);

/** A price like "$2.49". */
export const money = v => usd(v); // (a second argument, the old language, is ignored)

/** Add up prices without floating-point dust (to the cent). */
export const sum = values => Math.round(values.reduce((a, b) => a + Math.round(b * 100), 0)) / 100;
