# Little Tokyo: Japanese for a native speaker to check

Everything in Little Tokyo that is written in Japanese, or that teaches something about Japanese
culture, starts as **not reviewed** (`reviewed: false` on culture tips and expressions). Please check
each item: is it natural, correct, and what a Japanese person in a Japanese neighbourhood abroad
would actually write or say? Mark each row ✅ (fine), ✏️ (change: write the fix) or ❌ (remove).
When an item is approved, set `reviewed: true` on it in the file named (or tick it here for signs).

Curated expressions (with usage notes and minimum levels) also go through
`node scripts/expressions-review.mjs` → `docs/expressions-review/`.

## Milestone 2: signs (shown in Japanese; learners of other languages see a translation next to them)

| # | Where | Japanese | Meaning | File | OK? |
|---|---|---|---|---|---|
| 1 | Title card / map | リトルトーキョー | Little Tokyo | `places/_districts.js` | |
| 2 | Station sign | Ⓜ 地下鉄 → 町の広場 | Subway → Town Square | `places/ltstation.js` | |
| 3 | Station name | リトルトーキョー駅 | Little Tokyo station | `places/ltstation.js` | |
| 4 | Banner | ようこそ リトルトーキョーへ | Welcome to Little Tokyo | `places/littletokyo.js` | |
| 5 | Street sign | さくら通り | Sakura Street | `places/littletokyo.js` | |
| 6 | Ramen shop | らーめん 星丸 | Hoshimaru Ramen (fictional) | `places/littletokyo.js` | |
| 7 | Door sign | 準備中 | Closed for now (getting ready) | `places/littletokyo.js`, `places/wagashi.js` | |
| 8 | Anime goods store | くもまるホビー アニメグッズ | Kumomaru Hobby · anime goods (fictional) | `places/littletokyo.js` | |
| 9 | Vending machines | つめた〜い / あったか〜い | Cold / Hot (the labels on the drink buttons) | `places/littletokyo.js` | |
| 10 | Pub | 居酒屋 たぬき | Izakaya Tanuki (fictional) | `places/littletokyo.js` | |
| 11 | Pub door | 17時から営業 | Open from 5 pm | `places/littletokyo.js` | |
| 12 | Shrine | さくら神社 | Sakura Shrine (fictional) | `places/littletokyo.js` | |
| 13 | Sweets shop | 和菓子 月見堂 | Tsukimidō Japanese sweets (fictional) | `places/wagashi.js` | |
| 14 | Map label | 自動販売機 | Vending machines | `places/littletokyo.js` (landmarks) | |
| 15 | Ticket machine and train announcements | (see `MACHINE` and `ANNOUNCE`) | the Milestone 1 subway texts | `shared/subway.js` | |

## Milestone 2: culture tips (`reviewed: false`)

| # | Tip | File | OK? |
|---|---|---|---|
| 1 | **準備中 and 営業中 on the door**: shops hang 営業中 (open) or 準備中 (getting ready, closed for now); restaurants often close between lunch and dinner with 準備中; a noren over the door usually means open, taken in at closing. | `places/wagashi.js` → `lt-junbichu` | |

## Milestone 3: Hoshimaru Ramen

### Signs and the meal-ticket machine (`shared/ramen.js`, `places/ramen.js`)

| # | Where | Japanese | Meaning | OK? |
|---|---|---|---|---|
| 1 | Shop sign | らーめん 星丸 | Hoshimaru Ramen (fictional) | |
| 2 | Door sign | 営業中 | Open | |
| 3 | Machine title / ticket | 食券 | Meal ticket | |
| 4 | Machine screen | お選びください | Please choose | |
| 5 | Machine screen after a press | 食券をお取りください | Please take your ticket | |
| 6 | Buttons | 醤油らーめん · 味噌らーめん · とんこつらーめん · 替玉 · 餃子 · ライス · ウーロン茶 | the menu | |
| 7 | Backdrop menu tags | 醤油 · 味噌 · とんこつ · 替玉 · 餃子 · ライス | the menu | |
| 8 | Backdrop noren | ら ー 麺 | ramen | |
| 9 | Receipt (ticket) | 🎫 食券 · とんこつらーめん · 🪙6, then e.g. 麺かため・味ふつう・油少なめ | what the chef wrote | |
| 10 | Chef's job title | 大将 | the owner-chef (how regulars address him) | |

### Expressions for learners of Japanese (`reviewed: false`, `places/ramen.js`)

| # | Expression | Min. level | Usage note (short) | OK? |
|---|---|---|---|---|
| 1 | 食券 | 1 | Buy it at the machine and hand it over; 「食券お願いします」 if you forget | |
| 2 | かため (also 固め, 硬め, バリカタ) | 2 | Answer to 「麺のかたさは？」: かため / ふつう / やわらかめ | |
| 3 | 濃いめ (薄め) | 2 | Answer to 「味の濃さは？」; 油多め / 油少なめ for oil | |
| 4 | 替玉お願いします | 2 | When the noodles are gone but the soup isn't | |
| 5 | 〜抜きで | 3 | 「チャーシュー抜きで」, 「ネギ抜きで」 | |
| 6 | ごちそうさまでした | 1 | Said on your way out; staff answer 「ありがとうございました！」 | |

### Culture tips (`reviewed: false`, `places/ramen.js`)

| # | Tip | OK? |
|---|---|---|
| 1 | **Ticket first, then the counter** (`lt-shokken`): many ramen shops are 食券制; you've paid, so no bill at the end. | |
| 2 | **You don't answer いらっしゃいませ** (`lt-irasshaimase`): it's shouted at everyone; customers nod or say nothing; answering "hello" isn't rude but may get a puzzled look. | |
| 3 | **Slurp away** (`lt-slurp`): slurping cools the noodles and brings out the smell; eat while firm; drinking from the bowl is fine. | |
| 4 | **No tipping** (`lt-notip`): no tipping in Japan, nor in Japanese-run restaurants abroad that follow the custom; staff may run after you with the money; 「ごちそうさまでした」 is the thank-you. Is "nor abroad" fair for a Japanese restaurant in the US? | |

### What the chef is told (`places/ramen.js` → knowledge)

| # | Fact | OK? |
|---|---|---|
| 1 | Customers say 「替玉お願いします」; most people ask for kaedama かため or バリカタ. | |
| 2 | Shoyu soup is chicken-based (no pork); miso uses pork and chicken; tonkotsu is pork bone. Every bowl comes with チャーシュー, a half egg, spring onion and nori. | |
| 3 | Staff say 「食券をお願いします」 / 「先に食券をお買い求めください」 to someone without a ticket. | |

## Milestone 4: Kumomaru Hobby (anime goods)

### Names and signs (`shared/anime.js`, `places/animestore.js`)

| # | Where | Japanese | Meaning | OK? |
|---|---|---|---|---|
| 1 | Series title | ちょうちん狐パトロール (short: ちょうパト) | Lantern Fox Patrol (fictional). Is the short form natural? | |
| 2 | Characters | アカリ · ミオ · ツバキ · ゴンタ · ホタル | the five characters | |
| 3 | Store | くもまるホビー アニメグッズ | Kumomaru Hobby · anime goods (fictional) | |
| 4 | Poster board | ちょうパト 第2期 放送中 | Season 2 on air (shortened so it fits) | |
| 5 | Door | 営業中 | Open | |
| 6 | Goods names | 缶バッジ · ミニキャラ缶バッジ · シークレット缶バッジ · 店舗特典缶バッジ | badge · chibi badge · secret badge · store bonus badge | |
| 7 | Kuji prizes | A賞 アカリぬいぐるみ · B賞 ミオ アクリルスタンド · C賞 ハンドタオル · D賞 ステッカー · ラストワン賞 光るちょうちんライト | the prizes | |
| 8 | Items | 缶バッジ（ブラインド） · ちょうちん狐パトロール 限定版画集 · 予約票：アカリ フィギュア · 一番くじの券 | what Mika hands over | |
| 9 | Price list | 限定版画集（店舗特典つき） · 予約：アカリフィギュア（内金） · 一番くじ（1回） | the reference card | |
| 10 | Clerk's job | 店員 | store clerk | |
| 11 | Trade phrase buttons | 譲： · 求： · 交換お願いします！ · いいですよ！ · ありがとうございます！ | what players tap in a 譲/求 trade | |

### Expressions for learners of Japanese (`reviewed: false`, `places/animestore.js`)

| # | Expression | Min. level | Usage note (short) | OK? |
|---|---|---|---|---|
| 1 | 特典 | 2 | 店舗特典 (this store only), 予約特典 (for reserving), 初回特典 (first pressing); fans pick a store by its 特典 | |
| 2 | 限定 | 2 | 限定版, 数量限定, 店舗限定; often 「なくなり次第終了」 | |
| 3 | 予約できますか？ | 2 | you'll hear 入荷, 内金 / 予約金, 予約票 | |
| 4 | 一番くじ | 2 | 「1回お願いします」; the board shows 残り; ラストワン賞 for the last ticket | |
| 5 | 譲・求 | 2 | 「譲：ゴンタ 求：ツバキ」, then 「交換お願いします！」 | |
| 6 | 推し | 2 | 「推しは誰ですか？」; 推し活 | |
| 7 | 交換お願いします | 1 | polite and standard between fans who don't know each other; 「ありがとうございました！」 after | |

### Culture tips (`reviewed: false`, `places/animestore.js`)

| # | Tip | OK? |
|---|---|---|
| 1 | **特典: why fans pick a store** (`lt-tokuten`, first visit): the same artbook or Blu-ray comes with a different free bonus at each store; fans check the list and reserve early. | |
| 2 | **Ichiban Kuji: every ticket wins** (`lt-kuji`): convenience stores and hobby shops; A is rarest; the board shows what's left; the last ticket also wins the Last One prize. | |
| 3 | **譲 and 求: how fans trade** (`lt-yuzumoto`): 譲 = have, to give; 求 = want; trades between strangers are polite and quick. | |

### What the clerk is told

| # | Fact | OK? |
|---|---|---|
| 1 | The reservation deposit is 内金 (rest paid on arrival); reserving gets a 予約特典. Is 内金 or 予約金 the more natural word in a hobby shop? | |
| 2 | Kuji: you pick a ticket, peel it open, get the prize written on it. | |

## Playtest round: gacha, coin change, new tasks, the store's new boards

### Signs, machines and the kuji board

| # | Where | Japanese | Meaning | OK? |
|---|---|---|---|---|
| 1 | Board in the store | 新作入荷 (backdrop: 新作入荷！) | New arrivals | |
| 2 | Board by the machines | ガチャガチャ | Gacha machines | |
| 3 | Gacha machines | ミニらーめんどんぶり · ちょうパト ミニフィギュア · ねこキーホルダー | the three machines | |
| 4 | Gacha items | 醤油らーめん · 味噌らーめん · とんこつらーめん · 餃子 · 金のどんぶり（レア） / アカリ · ミオ · ツバキ · ゴンタ · ホタル · 光るアカリ（シークレット） / トラねこ · 黒ねこ · 白ねこ · 三毛ねこ · 招きねこ（レア） | what's inside | |
| 5 | Coin | 100円玉 | 100-yen coin | |
| 6 | Kuji board (backdrop) | 残り 4 / 5 · 最後の1枚に | 4 of 5 left · for the last ticket | |
| 7 | Sweets shop | 和菓子 月見堂 / 準備中 | Tsukimidō sweets / closed for now | |

### Expressions (`reviewed: false`, `places/animestore.js`)

| # | Expression | Min. level | Usage note (short) | OK? |
|---|---|---|---|---|
| 1 | 両替できますか？ | 1 | 「100円玉に両替できますか？」; shops have a 両替機 or the staff change money | |
| 2 | ガチャ | 2 | 「ガチャを回す」; 「ダブった」 = a double, which is when fans trade | |

### Culture tip (`reviewed: false`)

| # | Tip | OK? |
|---|---|---|
| 1 | **Gacha machines take 100-yen coins** (`lt-ryougae`): everywhere in Japan; most take only 100-yen coins, so shops have a change machine or staff who'll change money; 200–500 yen a turn. | |

### New tasks: Japanese the characters are told to use

| # | Where | Japanese | OK? |
|---|---|---|---|
| 1 | Ramen, side dish and water | お冷はセルフでお願いします (water is self-service) | |
| 2 | Ramen, "too salty" fix | スープ割り (adding light soup to a strong bowl) | |
| 3 | Ramen, recommendation | ゆず塩 (a seasonal yuzu salt ramen, sold out) | |
| 4 | Anime store, gift | プレゼント用に包みますか？ (shall I gift-wrap it?) | |
| 5 | Anime store, sold out | 完売 / 売り切れ · 入荷は来週の火曜日 | |
| 6 | Anime store, coin change | 両替できますか？ / 100円玉に替えてもらえますか？ | |

## Milestone 2: what the characters are told

| # | Rule / fact | File | OK? |
|---|---|---|---|
| 1 | Learners of Japanese: everyone in Little Tokyo speaks only Japanese, simplified if needed. | `places/_districts.js` → `speaking.ja` | |
| 2 | Everyone else: their own target language with one to three everyday Japanese words per reply (いらっしゃいませ, ありがとうございます, すみません, はい, そうそう, よかった, どうぞ, ちょっと待って), in Japanese script. Are these the words a Japanese shopkeeper abroad really mixes in? | `places/_districts.js` → `speaking.default` | |
| 3 | Mrs. Mori (森さん), who runs the sweets shop: shrine etiquette "bow twice, clap twice, bow once" (二礼二拍手一礼); sweets she sells (dorayaki, daifuku, dango, sakura mochi in spring). | `places/wagashi.js` | |
