// STARMILK (스타밀크): Lingua Town's fictional K-pop group, for Bom Records in K-Town.
// Everything here is invented: the group, the members (names, looks, personalities), the albums,
// the title track and the storyline. No real idols, songs, lyrics or logos. (Names checked against
// web searches in November 2026: no K-pop group or album by these names turned up.)
// Shared by the server (prompts, photocards, trades) and the browser (cards, the binder).

const n = (en, zh, ja, ko, es) => ({ en, zh, ja, ko, es });

export const GROUP = {
  name: n("STARMILK", "STARMILK（星牛奶）", "STARMILK（スターミルク）", "스타밀크", "STARMILK"),
  fandom: n("Milkies", "Milkies（小奶星）", "ミルキーズ", "밀키즈", "Milkies"),
  debut: "debuted two years ago with the single 'Sugar Satellite'",
};

// Five members. look/outfit use the avatar options (public/js/avatar.js), so photocards draw them.
export const MEMBERS = [
  { id: "harin", name: n("Harin", "夏琳", "ハリン", "하린", "Harin"), role: "leader and lyricist",
    personality: "calm, thoughtful, writes the group's lyrics, loves rainy days and old films",
    color: "#7b6cf6", look: { skin: "light", hair: "long", hairColor: "black" },
    outfit: { top: { itemId: "tee", color: "lilac" }, bottom: { itemId: "skirt", color: "navy" } } },
  { id: "soi", name: n("Soi", "素伊", "ソイ", "소이", "Soi"), role: "main vocalist",
    personality: "bubbly and warm, laughs at everything, has two cats and talks about them constantly",
    color: "#f15bb5", look: { skin: "fair", hair: "bob", hairColor: "pink" },
    outfit: { top: { itemId: "tee", color: "pink" }, bottom: { itemId: "skirt", color: "pink" } } },
  { id: "daon", name: n("Daon", "多温", "ダオン", "다온", "Daon"), role: "main dancer",
    personality: "shy off stage but fierce on it, very competitive at games, practises until midnight",
    color: "#00bbf9", look: { skin: "tan", hair: "bun", hairColor: "brown" },
    outfit: { top: { itemId: "tee", color: "sky" }, bottom: { itemId: "trousers", color: "black" } } },
  { id: "chaea", name: n("Chaea", "彩雅", "チェア", "채아", "Chaea"), role: "rapper",
    personality: "the joker of the group, does impressions, secretly writes poems",
    color: "#f2b84b", look: { skin: "warm", hair: "spiky", hairColor: "blonde" },
    outfit: { top: { itemId: "tee", color: "yellow" }, bottom: { itemId: "shorts", color: "denim" } } },
  { id: "byeol", name: n("Byeol", "星儿", "ピョル", "별", "Byeol"), role: "youngest member (maknae) and vocalist",
    personality: "sleepy and sweet, bakes cookies for fans, everyone's little sister",
    color: "#00c2a8", look: { skin: "fair", hair: "twintails", hairColor: "brown" },
    outfit: { top: { itemId: "tee", color: "mint" }, bottom: { itemId: "skirt", color: "yellow" } } },
];
export const memberById = id => MEMBERS.find(m => m.id === id) || null;

// The current album (2nd mini album) and its three versions. Each album holds one random photocard.
export const ALBUM = {
  title: "Paper Comet",
  kind: n("2nd mini album", "第二张迷你专辑", "2ndミニアルバム", "미니 2집", "segundo mini álbum"),
  titleTrack: "Paper Comet",
  versions: [
    { id: "sunrise", name: n("Sunrise version", "日出版", "サンライズ盤", "선라이즈 버전", "versión Sunrise"), color: "#ff9f6b",
      about: "orange and pink cover, a photobook shot at dawn on a rooftop" },
    { id: "midnight", name: n("Midnight version", "午夜版", "ミッドナイト盤", "미드나잇 버전", "versión Midnight"), color: "#2b3a8c",
      about: "navy cover with silver stars, a night-time photobook in a planetarium" },
    { id: "daydream", name: n("Daydream version", "白日梦版", "デイドリーム盤", "데이드림 버전", "versión Daydream"), color: "#7fe0cf",
      about: "mint cover, a dreamy photobook in a paper-craft city, plus a sticker sheet" },
  ],
};
export const NEXT_ALBUM = { title: "Orbit Diary", kind: "1st full album", arrives: "in about three weeks (the 15th of next month)" };

// What everyone in K-Town is talking about (given to the characters).
export const STORYLINE = `STARMILK (스타밀크) is a fictional five-member K-pop girl group (fans: Milkies / 밀키즈). They ${GROUP.debut}.
This week is their COMEBACK: the 2nd mini album "Paper Comet" with the title track "Paper Comet"; the music video has the members
folding paper comets on a rooftop and was a big hit. The album comes in three versions (Sunrise, Midnight, Daydream), each with a
random member photocard, so fans buy several and trade. This weekend there's a fan-sign at Bom Records (one member each day).
Their 1st full album "Orbit Diary" has just been announced: pre-orders are open and it arrives ${NEXT_ALBUM.arrives}.
Members: ${MEMBERS.map(m => `${m.name.en} (${m.name.ko}): ${m.role}, ${m.personality}`).join("; ")}.
Never quote or make up song lyrics.`;

// ---------------------------------------------------------------- photocards
// One card per member per version, plus a signed polaroid of each member from the fan-sign.
export const PHOTOCARDS = [
  ...ALBUM.versions.flatMap(v => MEMBERS.map(m => ({ id: `pc-${v.id}-${m.id}`, member: m.id, version: v.id }))),
  ...MEMBERS.map(m => ({ id: `pc-signed-${m.id}`, member: m.id, version: "signed", signed: true })),
];
export const photocardById = id => PHOTOCARDS.find(c => c.id === id) || null;
export const SIGNED_NAME = n("Signed polaroid", "签名拍立得", "サイン入りチェキ", "사인 폴라로이드", "Polaroid firmada");

/** A card's label in a language, e.g. "Soi · Sunrise version". */
export function photocardLabel(card, lang) {
  const m = memberById(card.member);
  const v = ALBUM.versions.find(x => x.id === card.version);
  return `${m?.name[lang] ?? m?.name.en} · ${v ? v.name[lang] ?? v.name.en : SIGNED_NAME[lang] ?? SIGNED_NAME.en}`;
}

/** Today's fan-sign member (changes every day). */
export function fanSignMember(day = new Date()) {
  const d = Math.floor(day.getTime() / 86_400_000);
  return MEMBERS[d % MEMBERS.length];
}

// Hangul: trades with a learner of Korean need at least one Korean message from them.
export const HANGUL = /[가-힣]/;
