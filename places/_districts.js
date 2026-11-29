// Districts: the main town, and neighbourhoods behind gateways (seamless: the same map, extended).
// A place belongs to one (places/<id>.js → district). A district can set:
//   area      the map rectangle it covers (the main town is everything else)
//   gate      where you walk in (for directions)
//   arrive    "subway": no way in on foot, only by subway (shared/subway.js)
//   lazy      draw its decorations and signs only when you first go there
//   signLang  signs and shop names show this language (with the player's target language next to it,
//             unless they're learning it: then only this language, for full immersion)
//   speaking  rules for every character here, by the player's target language ("default" for the rest)
//   setting   where it really is (fixed, whatever language the player learns); a place can be more specific
//             (places/<id>.js → setting). The whole town is in Los Angeles, USA: prices in US dollars.
import { LT_AREA, LT_PAVED } from "../shared/littletokyo.js";
import { n } from "./_kit.js";

export const DISTRICTS = {
  main: {
    id: "main",
    name: n("Riverside", "河畔镇", "リバーサイド", "리버사이드", "Riverside"),
    setting: { where: "Riverside, a neighbourhood near downtown Los Angeles, California, USA", culture: "American: English signs, prices in US dollars (sales tax added at the till), tipping at sit-down restaurants and a tip jar at many counters, friendly small talk with staff", menuLang: "en" },
  },
  ktown: {
    id: "ktown",
    name: n("K-Town", "韩国城", "コリアタウン", "코리아타운", "Barrio coreano"),
    setting: { where: "Koreatown (K-Town), Los Angeles, USA", culture: "a Korean-American neighbourhood: Korean and English signs, Korean shops and food, prices in US dollars", menuLang: "ko" },
    // (950 deep: room between Seoul Street and the gateway, so nothing crowds the gate on screen)
    area: { x: 860, y: -950, w: 700, h: 950 },
    gate: { x: 1190, y: 0 },
    signLang: "ko",
    speaking: {
      ko: "You're in K-Town, a full Korean immersion zone for this learner: speak ONLY Korean, even if they use English or another language. If they're stuck, simplify your Korean (shorter sentences, easier words), but don't switch languages.",
      default: "You're in K-Town, a Korean neighbourhood. Speak the customer's language, but naturally mix in a few common Korean words and greetings, the way people do in a Korean diaspora neighbourhood (안녕하세요, 감사합니다, 네, 진짜?, 대박, 화이팅, 잠깐만요). Write them in Hangul, at most two or three per reply, with the meaning clear from context (explain them if asked).",
    },
  },
  // Little Tokyo: reached ONLY by subway (a research comparison with K-Town's walk-in gate). Walls all
  // round; the server moves you here at the end of a ride (shared/subway.js, server/subway.js).
  // `lazy`: its decorations and signs are drawn during your first ride (the ride is the loading time).
  littletokyo: {
    id: "littletokyo",
    name: n("Little Tokyo", "小东京", "リトルトーキョー", "리틀 도쿄", "Pequeño Tokio"),
    setting: { where: "Little Tokyo, the historic Japanese-American neighbourhood of Los Angeles, USA", culture: "a Japanese-American shopping street: Japanese and English signs, Japanese shops and food, prices in US dollars", menuLang: "ja" },
    // far off the east edge of the town map, so you can't see the main town from it (or it from the town)
    // a long, narrow shopping street from the station to the shrine (the layout: shared/littletokyo.js)
    area: LT_AREA,
    paved: LT_PAVED,
    arrive: "subway",
    lazy: true,
    signLang: "ja",
    // the same rules as K-Town, for Japanese
    speaking: {
      ja: "You're in Little Tokyo, a full Japanese immersion zone for this learner: speak ONLY Japanese, even if they use English or another language. If they're stuck, simplify your Japanese (shorter sentences, easier words, more hiragana-friendly vocabulary), but don't switch languages.",
      default: "You're in Little Tokyo, a Japanese neighbourhood. Speak the customer's language, but mix in Japanese the way people do in a Japanese diaspora neighbourhood: almost every reply has one to three common Japanese words or greetings (いらっしゃいませ, ありがとうございます, すみません, はい, そうそう, よかった, どうぞ, ちょっと待って). Write these Japanese words in Japanese script (hiragana, katakana or kanji), never spelled out in another alphabet, with the meaning clear from context (explain them if asked). Place names stay as in the names list.",
    },
  },
};
