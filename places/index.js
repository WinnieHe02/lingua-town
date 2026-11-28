// Every place in Lingua Town, in drawing order. To add a place: write places/<id>.js (copy one of
// these, see places/README.md) and add it here. Nothing else needs to change for a place that
// reuses existing art; new art is registered by key (interior.art / dialogue.art).
//
// The server imports this file directly. The browser gets a copy without the hidden parts
// (character personas and task instructions): server/places.js serves it at /places/index.js.
import restaurant from "./restaurant.js";
import cafe from "./cafe.js";
import matcha from "./matcha.js";
import clothing from "./clothing.js";
import post from "./post.js";
import bank from "./bank.js";
import apartments from "./apartments.js";
import street from "./street.js";
import market from "./market.js";
import drivethru from "./drivethru.js";
import tacotruck from "./tacotruck.js";
import ktown from "./ktown.js";
import albumstore from "./albumstore.js";
import kmart from "./kmart.js";
import subway from "./subway.js";
import ltstation from "./ltstation.js";
import wagashi from "./wagashi.js";
import ramen from "./ramen.js";
import animestore from "./animestore.js";
import littletokyo from "./littletokyo.js";
export { COMMON_EXPRESSIONS } from "./_common.js";
export { DISTRICTS } from "./_districts.js";

export const PLACE_LIST = [restaurant, cafe, matcha, clothing, post, bank, apartments, street, market, drivethru, tacotruck, ktown, albumstore, kmart, subway,
  // Little Tokyo (the station first: its area is inside the district's)
  ltstation, wagashi, ramen, animestore, littletokyo];
