// How tasks are recommended: every ratio and weight in one place, to adjust freely.
// Used by server/tasks.js (drawing tasks) and the browser (the interests pop-up and Profile).
//
// Stages:
//  - new      tutorial not finished, or the First Week not started / in progress: main-town tasks only.
//  - settled  the First Week finished, skipped or paused: tasks follow the language you're learning.
// Buckets (where a task is, compared with the language you're learning):
//  - home     the area that matches your language: Little Tokyo for Japanese, K-Town for Korean; the main
//             town for English (and for languages without a district of their own).
//  - everyday main-town tasks (bank, apartments, post office, café…) for learners whose home is a district.
//  - explore  tasks in a district that doesn't match your language: rare, at most one on the list.
const n = (en, zh, ja, ko, es) => ({ en, zh, ja, ko, es });

export const TASK_MIX = {
  // the district that matches each language (no entry: the main town is home)
  homeDistrict: { ja: "littletokyo", ko: "ktown" },
  // the share of each bucket among the tasks on your list, by stage and whether home is a district
  shares: {
    new: { home: 1, everyday: 0, explore: 0 },           // main-town tasks only (home = main town here)
    settledMainTown: { home: 0.9, everyday: 0, explore: 0.1 },        // learning English (or a language without a district)
    settledDistrict: { home: 2 / 3, everyday: 1 / 3, explore: 0.08 }, // learning Japanese or Korean
  },
  exploreMax: 1,              // at most this many explore tasks on the list at once
  // fewer unused tasks than this in your home district (at your level): lean on main-town tasks for now
  minUnusedHome: 6,
  // walking or riding into your home district tops your list up to this many tasks there (listed first)
  localWhenInside: 2,
  // interests: a task's weight × (1 + boost × score), between min and max. score: +1 for each interest you
  // picked that the task has, plus what you do (below), minus "Not interested" clicks.
  interest: { boost: 0.6, min: 0.25, max: 2.5, picked: 1, notInterested: -1 },
  // behaviour: tasks done per category and minutes spent at its places nudge the score (capped)
  behaviour: { perTaskDone: 0.08, perMinute: 0.01, cap: 0.8 },
};

export const INTERESTS = {
  kpop: n("K-pop", "K-pop", "K-POP", "K-pop", "K-pop"),
  anime: n("Anime & manga", "动漫", "アニメ・マンガ", "애니메이션·만화", "Anime y manga"),
  food: n("Food", "美食", "グルメ", "음식", "Comida"),
  shopping: n("Shopping & fashion", "购物与时尚", "ショッピング・ファッション", "쇼핑·패션", "Compras y moda"),
  travel: n("Travel", "旅行", "旅行", "여행", "Viajes"),
  everyday: n("Everyday life", "日常生活", "日常生活", "일상생활", "Vida cotidiana"),
};
export const INTEREST_IDS = Object.keys(INTERESTS);

// Every task's categories: by place, and a few tasks of their own (template id).
export const PLACE_INTERESTS = {
  restaurant: ["food"], cafe: ["food", "everyday"], matcha: ["food"], tacotruck: ["food", "travel"],
  drivethru: ["food", "everyday"], market: ["food", "shopping"],
  clothing: ["shopping"], post: ["everyday"], bank: ["everyday"], apartments: ["everyday"], street: ["travel", "everyday"],
  albumstore: ["kpop", "shopping"], kmart: ["food", "everyday"],
  ramen: ["food"], animestore: ["anime", "shopping"],
};
export const TEMPLATE_INTERESTS = {
  "street-bus": ["travel"], "street-help-tourist": ["travel"],
  "kmart-ramyeon": ["food", "kpop"], "kmart-help": ["travel", "food"],
  "anime-exchange": ["anime", "travel"], "ramen-recommend": ["food", "travel"],
  "clothing-return": ["shopping", "everyday"], "apt-repair": ["everyday"],
};
/** A template's interest categories. */
export const interestsOf = template => TEMPLATE_INTERESTS[template.id] || PLACE_INTERESTS[template.scene] || ["everyday"];
