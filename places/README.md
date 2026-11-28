# Places

Every place in Lingua Town (a shop, a counter, a stall, a bus stop) is one config file here. A new
place is mostly content: write `places/<id>.js`, add it to `places/index.js`, and the server,
the AI prompts, the town drawing, the conversation scene, sounds, voices, the tasks list, the
bag, the expressions and the signs all pick it up.

The server imports these files directly. The browser gets a copy **without the hidden parts**
(character `persona`s and `tasks` with their instructions) from `server/places.js`, served at
`/places/index.js`; the files themselves are never served. `shared/places.js` derives all the
tables the rest of the code uses (buildings, characters, items, expressions, signs…).

## The checklist (a comment at the top of every place file)

1. **Communication unique to this place:** what you can practise here and nowhere else in the game.
2. **Real-life need or interest hook:** e.g. surviving a drive-through, or K-pop.
3. **Multiplayer hook:** trading, co-op, queueing together…
4. **IP-safe:** all brands, idols, songs, series and characters are fictional; no real logos,
   trademarks, song titles, lyrics or likenesses. Music is original or CC0, listed in the main README.

## Fields

All player-facing text is `n(en, zh, ja, ko, es)` (from `_kit.js`).

| Field | What it is |
|---|---|
| `id` | Unique id; also the "scene" of tasks and the place of items. |
| `district` | `"main"` for the main town, or a district from `places/_districts.js` (`"ktown"`): the place then follows the district's sign language and speaking rules. |
| `name` | The place's name in every language. |
| `event` | Optional: only open during a town event (e.g. `"market"`). |
| `groups` | Groups it belongs to: `"food"`, `"shop"`… Group expressions in `_common.js` (`"@food"`) apply to every member; every place is in `"@all"` unless it lists `"!all"` (e.g. the Mexican taco truck shouldn't use Spain's "vale"). |
| `building` | `{ x, y, w, h, door, doorSide, doorAt?, counter?, floor, wall, accent, sign, style?, decor? }` in map px, or `null` outdoors. `door: 0` is a closed kiosk; `style` `{ wall, trim, roof, awning: [a, b] }` (the first places keep theirs in `isoTown.js`); `decor: false` leaves out the flower beds and OPEN sign in front. |
| `area` | Optional `{ x, y, w, h }`: an outdoor area that counts as this place (sounds, research, "where am I"). |
| `landmarks` | Optional: places on the town map that aren't places of their own (scenery like a shrine): `[{ id, name, rect, kind? }]`. |
| `props` | Optional: things drawn in town, `[{ art, x, y, w, h, solid?, group? }]` (`group`: parts of one thing that may touch, for `scripts/check-layout.mjs`); `art` is a key in `public/js/isoTown.js` (PROP_ART: `tacoTruck`, `billboard`). |
| `drive` | Optional: a drive-through's geometry (`lot`, `lane`, `parking`, `speaker`, `window`, `menu`, `carSpeed`); see `places/drivethru.js`. |
| `interior` | `{ art, floor: "planks" \| "tiles" }`: `art` is a key in `public/js/isoInteriors.js` (INTERIORS). |
| `dialogue` | Conversation backdrop: `{ art, counter?: false, outdoor?: true }`; `art` is a key in `public/js/sceneArt.js`. |
| `audio` | `{ music, ambience, outdoor? }`: keys from `public/js/audioConfig.js` (AUDIO_FILES). |
| `handover` | If the character hands things over in a conversation: `{ kind: "food" \| "post", misorders?: [item ids], tickets?: true }` (`tickets`: a meal-ticket shop, only what's on a ticket bought at the machine is served and the ticket becomes the receipt; see `server/ramen.js`) (`misorders`: a noisy first order can be misheard as one of these items; the funny wrong orders can also be handed over). |
| `research` | `{ tags: [...] }`: e.g. `"survival"` / `"interest"`, added to research events about this place. |
| `characters` | `[{ id, order, x, y, color, hat?, event?, name, voice: { gender, pitch, rate }, look, route?, stations?, persona, speaking? }]`. `route` (optional): where they walk inside their building, `[[dx, dy, waitMs], ...]`. `stations` (optional): only reached through special spots (the drive-through speaker and window), not by walking up. `persona` is the AI character (role, personality, scene, opening lines, `reference` menu, `freeChat`, `sells` / `rents`). `speaking` (optional): extra speaking rules, `{ default: "...", es: "..." }` by the player's target language (e.g. a dialect, or code-switching). |
| `tasks` | Task templates: `{ id, level, goal (player's language), hidden (for the character), vars, complications, favour?, quest?, role?, opening?, npc? }` (`npc`: done with another character at the place, e.g. the fan-sign; `till: "no-promo"`: Dalbit 24's till forgets the 1+1 discount once; `outcome: "served" | "kaedama"`: the task only completes once the dish, or the kaedama, was really handed over). `{var}` placeholders are filled from `vars`; a complication (the "twist") is added at random. |
| `items` | What the character can hand over (or, in a self-service store, what's on the shelves): `{ id, effect?, event?, coins?, photocard?, prices?, promo?, cook?, art, name }` (`coins`: paid at the till; `photocard`: an album version with a random card inside; `goods`: "blindbox" / "tokuten" / "kuji", Lantern Fox Patrol goods into the binder, see `server/anime.js`; `prices`: `{ en, zh, ja, ko, es }` numbers in each target language's currency, see `shared/money.js`; `promo: "1+1"`; `cook: { at: "hotwater" \| "microwave", into }`: what it becomes in the store's corner) (art kinds: see `public/js/itemArt.js`). |
| `store` | Optional (Dalbit 24): a self-service store, `{ shelves: [{ id, x, y, items, name }], shelfReach, corner, window, basketMax, bag: { prices }, cookMs }`; see `places/kmart.js` and `server/kmart.js`. |
| `expressions` | Curated local expressions (see `shared/expressions.js` for the fields); `places` defaults to this place. |
| `cultureTips` | `[{ id, title, text, firstVisit? }]`: facts the culture guide (🌏) may rely on, shown as cards by the place's logic; a `firstVisit` tip pops up the first time you talk to someone there. |
| `signs` | Readable text in town: `{ kind: "board" \| "sign" \| "chalk" \| "street" \| "neon", x, y, z, text, bilingual?, color? }`. `bilingual`: in a district with a sign language, shown as e.g. `노래방 · Karaoke` (only Korean for learners of Korean). `color`: a neon sign's glow. |
| `streets` | Optional (a district's street place): the streets to draw, e.g. `{ road, cross }`. |

`scripts/places-snapshot.mjs out.json` dumps everything derived from the places (sorted), so a
change can be checked against a snapshot taken before it.
