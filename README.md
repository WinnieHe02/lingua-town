# Lingua Town · 语言小镇

**▶ 在线试玩 · Play online: https://lingua-town-zv8q.onrender.com**
<sub>Free server: if nobody has played for a while, the first load takes about a minute to wake up. Progress resets when the server restarts.</sub>

A multiplayer language-learning town. Players learn **English, Chinese, Japanese, Korean or Spanish** (from any of
the others) by doing everyday tasks (ordering coffee, asking for directions, buying clothes) with AI characters and
with each other.

The design follows how immersion actually works: you learn when you're **understood despite imperfect sentences**,
and you pick up correct forms from how people reply. So the game rewards successful communication, never perfect
grammar. The AI characters answer what you *mean*, and quietly use the correct form in their reply instead of
correcting you.

Built for the HGSE "Vibe Coding" course project.

---

## 1. Setup

You need **Node.js 22.13 or newer** (https://nodejs.org; it includes the SQLite database the game uses) and, for the AI characters, an **Anthropic API key**
(https://console.anthropic.com).

```bash
cd lingua-town
npm install
```

Save your API key (input is hidden), or copy `.env.example` to `.env` and paste it after `ANTHROPIC_API_KEY=`:

```bash
python3 scripts/set-api-key.py
```

Start the server:

```bash
npm start
```

Open **http://localhost:3000**. (`npm run dev` restarts the server automatically when you edit server code.)

**No API key?** The game still runs in *offline mode*: characters give canned replies, but tasks, coins, the shop,
multiplayer and co-op all work, which is handy for testing without spending credit.

### Settings (`.env`)

| Variable | Default | What it does |
|---|---|---|
| `ANTHROPIC_API_KEY` | (none) | Your key. Only the server uses it; it never reaches the browser. |
| `NPC_MODEL` | `claude-haiku-5-5` | Model for the AI characters. |
| `NPC_EFFORT` | `low` | `low` gives the fastest replies; try `medium` for richer ones. |
| `NPC_CALLS_PER_MINUTE` | `20` | Per-player limit on AI calls, to protect your budget when sharing the game. |
| `PORT` | `3000` | Port the server listens on (hosting services set this for you). |
| `DB_FILE` | `data/lingua.db` | The SQLite database: players, accounts, analytics, surveys, reports. |
| `ADMIN_PASSWORD` | (none) | Turns on the admin page at `/admin` (any username, this password). |
| `DATA_FILE` | `data/db.json` | The old JSON save file; imported into the database once, the first time it's empty. |
| `FORCE_EVENTS` | (none) | Switch town events on for a demo, e.g. `rain,lunar_new_year` or `all` (`rain`, `lunar_new_year`, `thanksgiving`). |
| `TOWN_GOAL` | `20` | Tasks the whole town must finish in a day to open the evening street market. Lower it for a small class. |
| `DEV_TOOLS` | (off) | `1` turns on test-only events (jump to a spot, top up coins, reset the ticket machine, assign a task: `server/devTools.js`) for the AI playtester and for checking places by hand. They only answer a browser or script on the same computer, never through a tunnel. Don't set it on a shared server. |

To reset everything (players, accounts, memories), stop the server and delete `data/lingua.db*`. Back up with
`npm run backup`. **Deploying for real:** see [DEPLOY.md](DEPLOY.md).

The project folder may contain spaces (e.g. `vibe coding`): the database path is built with `fileURLToPath`, so the
server always finds `data/lingua.db` inside the project. (An older version turned the space into `%20` and quietly
started a second, empty database in a folder named `vibe%20coding`; if you see such a folder, it was merged back into
`data/lingua.db`, with backups in `backups/`, and can be deleted.)

---

## 2. How to play

1. **Create a player:** name, native language, the language you want to learn (English, 中文, 日本語, 한국어 or
   Español), level, avatar colour, and a **username and password** (no email). The interface is shown in your native
   language. On another device, choose *Log in*. You'll be asked once whether you'd like to take part in the research
   (optional; 18+), and if so, three quick confidence questions (again a week later).
2. **Move** with WASD or the arrow keys. Walk up to a character and press **E** to talk.
   New players get a **step-by-step tutorial** instead of a page of instructions: one short line at a time in their
   own language, with a pulsing pointer at the door, character or button to use. Each step moves on only when it's
   done (walk → go to the café → talk to the barista → order → get the drink → open the Bag); there's a *Skip
   tutorial* link, and progress is saved per player (`shared/tutorial.js`, `server/tutorial.js`, `public/js/ui/tutorial.js`,
   lines in `ui/tutorialText.js`). The Bag, Closet, Notebook and Friends buttons stay hidden until they're first
   useful (something handed to you, clothes bought, a phrase saved, another player nearby), then appear with a short
   pointer. **Once the tutorial is finished or skipped, every main button is always shown** (the server's
   `tutorialState` returns them all), and Profile has a **👕 Closet** shortcut. Players from before the tutorial
   existed see everything as before. Banners (offline, events) push the HUD down instead of covering it, and toasts sit
   in the space between the HUD and the buttons, so nothing ever covers the main buttons or the player card. Tutorial steps and skips are logged as
   research events. After the tutorial, new players are offered **🧳 First Week** (optional): a short storyline of a student's first week abroad, shown as
   a card at the top of the task list (see below).
3. **Tasks** are listed on the left, in your native language. Go to the place and do it in the language you're
   learning. Finishing a task gives coins and a new task appears; **↻** swaps a task you don't want, and **🙅 Not
   interested** swaps it and shows fewer like it. A task in a district that doesn't match your language is marked
   **🧭 Explore** (at most one at a time). After your first finished task, a short optional pop-up asks what you're
   into (K-pop, anime, food, shopping, travel, everyday life); change it any time in Profile. See *Task
   recommendations* below.
4. Expressions that work go into your **📒 Notebook** automatically. Stuck? Press **💡 Hint** for a few useful words and a sentence starter (never a full translation).
   Confused by what's going on? **🌏 Culture tip** (on the speech bubble) explains the local custom in your native
   language. Under each of your messages, **✨ Say it better** shows a more natural way to say it, only when you ask.
5. Spend coins at the **Clothing Store**, by asking the shop assistant for the item, colour and size you want.
   Or find a home: ask **Mrs. Park**, the building manager at Maple Apartments, to rent you a flat (studio,
   one-bedroom or balcony flat). Your flat number shows in your HUD and on your player card.
   Change your hair and clothes any time in **👕 Closet**.
6. **Real things change hands.** When a character serves you, they turn away to prepare it, put it on the counter, and it
   lands in your hand (other players see what you're holding), with a **receipt** in the language you're learning showing
   what they understood. Sometimes it's noisy and they mishear you: tell them "this isn't what I ordered" in your target
   language to get it fixed (+10 bonus coins). The post office gives stamps and receipts, Mrs. Park gives a key and a
   lease, and clothes go into a shopping bag. Open **🎒 Bag** to hold things, re-read receipts, or eat / drink for a small
   effect (coffee makes you walk faster for 30 seconds, sweets make hearts…).
7. Press **Enter** to chat with players near you (the first time, you accept the community guidelines). Click a player to
   **invite them to a co-op task**, **add them as a friend**, mute/block them, or **🚩 report** them.
   **👥 Friends** shows who's online and where (📍 Go jumps next to them), friend requests, recent co-op partners, online
   guides, and your **invite link**: a friend who joins with it becomes your friend automatically and you both get 40 coins.
   Experienced players can switch on **🧭 Guide** to help newcomers (🌱 on their name tag); a newcomer can thank a guide
   who really talked with them (+15 coins; 3 thanks make you a *Town Guide*, 10 a *Senior Guide*).
   Every task anyone finishes counts toward the **🏮 town goal** for the day; when the town reaches it together, the
   **evening street market** opens on Main Street (lanterns, stalls and Rosa's snacks from around the world).
8. **Sound:** each place has its own ambience and music, and **🔊** (top left) has volume sliders for music, ambience
   and voices plus mute-all (saved with your player). To hear a character's line, press **🔊** next to it (or **🐢** to
   hear it slowly); nothing is read aloud automatically.
9. **❓** opens the in-game guide at any time.
10. **On a phone or tablet** (switched on automatically for touch screens; laptops are unchanged): walk with the
   on-screen **joystick** (bottom left) or **tap the ground** to walk there; **tap a character** to walk up to them
   (through the shop door if needed) and start talking, or tap the green **Talk** button when you're near someone.
   The town chat folds into the **💬** button (a red dot shows new messages). The HUD becomes compact (icon buttons,
   folded task list), and in conversations the speech bubble sits along the bottom so the character's face stays visible.
   Code: `public/js/touch.js` and the tap-to-walk part of `TownScene.js`.

---

## 3. Testing multiplayer with two browser windows

Tabs in the same browser share one saved player, so give the second window its own *profile slot* with `?slot=2`:

1. Window 1: **http://localhost:3000**, create player A, e.g. *中文 native* (learning English).
2. Window 2: **http://localhost:3000/?slot=2**, create player B, e.g. *English native* (learning Chinese).
3. Put the windows side by side and walk the two players close together. You should see:
   - each other moving in real time, with name tags showing language badges;
   - a green 🤝 **Language partner** ring (A's native language is B's target, and vice versa);
   - proximity chat (Enter) with speech bubbles; walk apart and messages stop arriving.
4. **Co-op:** in window 1, click player B → *Invite to a co-op task* → accept in window 2. Each of you sees only half
   of the information. Round 1 is in A's target language, round 2 in B's. Try writing in the wrong language to see
   the gentle reminder.
5. **Safety:** click a player → *Mute* (only for you) or *Block* (neither of you sees the other's messages).

A private/incognito window or a second browser works as well. Use `?slot=3`, `?slot=4`… for more players.

### Automatic checks

| Command | What it checks |
|---|---|
| `node scripts/check-layout.mjs [littletokyo\|ktown\|main] [--svg out.svg]` | Nothing hides a machine, the station, the shrine, the billboard or the bench; no sign or name tag covers anything (in every target language). `main` also checks the town's houses and trees. `--svg` draws what it checked. |
| `node scripts/check-paths.mjs [littletokyo\|ktown]` | Every door, interior, character (within talking range), machine and shopfront can be walked to from where you arrive. |
| `node scripts/check-task-mix.mjs` | Simulates 3,000 task lists per kind of player: the share of main-town / home-district / other-district tasks, and never more than one Explore task. |
| `node scripts/check-gacha.mjs` | Every gacha machine's odds add up to 100 with one rare item; 100,000 simulated turns per machine match the printed odds; the kuji box; the 10-a-day limits; days follow the player's time zone. |
| `node scripts/check-looks.mjs` | Every character's clothes exist in that colour. |

### The AI playtester (`npm run playtest`)

Simulated learners played by the Anthropic API try every task at their level through the game's **real** logic, and
write `playtest-report.md`: a tasks × personas table (✅ completed, ❌ stuck, 💥 error, ⏭️ not automated, ⚠️ flagged
lines), then details and transcripts for every failure.

```bash
npm run playtest
npm run playtest -- --persona ja-beginner --task ramen-order
npm run playtest -- --max-calls 1200 --parallel 3 --all
```

- **How:** it starts its own copy of the server (port 3099, a throwaway database in the system temp folder,
  `DEV_TOOLS=1`), so the real game and `data/lingua.db` are never touched. Each persona signs up over a raw
  Socket.IO connection (the same events the browser sends), becomes a settled player, gets each task assigned, reads
  the goal in their native language, talks to the character and uses the real actions where the task needs them: the
  ramen ticket machine and 食券を渡す, Dalbit 24's shelves and microwave, the gacha machines, the fan-sign line.
- **Personas** (all Chinese native speakers): a Japanese beginner who makes grammar mistakes, a Japanese intermediate,
  a Korean beginner, an English beginner, and a "confused player" who asks off-topic questions and sometimes writes in
  Chinese.
- **Recorded per task:** completed or stuck (max 12 turns), turns, server errors, and, from one judge call per task,
  character lines that send the player to things that don't exist or can't be used, leak the hidden goal, lowest price
  or answer, or aren't in the expected language.
- **Cost:** personas and the judge use the cheapest model (`PLAYTEST_MODEL`, default `claude-haiku-5-5`); the
  characters use `NPC_MODEL`. Every model call counts toward `--max-calls` (default 500); the estimated cost is
  printed at the end (prices per million tokens: `PLAYTEST_PRICE_IN` / `PLAYTEST_PRICE_OUT`, default $1 / $5: check
  current pricing). A full run of all five personas (58 tasks) took 6 minutes and about $2.30. `--task` / `--persona`
  run just one; `--all` keeps transcripts for passing tasks too.
- **Not automated:** the drive-through (it needs driving a car) and event-only characters.
- It tests whether tasks **work**, not whether they're fun or clear: that still needs human playtests.

### Checking places by hand

Start the server with `DEV_TOOLS=1` and open the game with `?debug` (`http://localhost:3000/?debug`). In the browser
console, `window.__game` is the Phaser game, and the dev events can be sent through the game's own connection:

```js
const net = await import("/js/net.js");
await net.request("dev:goto", { x: 3365, y: -436 });   // Little Tokyo station exit
await net.request("dev:coins", { n: 30 });
await net.request("dev:yen100", { n: 30 });            // 100-yen coins, today's pulls back to zero
await net.request("dev:freshRamen");                    // as if you'd never used the ticket machine
```

---

## 4. Letting classmates on other devices join

The server is one Node process serving both the game and the real-time connection, so anything that can expose
port 3000 works.

### Same Wi-Fi (quickest for a classroom)

Find your computer's local IP (macOS: *System Settings → Wi-Fi → Details*, e.g. `192.168.1.23`). Classmates open
`http://192.168.1.23:3000`. If macOS asks whether to allow incoming connections for `node`, click *Allow*.

### A tunnel from your laptop (ngrok or Cloudflare)

While `npm start` is running, in a second terminal:

```bash
ngrok http 3000
```

Share the `https://….ngrok-free.app` address it prints (needs a free ngrok account). Or, with no account:

```bash
cloudflared tunnel --url http://localhost:3000
```

The game only works while your laptop and the tunnel are running.

### Deploying so it stays online

See **[DEPLOY.md](DEPLOY.md)**: Render, Railway or your own server, the settings, a persistent disk for the
database, backups, and a checklist before you share the link.

**Budget note:** anyone with the link can talk to the AI characters using your key. The per-player limit
(`NPC_CALLS_PER_MINUTE`) helps; also set a monthly spend limit in the Anthropic Console, and take the deployment down
after the course.

---

## 5. How it works

### Tech stack
- **Browser:** Phaser 3 + plain HTML/CSS panels. No build step: files in `public/` are served as is.
- **Isometric view** (`public/js/isoTown.js`): the game logic runs on a flat top-down map (`shared/world.js`);
  the town is only *drawn* isometrically, so the server and collisions don't know about the 3D look. Arrow keys move
  in screen directions. Long objects are drawn in short pieces so characters sort correctly in front of / behind them.
- **Conversation scenes** (`public/js/ui/dialogue.js`, `public/js/sceneArt.js`): talking to a character opens a
  full-screen scene of the place (café counter, restaurant hatch, clothing store, bus stop) with the character large in
  the middle. They talk, blink, smile when you communicate well and look puzzled when they don't understand.
- **Avatars** (`public/js/avatar.js`): chibi characters drawn with the Canvas API; one renderer for town sprites,
  the closet preview and the closet's item icons.
- **Server:** Node.js + Express + Socket.IO (real-time positions, chat, co-op, NPC conversations).
- **AI:** Anthropic API, called **only from the server** (`server/npcBrain.js`).
- **Storage:** SQLite (`data/lingua.db`, Node's built-in `node:sqlite`). Players log in with a username and password;
  the browser keeps a login token. Other players only ever see a hashed public ID.

### AI characters (`server/prompts.js`, `server/npcBrain.js`)
- Seven characters: **Lin** the barista, **Chen** the waiter, **Ava** the shop assistant, **Tom** at the bus stop,
  **Yui** at the Matcha House, **Max** at the Post Office and **Mrs. Park**, the manager of Maple Apartments.
  Each always speaks the *current player's target language* (with a local name, menu and prices: dollars, 元, yen,
  won or euros), and culture tips follow that town's customs (US, China, Japan, Korea, Spain).
- The characters walk around their place (behind the counter, between the tables, by the racks) and stop to face
  you when you come close; a few passers-by stroll along the street. Routes depend only on the clock
  (`public/js/wander.js`), so every player sees them in the same place.
- The system prompt tells them to: respond to meaning; **recast errors naturally** instead of correcting them; react
  realistically to truly unclear input (ask, guess, or bring the wrong thing); match the player's level; stay in
  character and never switch to the player's native language; and use their **memory** of the player.
- Every turn the model returns JSON, enforced with a JSON schema and validated again on the server:
  `{ reply, understood, communication_score (1–3), task_progress, task_complete }` (+ `purchase` for the shop).
  If the API fails, the output is unusable, or the model refuses, the character says an in-character
  "sorry, could you say that again?" line in the target language and the game carries on.
- After 2 struggling turns in a row (not understood, or score 1), the character is told to **simplify** automatically.
- When you leave a conversation, the model writes a 1–2 sentence **memory** of you (e.g. "Usually orders an iced
  latte"), which the character uses next time ("Back again? The usual?").
- Menus, price lists, a bus sign and a town map keep the characters' facts consistent.

### Notice-board missions (`shared/missions.js`, `server/missions.js`, `public/js/ui/missions.js`)
- The three flyers on the notice board in Town Square (marked with a bobbing 📌 while there's something new)
  each open a cute poster in the language you're learning (every word tappable), with tear-off tabs: tear one off
  (or press the button) to take the mission. How it works is explained in your own language.
- **🐱 Lost cat (daily, team-friendly):** Mrs. Park's orange cat Mango is hiding somewhere in town (one shared spot,
  so helpers can meet). Ask any character in the language you're learning; they saw her and tell you where. You
  only spot Mango when you're close. She's shy: **two helpers who are both looking for her can pick her up at
  once**; alone, you sit still beside her for 15 seconds. She then follows you home, and Mrs. Park notices her the
  moment you walk in: say something to her to finish (+30 🪙 and the 🐱 Cat Rescuer badge on your name tag).
  After each rescue Mango slips out again somewhere new. Everything is checked on the server (positions, who's
  close, how long you waited).
- **🗣️ Language exchange (daily):** finish a 🤝 co-op task with another player for +15 🪙 and the 🌏 badge.
- **🏠 Room for rent:** adds "ask about the room" at Maple Apartments to your tasks.
- Research events: `mission_poster`, `mission_accept`, `mission_cat_caught` (team or solo, team size),
  `mission_done`, `mission_give_up`.

### Word lookup, translation and the vocabulary book (`server/words.js`, `public/js/ui/words.js`, `ui/vocab.js`)
- Every word in a character's line (chat bubble and speech bubble), on a menu board and on a sign can be tapped.
  Words are split with the browser's `Intl.Segmenter`, so Chinese and Japanese work without spaces. A tap shows a
  small card: the meaning *in that sentence* in your own language, how to read it (pinyin, hiragana + romaji, Korean
  romanization, or IPA), a short note, 🔊, and **＋ Add to vocabulary book**. Tapping a sign in town opens it word
  by word.
- The whole line in your language is behind a 🌐 button on each line. Beginners see it straight away;
  intermediate and advanced players are first asked "Try guessing first?" (with *Show translation* and *I'll guess*).
- Translation never costs coins. Finishing a task without any full-sentence translation in that conversation earns
  **+3 🪙** (decided on the server: it only counts translations of lines that character really said).
- The vocabulary book is a tab in 📒 Notebook: each word with its reading, meaning, the sentence it came from
  (word highlighted), where and from whom. Remove words, or **Review** them as flashcards.
- Research events: `word_lookup`, `translate_line` (with whether the guess prompt was shown and whether the bonus
  was lost), `translate_guess`, `vocab_add`, `vocab_remove`, `vocab_review`. Lookups and translations are cached
  and rate-limited separately from conversations, and use low effort so they come back in about two seconds.

### Local, natural expressions (`shared/expressions.js`)
- A curated list of real everyday expressions per language and place (e.g. Korean café 아아 = iced americano,
  뜨아 = hot americano; Chinese 打包, 少冰, 扫码; Japanese お持ち帰り, ポイントカード; Spain's ¿Qué te pongo?, vale; US
  "for here or to go", "the check"), each with its meaning and a usage note in every player language, the places
  where it fits, a register and the minimum level (2 = Intermediate, 3 = Advanced).
- Characters are given only the entries for their place and the player's level, and told not to use any other
  slang. Beginners get none (standard language only).
- When a character's line contains one, it's highlighted in green: tap it for the explanation in your language
  and **＋ Add** it to the vocabulary book (marked as a local expression, with its note).
- **Every entry is `reviewed: false`** until a native speaker has checked it. `node scripts/expressions-review.mjs`
  writes one Markdown and one CSV file per language to `docs/expressions-review/` to send to reviewers; set
  `reviewed: true` on each approved entry and re-run the script.
- Research events: `expression_used` (which ones a character used), `expression_view` (tapped).

### Voice input (`public/js/listen.js`, `speech/browserListen.js`, `ui/voiceInput.js`)
- A 🎤 push-to-talk button in conversations: hold it and speak (or tap once to start and again to stop). It
  listens in the language you're learning (en-US, zh-CN, ja-JP, ko-KR, es-ES), shows the words in the message box
  as you speak, and leaves the result there for you to check or edit. **It never sends by itself.**
- Browsers without speech recognition (e.g. Firefox) don't show the button; the first conversation shows a
  one-time tip to use Chrome or Edge. Microphone refused, nothing heard, or no connection each get a short message.
- Provider-swappable, like the voices: `listen.js` is the only thing the game calls; `speech/browserListen.js` is
  the only file that touches the browser's SpeechRecognition. A cloud speech-to-text service can replace it with a
  provider that has the same `available()`, `start(lang, handlers)` and `stop()`, passed to `setListenProvider()`.
- Note: Chrome and Edge send the audio to their own speech service to recognise it.
- Research events: `voice_input` (speech turned into text) and `voice_sent` (with whether it was edited first).

### Chatting with one player (`server/multiplayer.js` dm*, `public/js/ui/dm.js`)
- Click (or tap) another player for a small menu: a big **💬 Chat** button, then Co-op task / Add friend, and
  Mute / Block / Report.
- Chat opens a panel that says who you're talking to ("only you two can see this"), with a clear **✕ End chat**
  button; Esc does the same. One chat at a time per player. When the other person leaves the chat, leaves town, the
  connection drops or a block happens, the panel says the chat has ended and the message box goes away (a blocked
  person is only told the other one left). Same rules as town chat: 18+, guidelines accepted, rate limited, and the
  lines are kept with the rest of what you heard so a report can include them.

### Where the game is set: Los Angeles (`setting` in `places/`, `shared/places.js` → `settingOf`)
- **The setting never follows the language you're learning.** The whole town is in Los Angeles, USA: the main
  town (Riverside, near downtown), K-Town (LA's Koreatown) and Little Tokyo (LA's Little Tokyo). Every place config
  says where it really is and what its local culture is (`setting: { where, culture, menuLang }`), e.g. the taco truck
  is a Mexican-owned truck from Guadalajara parked in LA; Hoshimaru Ramen keeps Japanese ramen-shop customs.
- **Characters** get the setting as fixed facts: they speak your target language because the game lets everyone
  understand them, but they're still in LA and never claim to be in another country (`server/prompts.js`).
- **🌏 Culture tips and event cards** explain the culture of the place you're at, compared with your home culture,
  never the customs of a country that speaks your target language.
- **Money:** prices are in US dollars everywhere (menus, price lists, receipts, Dalbit 24's till, the co-op picnic,
  signs: `shared/money.js`). The game's coins 🪙, Little Tokyo's 100-yen gacha coins and the coin-priced ramen
  tickets are game items and stay as they are.
- **Original names:** menus show each dish in the language the place really writes it in (`menuLang`: Spanish at
  the taco truck, Japanese at the ramen counter, English at American places), with your target language's reading
  underneath; both are tappable. A sign can do the same (`original` + `originalLang`: the taco truck's chalkboard).
- The AI playtester's judge flags any character line that puts a place in another country, city or currency.

### Places (`places/`, `shared/places.js`, `server/places.js`)
- Every place is one config file in `places/<id>.js`: its building, interior and conversation art (by key), characters
  (persona, voice, look, optional speaking rules), task templates with levels and random twists, the items it hands over,
  curated local expressions, culture tips, signs and menus in every language, music and ambience, and research tags.
  A new place is mostly content: write the file and add it to `places/index.js`. Format and checklist: [places/README.md](places/README.md).
- Each file starts with the place checklist: what communication is unique to it, real-life need or interest hook,
  multiplayer hook, and IP safety.
- The browser gets a copy without personas and task instructions (`/places/index.js`, generated by `server/places.js`).
- `node scripts/places-snapshot.mjs out.json` dumps everything derived from the places, to compare before and after a change.

### The drive-through (`places/drivethru.js`, `server/driveThru.js`, `public/js/ui/driveThru.js`)
- **Maple Drive Coffee**, a fictional American coffee chain on the lot south of the Town Square: a kiosk with a pickup
  window, a lane with a speaker box and a menu board, and two parking bays with cars to borrow.
- **The car:** press E at a parking bay to get in (everyone sees your car, in your colour) and again at a bay to park.
  The car can't leave the lot; the server checks the car's speed and that it stays in the lot.
- **The speaker box:** you order with no one to see, only the speaker. From Intermediate, some words come through as
  ▒▒▒ (static, decided on the server, and the translation sees the same line), so asking "Sorry, could you repeat
  that?" is the natural move: a repetition comes through clearly (Advanced: at most one word lost). Beginners hear
  clearly. Sometimes the speaker also mishears one item. Nothing is handed over here; the confirmed order is passed on.
- **The window:** pull forward, pay, and get your order with a receipt (the usual hand-over). Sometimes the bag is
  wrong (a planned mix-up you can sort out). Drive-through tasks (3 templates, levels 1–3) only complete here.
- **On foot:** walking up to the speaker or the window, the crew politely refuses to serve pedestrians and a culture tip
  explains that many US drive-throughs don't serve people on foot.
- **Queue pressure** (🔊 Sound → "Drive-through queue", on by default): from Intermediate, two cars wait behind you at
  the speaker and the window; at Advanced, a horn sounds if you go quiet for 20 s (at most 3 times). Off for beginners.
- Research events: `drivethru_car` (in / out), `drivethru_station` (speaker / window / foot), `drivethru_order`,
  `drivethru_repeat` (the crew repeated because you asked), `culture_tip` (place, tip), `drivethru_queue`, `drivethru_honk`.

### The taco truck and the hints up the road (`places/tacotruck.js`, `places/street.js`)
- **Tacos El Colibrí**, a Mexican taco truck at the corner of Main Street and Station Road (on the way to the gateway).
  Don Memo is from Guadalajara. With **Spanish learners** he speaks **Mexican Spanish** (usted / "joven", ¿qué le
  damos?, ¿con todo?, para aquí o para llevar, ahorita, prices in pesos; never Spain's "vale"), overriding the town's
  usual Spain-based Spanish. With **everyone else** he speaks their target language with a few Spanish words mixed in
  (¡Buenas!, ¿con todo?, ¡provecho!). Tapping a Spanish word explains it as Spanish.
- Menu: tacos al pastor / asada / suadero, quesadilla, burrito norteño, elote, aguas frescas. 3 tasks (levels 1–3), 6
  curated Mexican expressions (`es-mx-*`, unreviewed), and culture tips: how a taco truck works (shown on your first
  visit), burritos being a northern-Mexico / US thing, and Mexican vs Spain's Spanish.
- **Hints in the main town**: a "K-Town →" street sign on Station Road, a Korean BBQ poster at the bus stop, and a
  billboard for a fictional anime series ("Lantern Fox Patrol", an original cartoon fox) in the flower beds by the
  crossroads. All are readable signs in the language you're learning (tap to translate). Matcha House is unchanged.

### Little Tokyo, the second district: getting there by subway (`shared/subway.js`, `server/subway.js`, `public/js/ui/subway.js`)
- **Subway only** (a research comparison: K-Town is walk-in through its gate). Little Tokyo is off the east edge of
  the town map, walled in, and the camera and walking are limited to the region you're in (`regionAt` in
  `shared/world.js`), so you never see the town from it. A step can't leave the region (the server checks).
- **The entrance** is on Main Street at the corner of Maple Park (`places/subway.js`); Little Tokyo's station is
  `places/ltstation.js`; the district's streets are `places/littletokyo.js`.
- **The ticket machine** speaks the language you're learning (the screen text can be tapped word by word): buy a
  ticket (2 🪙, pick the right stop among stops on other lines; after two wrong tries the stops are shown in your
  language too) or a transit card (8 🪙 once, then just tap). The server checks you're at the entrance, the stop,
  the coins and the ticket.
- **The ride:** the server moves you at once; the browser shows ~6 s on the train (tunnel lights, swaying straps,
  the next-station display, a chime and the announcement, read aloud and tappable) while it draws Little Tokyo for the
  first time (`lazy: true` in `places/_districts.js`: the ride is its loading time). The music fades out and the
  train rumbles; on arrival a title card ("リトルトーキョー · Little Tokyo") and the district's music fades in through the
  audio manager. The way back works the same.
- **Research:** `subway_card`, `subway_ticket` (how: ticket / card, wrong stops tried, seconds at the machine),
  `subway_ride`; every `district_enter` / `district_exit` now says `how` (walk, subway, friend, join, leave). The admin
  page puts K-Town and Little Tokyo side by side: walked in vs. by subway, time, tasks done, trades, and how many
  players came back on another day.

### Little Tokyo: a shopping street, and the language rules (`shared/littletokyo.js`, `places/littletokyo.js`, `places/wagashi.js`)
- **The layout is one file:** `shared/littletokyo.js` holds every lot, prop and machine position; the place configs,
  the ramen ticket machine, the gacha machines, the subway station and the people walking around all take their
  positions from it, so the street can be rearranged there alone.
- **A Japanese shopping street (商店街):** one narrow street, Sakura Street (さくら通り), from the subway stairs at the
  west end, under a 商店街 arch, to **Sakura Shrine** at the east end (a torii across the end of the street, a small
  gravel forecourt, the shrine and stone lanterns). About 2,300 map units: roughly 10 seconds' walk.
  - **North side** (shops facing the street, doors on it), west to east: **Tsukimidō** (wagashi; Mrs. Mori sweeps
    at the corner of her shop), a greengrocer, a pharmacy, **Hoshimaru Ramen** (its 食券機 outside, left of the
    door), three vending machines in a recess, **Kumomaru Hobby** (its three gacha machines out front on the street),
    a coffee shop, **Izakaya Tanuki** (opens at 5 pm), rice crackers, second-hand books, tenugui, tea.
  - **South side:** low scenery shops seen from behind, with striped awnings and name boards on the street side
    (coin laundry, taiyaki, florist, watch shop, tofu, kimono, hardware, dango, photo studio, rice), plus two
    recesses: parked bicycles, and a bench with potted plants.
  - Noren at the doors, four red lantern strings across the street, drifting petals. Only the street, the station
    forecourt and the shrine grounds are paved; grass and cherry trees are behind the two rows and round the shrine.
  - Scenery shops have no door and no tasks; their names are in Japanese only (tap one to read it). Mrs. Mori's
    directions describe this street (`places/wagashi.js`).
- **Checked automatically** (`scripts/check-layout.mjs`, `scripts/check-paths.mjs`): in a row of shops, each one hides
  part of its neighbour's side wall, which is how a street looks from this angle, so the layout check allows a thing to
  be partly hidden behind something in front of it, **except** what you need to see or use (machines, the station, the
  shrine and torii, the bench, the bicycles). Signs and name tags must always be clear; a name tag over its own shop's
  sign is fine (the game fades the sign). Long bilingual signs are stacked on two lines (`signLines` in
  `shared/places.js`); `localOnly` signs show only the district's language; `lift` draws a sign over the roof it
  stands on.
- **Signs** are in Japanese with the language you're learning next to them; learners of Japanese see Japanese only.
- **The language rules** are K-Town's, for Japanese (`speaking` in `places/_districts.js`): learners of Japanese
  get a full immersion zone (only Japanese); everyone else hears their target language with one to three everyday
  Japanese words per reply, in Japanese script.
- **Mrs. Mori (森さん)**, who runs the sweets shop, is out front sweeping: she chats and gives directions round
  Little Tokyo, and the first time you talk to her, a culture tip explains 準備中 / 営業中 door signs.
- **The town map** has a tab for each part of town (Riverside with K-Town, and Little Tokyo); it opens on the one
  you're in, or the one with the place you tapped. Places that aren't places of their own yet are `landmarks` in
  the place config. **Town residents** in the Notebook are grouped by district.
- **For a native Japanese speaker to check:** `docs/little-tokyo-review.md` lists every Japanese sign, culture tip
  and speaking rule in Little Tokyo (culture tips and expressions start as `reviewed: false`).

### Task recommendations (`shared/taskMix.js`, `server/tasks.js`, `public/js/ui/interests.js`)
Every ratio and weight is in one config file, `shared/taskMix.js`, to adjust freely.
- **Stages:** *new* (tutorial not finished, or the First Week not started / in progress): main-town tasks only.
  *Settled* (the First Week finished, skipped **or paused**): tasks follow the language you're learning.
- **Buckets:** *home* (the district that matches your language: Little Tokyo for Japanese, K-Town for Korean; the main
  town for English and languages without a district), *everyday* (main-town tasks, for learners whose home is a
  district) and *explore* (a district that doesn't match your language). Shares, settled: learning Japanese or Korean
  about 2/3 home and 1/3 everyday; learning English about 90% main town. Explore tasks come in rarely, **at most one on
  the list at a time** (the "task where you are" counts too), and are marked **🧭 Explore**. The label is decided
  live with the same rule as the limit, so switching languages never leaves a stale one.
- **Too few unused home tasks** at your level (fewer than 6): lean on main-town tasks for now.
- **Interests** (K-pop, anime & manga, food, shopping & fashion, travel, everyday life) are never asked during sign-up:
  an optional pop-up appears right after your first finished task, and Profile lets you change them. Each task has
  categories (by place, and a few of its own); picked interests raise a task's weight, what you actually do (tasks
  done, minutes at places of that kind) nudges it, and **🙅 Not interested** lowers it (and swaps the task).
- Lists drawn under older rules are tidied: tasks your stage doesn't offer, and explore tasks beyond the first, make
  way (never one you're talking about). `node scripts/check-task-mix.mjs` simulates the mix.
- **Research:** `task_offered` (bucket, rule, stage, district, shortage), `tasks_tidied`, `task_not_interested`,
  `interests_set` (source: pop-up, skip or profile); `task_complete` now records district, categories, bucket and
  target language. The admin page has a recommendations summary (interests by target language, tasks done by district
  per target language, "Not interested" clicks, categories done, offers by rule and bucket).

### Tasks where you are (`server/tasks.js`)
- In a district (K-Town, Little Tokyo), **new tasks come from that district first**, and walking or riding in tops
  your list up to two tasks there (tasks from elsewhere are swapped out; they come back later; not during the First
  Week). Local tasks are listed first (marked `here`). Logged as `tasks_local`.
- **Never "no task here" at a main place:** talking to someone at a place with tasks when none of yours is there (or
  during the First Week) gives you a task for that place on the spot (`player.hereTask`, logged `task_here`),
  paid like any other.
- The conversation is in the language you're learning, as always; the district's code-switching rules apply.
- Hoshimaru Ramen and Kumomaru Hobby each have **at least two tasks at every level** (ramen: order / side dish and
  water · kaedama / pork-free · recommendation / "too salty" fix; anime store: limited artbook / coin change ·
  reservation / Ichiban Kuji · gift for a fan / sold out, so reserve). `outcome` on a template checks the real
  result: "served", "delivered", "exchange", "kaedama", "item:<id>".

### Little Tokyo: gacha machines, 100-yen coins and the daily limits (`shared/gacha.js`, `server/gacha.js`, `public/js/ui/gacha.js`)
- **Three gacha machines (ガチャガチャ)** on Sakura Street in front of Kumomaru Hobby, left of its door, where
  everyone walking by sees them (`GACHA_BOX` in `shared/gacha.js`): tiny ramen bowls (2), Lantern Fox Patrol mini figures
  (3), cat keychains (2), priced in **100-yen coins**. Press E by them: pick a machine, see **the odds of every item**,
  turn the handle (the server draws by those odds), a capsule drops, tap to open it: the toy goes into the 🗂️
  collection, and doubles can be traded with 譲/求.
- **100-yen coins** are a separate in-game coin type you can only get by asking Mika to change coins (両替できますか？):
  her reply sets `exchange_coins` and the server swaps 1 coin for one 100-yen coin (up to 10 at a time). The beginner
  task "anime-exchange" and the culture tip "Gacha machines take 100-yen coins" go with it (the tip says Kumomaru
  Hobby has no change machine: you ask Mika).
- **Responsible design:** in-game coins only, never real money; odds shown on every machine and on the Ichiban Kuji
  board (what's left in the shared box, with the current odds); **10 gacha pulls and 10 kuji draws per player per
  day**, checked on the server (a kuji draw over the limit is refused before the till takes coins). A day is the
  **player's own calendar day**: the browser sends its time zone when it joins (`player.tz`), so the limits start again
  at their midnight, not at UTC midnight (mid-afternoon in the US). `node scripts/check-gacha.mjs` checks the odds and
  the limits.
- **Research:** `gacha_pull` (machine, item, rare, double, pulls today), `gacha_limit`, `kuji_limit`, `coin_exchange`, `kuji_draw`
  (now with draws today and the odds at the time), `goods_trade` (now with `gachaItems`). Admin: a "gacha machines and
  the coin change" table.
- **The store:** posters and a standee of the (fictional) series, a garland, plushies and acrylic stands with price
  tags, a lit figure case, a keychain board, the 新作入荷 board, and the Ichiban Kuji prize board (A–D and the Last
  One prize with pictures, names and how many are left: live in the conversation backdrop too).

### Character looks (`scripts/check-looks.mjs`)
Every character's clothes must exist in `shared/items.js` in that colour. Four didn't (Mika's "sky" hoodie, Kenta's
black tee, Mrs. Mori's navy tee, Jordan's green tee and cap), so those pieces weren't drawn; they're fixed, and
`avatarSpec` now falls back to the basics for any piece that doesn't exist, so nobody is drawn without a top.
`node scripts/check-looks.mjs` checks them all.

### Little Tokyo: Kumomaru Hobby, anime goods (`places/animestore.js`, `shared/anime.js`, `server/anime.js`, `public/js/ui/goods.js`)
- **The series:** "Lantern Fox Patrol" (ちょうちん狐パトロール, ちょうパト), a fictional anime (the billboard in town
  advertises it): Mio, a girl who can see spirits, and Akari, a grumpy fox spirit whose tail glows like a lantern,
  look for the town's lost lights. Five characters: Akari, Mio, Tsubaki (the rival with the red umbrella, the clerk's
  推し), Gonta (a tanuki), Hotaru (a tiny will-o'-wisp). Season 2 is on air. All invented: no real series or brand.
- **Mika, the clerk**, sells (in coins, through the existing hand-over and till):
  - **缶バッジ blind boxes** (2 🪙): a random can badge, 10 designs, plus a secret gold Akari (1 in 12);
  - **the limited artbook** (6 🪙), whose **store bonus (店舗特典)** is a Tsubaki badge you can only get here;
  - **a reservation (予約)** for the Akari figure out next month (3 🪙 deposit, a reservation slip, a 予約特典 postcard);
  - **Ichiban Kuji** (4 🪙 a draw): every ticket wins A, B, C or D; **one box shared by everyone in town**
    (`data/kuji.json`: A×1, B×2, C×5, D×12), and whoever draws the last ticket also gets the Last One prize. Mika's
    prompt always knows what's left in the box. The server draws; she can't choose the prize.
- **The collection binder** (🗂️ Collection, the old 📸 button) now has two tabs: STARMILK photocards and Lantern Fox
  Patrol goods (badges by character, kuji prizes). Badges and prizes pop up big when you get them.
- **譲/求 trades** reuse the photocard trade system (`server/photocards.js`, now with a `kind`: "photocard" or
  "goods"): "🎐 Trade goods (譲/求)" on another player's card. **The Japanese rule (checked on the server):** a learner
  of Japanese can only confirm once BOTH players have sent a message in Japanese (kana, or kanji; for a Chinese
  speaker kana, since kanji alone could be Chinese). Phrase buttons (譲：, 求：, 交換お願いします！, いいですよ！,
  ありがとうございます！) let anyone write their part. Photocard trades keep K-Town's rule (a learner of Korean writes
  in Korean).
- **Tasks** (`outcome: "item:<id>"`: only done when that thing was really handed over): buy the limited artbook and
  ask about its 特典 (L1); reserve the Akari figure and ask when it arrives / the deposit / the 予約特典 (L2); ask how
  Ichiban Kuji works and what's left, then draw (L2).
- **Expressions** (`reviewed: false`): 特典, 限定, 予約できますか？, 一番くじ, 譲・求, 推し, 交換お願いします.
  **Culture tips** (`reviewed: false`): 特典 (on your first visit), Ichiban Kuji, 譲 and 求.
- **Research:** `blindbox_open`, `kuji_draw` (tier, round, last), `goods_get`, `goods_trade_propose / accept /
  message (japanese) / cancel`, `goods_trade` (learnsJapanese, japaneseMessages, bothJapanese). Admin: a Kumomaru
  Hobby table (blind boxes, secrets, kuji, Last One prizes, artbooks) and a 譲/求 trades table (learners' and other
  players' messages in Japanese); goods trades count as Little Tokyo's "Trades" in the Districts table.

### Little Tokyo: Hoshimaru Ramen (`places/ramen.js`, `shared/ramen.js`, `server/ramen.js`, `public/js/ui/ramen.js`)
- **The meal-ticket machine (食券機)** stands **outside on the street, just left of the shop door**, with a 食券機 sign
  (its position follows the shop: `MACHINE_BOX` in `shared/ramen.js`). Buttons in Japanese, like the real thing, with
  the language you're learning underneath (Japanese only for learners of Japanese); every word can be tapped to look
  it up. **Put coins in** (+1 / +5; 投入金額 shows how much), the buttons you can afford light up, press one and the
  ticket drops into the tray; **おつり** gives back what you didn't spend (so does walking away). Items: shoyu, miso or
  tonkotsu ramen, 替玉 (kaedama), gyoza, rice, oolong tea. The server checks you're at the machine (on the street side,
  never through the wall) and have the coins. Tickets show in the **🎒 Bag** until the chef uses them.
- **In the chef's conversation:** **🎫 食券を渡す** hands every ticket in your hand over the counter; Kenta reads them
  back and asks what he needs to (for a ramen: how you like it), then serves (`ramen:handTickets`, logged
  `ramen_handover`). Saying "here's my ticket" works too. **🚶 Go to the ticket machine** walks you out of the door to
  the machine and opens it. The first time Kenta mentions the machine (and you've never used it), a pulsing ring and a
  bouncing arrow mark it on the street, until you open it; never again after your first ticket. The price list in the
  conversation is called **メニュー**, so it isn't confused with the machine.
- **Kenta, the chef (大将)**, from Fukuoka, shouts いらっしゃいませ (in Japanese for everyone, then your target language with
  a few Japanese ramen words, or only Japanese for learners of Japanese). Hand him your ticket and he asks how you like
  it: noodle firmness (かため / ふつう / やわらかめ), soup (濃いめ / 薄め), oil (多め / 少なめ). He serves only what's on a
  ticket (no ticket: "buy one at the machine"); he never takes money. **The ticket is the receipt**: the hand-over
  reuses the delivery system, and the receipt is the ticket ("🎫 食券 · とんこつらーめん · 🪙6") plus what he wrote on it.
- **Kaedama:** after a bowl, ask for 替玉: it needs its own ticket (Kenta sends you to the machine if you don't have
  one) and only works if you have a bowl of ramen; he asks only how firm.
- **Tasks** (`outcome` in the task template: the server checks the dish was really served): order a bowl with your
  noodles firm or soft (L1); have tonkotsu then order kaedama (L2); you don't eat pork: find the pork-free soup (shoyu)
  and order it チャーシュー抜き (L2).
- **Culture tips** (`reviewed: false`): "Ticket first" when you first open the machine; "You don't answer
  いらっしゃいませ" when your first words to Kenta answer it (he's briefly puzzled; the server spots a short greeting);
  "Slurp away" with your first bowl; "No tipping" when you leave after eating. **Expressions** for learners of
  Japanese (`reviewed: false`): 食券, かため, 濃いめ, 替玉お願いします, 〜抜きで, ごちそうさまでした.
- **Research:** `ramen_ticket`, `ramen_served`, `ramen_kaedama`, `ramen_irasshaimase_reply`; the admin page has a
  Hoshimaru Ramen table. Mrs. Mori's conversation now has a Little Tokyo street backdrop.

### K-Town, the first district (`places/_districts.js`, `places/ktown.js`, `albumstore.js`, `kmart.js`)
- **Layout** (700 × 950, x 860–1560, y -950–0; checked by `node scripts/check-layout.mjs ktown`, nothing overlaps):
  Bom Records and Dalbit 24 north of Seoul Street (y -630 – -550); south of it, set well back from the gateway,
  the Korean BBQ, karaoke and fried-chicken shopfronts, two food carts on the sidewalk, lanterns hanging from the
  gate and ginkgo trees at the edges. (K-Town grew 250 north so the strip by the tall gate isn't crowded; the
  two shops moved with everything inside them: shelves, the fan-sign table, the clerks.)
- Through the red arch at the north end of Station Road: the same map, extended north (y from -700 to 0), so there's
  no loading screen. From the Town Square to the centre of K-Town is about 6 seconds' walk.
- K-Town Road and Seoul Street, with Bom Records (the K-pop album store) and Dalbit 24 (the convenience store);
  shopfronts with neon signs (Korean BBQ, karaoke, fried
  chicken), street-food carts with steam, paper lanterns, ginkgo trees and people strolling.
- **Signs and shop names** follow the district's sign language: Korean with the target language next to it
  (`코리아타운 · K-Town`), or **Korean only for learners of Korean** (immersion). Every word, Korean included, can be tapped.
- **Characters here** (from Milestone 5) follow the district's speaking rules (`places/_districts.js` → speaking):
  only Korean with learners of Korean (simplifying, never switching); everyone else hears their target language with a
  few Korean words mixed in (안녕하세요, 감사합니다, 대박…), as in a real diaspora neighbourhood.
- **Music**: walking through the gate, the town theme fades out and K-Town's K-pop-style track fades in (the one audio
  manager; one track per channel, never two at once), with a busier street ambience.
- A district is data: its area, gate, sign language and speaking rules in `places/_districts.js`; places join it with
  `district: "ktown"`. `districtOf(x, y)` (shared/places.js) tells where a position is.

### Bom Records, STARMILK and photocards (`places/albumstore.js`, `shared/kpop.js`, `server/photocards.js`, `server/fanSign.js`)
- **STARMILK (스타밀크)** is a fictional five-member K-pop girl group: Harin (leader, lyricist), Soi (main vocal, cat
  lover), Daon (main dancer, competitive), Chaea (rapper, joker) and Byeol (the youngest, bakes for fans). Their 2nd
  mini album **"Paper Comet"** comes in Sunrise, Midnight and Daydream versions; the comeback, a fan-sign and the
  next album **"Orbit Diary"** (pre-orders open) are what everyone in the store talks about. No real idols, songs,
  lyrics or logos; the names didn't turn up as real K-pop acts in a web search (Nov 2026).
- **Jiwoo**, the clerk, follows K-Town's language rules. Albums cost 🪙 20 (the server checks your coins at the till);
  a pre-order is a 🪙 10 deposit with a slip.
- **Photocards**: every album holds a random member card (decided by the server), revealed after the hand-over and
  kept in the **📸 binder** (HUD): 15 album cards (5 members × 3 versions) and 5 signed polaroids, with duplicates counted.
- **Fan-sign** (the table in the corner, one member a day): join the line with E, you're told when it's your turn,
  then say **one sentence**. If it's polite (for learners of Korean, 존댓말: the model's judgement plus a server check
  for -요 / -세요 / -습니다 endings), you get that member's signed polaroid; the fan-sign task (Advanced) completes only then.
- **Trading** (another player's card → 📸 Trade photocards): both pick cards to offer and talk it over in the trade
  chat. You can confirm only after sending a message, and **a learner of Korean only after at least one message in
  Korean** (Hangul). Changing an offer resets both confirmations; the server re-checks ownership and swaps in one go.
  Same rules as private chats (18+, guidelines, blocking); trade lines are kept for reports.
- 4 tasks (stock, versions, pre-order, fan-sign), 12 fan-culture expressions (컴백, 최애, 포카, 팬싸, 앨범깡, bias, pull,
  本命, 小卡, 推し, トレカ; unreviewed), and culture tips (why fans buy several versions; fan-sign manners).
- Research events: `photocard_get` (album / fan-sign), `fansign_join`, `fansign_sentence` (polite or not),
  `photocard_trade_propose`, `photocard_trade_message` (in Korean or not), `photocard_trade` (cards given / received,
  whether a Korean learner wrote in Korean, minutes), `photocard_trade_cancel`.

### Dalbit 24, the convenience store (`places/kmart.js`, `server/kmart.js`, `public/js/ui/kmart.js`, `shared/money.js`)
- **Self-service, like a real 편의점**: walk up to a shelf (the fridge, the ramyeon shelf, the snack shelf) and press E
  to take things into your **🧺 basket** (kept on the server; it appears in the HUD while you're in the store). Walking
  out without paying puts everything back.
- **Prices** are in the currency of the language you're learning (`shared/money.js`: $, 元, ¥, 원, €), on the
  shelves, the clerk's price list and the receipt.
- **Minho, the clerk**, follows K-Town's language rules and sees exactly what's on the counter. He tells you about
  **1+1** deals (bring one and the till adds the free one: "1+1이에요. 하나 더 가져오세요"), asks **the bag question**
  (bags cost extra: "봉투 필요하세요?") and **the receipt question** ("영수증 버려 드릴까요?"). When he rings up
  (`checkout` in his turn JSON), the server works out the bill, puts everything in your bag (in a carrier bag or in
  your hands), and prints a receipt in the language you're learning; you keep it only if you said yes.
- **Hot water and microwave** (the corner by the left wall): pour hot water on a cup ramyeon or microwave a cold lunchbox;
  it's ready after a short wait (20 s for "three minutes", shown in the 🎒 bag). Eating it raw isn't possible.
- **Eating together**: players who eat something from Dalbit 24 in the store within a minute and a half of each other are
  told they're eating together. **Sharing**: 🎁 in the bag gives food to a player standing next to you (e.g. the free
  half of a 1+1); same rules as private chats (18+, blocking).
- 4 tasks: buy a cup ramyeon and answer the bag question (Beginner), a 1+1 deal with the bag and receipt questions and
  a lunchbox with "where can I heat it?" (Intermediate), and (Advanced) **the till forgets the 1+1 discount** the first
  time: read the receipt and sort it out politely; the clerk reprints it, and only then is the task done. A task only
  counts with a real sale of the right thing.
- 13 expressions from Intermediate up (봉투 필요하세요?, 원 플러스 원, 하나 더 가져오세요, 영수증 버려 드릴까요?, 카드 꽂아 주세요,
  BOGO, "Do you want your receipt?", 买一送一, 要袋子吗？, 温めますか？, 袋はご利用ですか？, 2x1, ¿Necesita bolsa?; unreviewed),
  and 4 culture tips (1+1 stickers on your first visit; bags cost extra; ramyeon at the window and heating it
  yourself vs. Japan's 温めますか？; "shall I throw the receipt away?").
- Research events: `kmart_take`, `kmart_putback`, `kmart_checkout` (items, free units, bag, receipt, total, currency,
  task), `kmart_receipt_fixed`, `kmart_cook`, `kmart_eat_together`, `item_share`.

### Tasks (`places/<id>.js` → tasks, `server/tasks.js`)
- 52 templates (plus 3 favour tasks that only friends ask for, and 6 First Week steps): café, restaurant, clothing store, street, matcha house, post office, apartments, the drive-through, the taco truck, Bom Records, Dalbit 24, Hoshimaru Ramen and Kumomaru Hobby, at levels 1–3, including a role reversal where Tom is a
  lost tourist and *you* give directions. Goals are shown in your native language; the NPC gets hidden instructions.
- **Every place a character sends you to is real:** task texts and character prompts only point to places, machines
  and people that exist and can be used (checked by hand, and by the AI playtester's judge). Characters know the
  player's wallet holds the game's coins (🪙): prices are paid automatically, and nobody sends you to a bank or money
  changer; they don't invent facilities this place doesn't have (`server/prompts.js`).
- Random variables (which drink, which allergy, which destination) and **complications** (sold out, card machine
  broken, wrong order…) are secretly given to the character some of the time (35% / 60% / 70% by level), so the
  same scene plays out differently each time.
- Time flows continuously: you always have 3 tasks at 3 different places; finishing one brings a new one.
  New tasks are weighted toward your level; the next level **unlocks** after an average score of 2.5+ over 3 tasks.

### First Week (`shared/firstWeek.js`, `server/firstWeek.js`, `public/js/ui/firstWeek.js`)
An optional quest chain for newcomers, offered on first login (also to existing players who haven't seen it):
1. 📱 get a SIM card and a prepaid plan, then 2. 🏦 open a student bank account, both at the new **Bank & Phone Store**
   (Priya), at the east end of Main Street;
3. 🔑 rent a flat from Mrs. Park; 4. 📦 collect the parcel your family sent, at the post office (the label has your family
   name first, so you confirm which name is which); 5. 🍜 eat at the Golden Bowl, where your order *always* gets mixed up
   and you have to sort it out; 6. 🎓 ask Tom the way to **Riverside University**, then actually walk there through the
   brick gate; 7. 💬 have a real chat with anyone until they remember you.

While it runs, it replaces the three rolling tasks with one step at a time (steps can't be swapped; **⏸** pauses the
chain and brings the usual tasks back, **▶ Continue** resumes it). The server decides when a step is done, not the
model: the flat step needs a rental that went through, the meal step a correct dish after the mix-up, the parcel step
the parcel in your hands, the campus step your server-checked position at the gate, and the last step a conversation
rated as a real exchange (depth ≥ 1, not flattery) with someone who now knows your name. Rewards: a SIM card with your
new number, a debit card plus a 150-coin student allowance (enough for a studio), and at the end a **Riverside varsity
jacket** (only obtainable this way) and the **🏡 Settled In** badge on your name tag. If you already rent a flat, that
step is skipped.

### Town map, names and wayfinding (`shared/townNames.js`, `public/js/ui/townMap.js`, `public/js/ui/names.js`)

- **One list of names** (`shared/townNames.js`): every place on the map and every character, in all five languages.
  The map, the tasks and the characters all use it: each character's instructions include the list in the language
  the player is learning, so they say a place exactly as the sign and the map do (e.g. メープル荘, never an invented
  "メープルアパート"), and the first time they mention another character they say who and where ("Mrs. Park, the
  building manager at Maple Apartments").
- **🗺️ Town map** (M, or the Map button): places labelled in the language you're learning with your own underneath,
  you, and a 📍 on your current task's place (Mango in your arms → Mrs. Park; otherwise the task you last tapped, the
  First Week step, or the top task). Tap a task to make it the current one and see it on the map.
- **Names in task text are tappable** and highlight the place on the map. The first mention of someone you haven't
  met says their job and workplace.
- **🧭 I'm lost** (task list header and map): a small arrow at your feet points the way (through doors when you're
  inside). If a task has a place and you haven't got 40 px closer for 60 s, the arrow shows by itself, once per task.
- **Name tags:** characters show name · job (in the language you're learning, your own underneath).
- **🏘️ Town residents** (Notebook): people you've met (portrait, job, workplace, how well they know you, in words);
  the rest as silhouettes with a vague hint of where they are.

### Badges (`shared/badges.js`, `server/badges.js`, `public/js/ui/badges.js`)

- Five badges: First Words (first task), Settled In (First Week), Cat Rescuer, Exchange Buddy, Card Trader. Each
  is saved with its date; a pop-up with the badge and a one-line story celebrates a new one.
- **🏅 Badges** tab in the profile: earned badges with date and story, locked ones as silhouettes with a hint. Pick one
  to show in front of your name (default: your newest); other players tap it to see what it is.
- **Town news:** bringing Mango home is announced to everyone in town. On start-up the server fills in badges and
  dates that older saves are missing, from the event log.

### Phrase notebook (`shared/notebook.js`, `server/notebook.js`, `public/js/ui/notebook.js`)
- **📒 Notebook** collects expressions you used successfully, in the language you're learning, with a short translation
  in your own language underneath, grouped by place and by function (ordering, asking, asking for help, explaining,
  complaining politely, bargaining, paying, directions, small talk, greeting & thanks).
- Collection costs no extra AI call: each character reply may include a `phrase` field pointing out a reusable
  expression from your last message. The server only keeps it if you were understood (★2+) and at least 70% of its
  words / characters really appear in what you wrote. A "📒 +1" chip appears under your message.
- "✨ Say it better" cards have a **📒 Save** button. Only suggestions the server itself generated can be saved.
- Growth: phrases per place, and a checklist of situations you can now handle there (e.g. Café: ordering ✓,
  complaining politely ✓, small talk ○, paying ○). You can remove entries.

### Relationships without a meter (`server/relationships.js`)
- Each player × character pair has a hidden stage: **stranger → acquaintance → regular → friend**. No numbers or bars:
  the stage only shows in behaviour. Strangers get polite service language (the character doesn't even use your name);
  acquaintances are greeted by name; regulars get "The usual?" and small talk; friends share their own life, ask small
  favours and sometimes give a gift. Always friendly, never romantic.
- Growth = moving from transactional to social language. The end-of-conversation memory call (no extra AI call) rates
  the conversation's depth (0 transaction · 1 small talk · 2 real personal exchange / follow-up) and flags flattery
  (which counts as 0). The server applies the thresholds and moves at most one stage per visit:
  acquaintance after 2 visits or any small talk; regular needs 3+ visits and some depth; friend needs 5+ visits, more
  depth, and a real exchange that visit. Transactions alone stop at acquaintance.
- **Story arcs** (4 beats) for Lin (her nursing exam), Chen (his daughter left for university; her favourite dish) and
  Mrs. Park (her roof garden, the new tenants, her grandson). Beat 1 can come up with regulars, beats 2–4 with friends.
  Beat 2 is a favour, which adds a special task to your list; the story only continues once you've done it. Beat 4 comes
  with a thank-you gift handed over when you arrive (cookies, homemade dumplings, rooftop tomatoes).
- Memory: after each conversation the model rewrites a short note (max ~80 words: facts you shared, your usual, the last
  topic, promises). Only that note and the current conversation are ever sent, never old transcripts.
- When the relationship moves forward, a subtle note in your own language appears on your next visit
  ("🌱 Lin remembered your name", "🌿 … knows you as a regular now", "💛 You and … have become friends");
  a new favour also shows a toast right away.

### Tangible outcomes (`shared/consumables.js`, `server/deliveries.js`, `public/js/ui/handover.js`, `ui/bag.js`)
- A fixed catalogue of 41 things: 10 drinks/foods each for the café, Matcha House and restaurant, 6 funny "wrong
  orders" (hot chocolate with triple whipped cream, a cup of just ice…), stamps, receipts, parcels, a key and a lease.
  The drawings are in `public/js/itemArt.js`.
- When a character hands something over, its JSON includes `item_delivered: { deliver, item, matches_order, receipt }`.
  The server accepts only ids from that place's catalogue, caps hand-overs per conversation, and never sends the hidden
  `matches_order` flag to the browser.
- **Mix-ups:** about 40% of food conversations (`MISHEAR_CHANCE`), the server secretly picks a funny wrong item and tells
  the character they misheard. It only counts if the character really says and hands over that item, and it never
  lowers the player's score. Fixing it (a *different* item handed over after the player spoke up) pays +10 coins, once
  per conversation.
- Items live in your bag (`player.items`, max 40). Holding one is shown on your avatar to everyone. Eating / drinking
  is checked on the server; speed boosts are also allowed for in the server's movement check.

### Renting a flat (`server/housing.js`)
- Mrs. Park rents out three kinds of flat for a one-time move-in fee in coins (studio 120, one-bedroom 200, balcony
  flat 260). Like the shop, the model only *proposes* a rental in its JSON; the server checks the flat and the coins,
  gives you a flat number (201, 301, 401…) and shows it to other players.

### The town's layout (`shared/world.js`, `shared/townText.js`)
- **Trees** come from a fixed list (`shared/townTrees.js`, a seeded random number, the same in every browser); any
  tree whose canopy would overlap a building, a house, the billboard or a sign on screen is left out, so no tree
  stands in a wall. The Lantern Fox Patrol **billboard** stands at the north edge of the Town Square, facing Main
  Street. `node scripts/check-layout.mjs main` checks the whole main town (geometry in `shared/screenGeom.js`).

```
   T T T T T T T T T T T T T T T | G | T T T T T T T T T T T T T
   [RESTAURANT] [ CAFE ] terrace | S | flowers [ MATCHA ] [CLOTHING]
   ======================= MAIN STREET ====#===================== U  (University gate)
    houses   flowers          | T |[BUS] TOWN SQUARE (fountain)  MAPLE PARK (pond)
    houses  [ POST ]>         | A |       market & holiday events
   [MAPLE APTS]      [BANK]>  | T |
   ====== MAPLE LANE =========+ I |  trees
```
- **Food row** north of Main Street (restaurant, café with an outdoor terrace, Matcha House, clothing store); **errands**
  (Post Office, Bank & Phone Store) open onto Station Road; **Maple Apartments** and a few houses in the quiet south-west
  corner on Maple Lane; the **Town Square** with a fountain right behind the **bus stop** at the crossroads (the evening
  market and holiday decorations are here, and pigeons peck around); **Maple Park** with a duck pond next to it. The
  University gate is at the east end of Main Street; a closed gateway at the north end of Station Road is ready for a
  future district. Trees only along the edges and in the park. The map is 2400 × 1560; any two places are under ~12 s
  apart on foot.
- Every entrance faces south or east (towards the camera), so a building's tall back walls never hide anyone in front of
  them; behind those walls there are flower beds, hedges or gardens (solid).
- Directions in the characters' town map (`places/street.js`) and in the direction tasks start at the bus stop, facing the
  crossroads, with left / right / straight and landmarks.
- **Text around town is in the language you're learning:** shop names, OPEN signs, street-name plates, the café
  chalkboard, posters (SALE, new drinks, opening hours), the bus timetable and the notice-board flyers. Tap any of them to
  see it in your own language. Menus and buttons stay in your native language.
- **Labels never overlap:** signs are placed so no two overlap and no character's name tag covers a sign (checked for
  every point of every character's route, with and without the market and holiday decorations). Name tags are always
  drawn above signs, and a sign that a moving player's tag passes over fades to 20% while it does.
- Passers-by keep to sidewalks, the square and the park paths; characters stay in their places; checked so that no
  route touches a wall, bench, tree or stall, and every door and counter is reachable.

### The town's look (`public/js/isoKit.js`, `isoTown.js`, `isoInteriors.js`, `bake.js`)
- Every building is a cut-away room full of details: shelves of jars and tea tins, wall lamps, fairy lights, glass
  display cases, plants, chalkboards, P.O. boxes, mailboxes, a tatami corner, a sofa…
- Street furniture (lamps, benches, bins, bike racks, a mailbox, flower beds, parasol tables, the notice board, trees,
  pigeons, ducks) is drawn once into textures and reused.
- **Performance:** after the town is built, every static vector drawing is "baked" into an image once
  (`public/js/bake.js`). A frame went from ~30 ms to ~2 ms (about 3 ms with 10 other players walking around).

### Coins
- Task coins = base by level (10 / 20 / 35) × communication bonus (×1 / ×1.5 / ×2 for average score 1 / 2 / 3).
- **Diminishing returns:** repeating a template (or co-op scenario) you finished within the last hour pays ×½, then ×¼…
- **Co-op tasks pay the most:** 35 × bonus × 2 for each player (fewer wrong answers = bigger bonus).

### Clothing store (`shared/items.js`, `server/shop.js`)
- 7 items (cap, sun hat, sunglasses, scarf, striped T-shirt, hoodie, rain boots) in several colours; tops in S/M/L.
- Buying is a language task: Ava only sells once you've said, in your target language, which item, colour and size,
  and agreed on a price. Bargaining: level 1 fixed prices, level 2 up to 10% off, level 3 up to 20% off.
- The model never moves coins itself: the server checks every proposed sale (real item, colour and size, enough
  coins, not already owned, price within limits) and tells the character if the till rejected it.
- Outfits are drawn on your avatar, synced to everyone, and changed in the **👕 Closet**: hair, skin, hats, glasses,
  scarves, tops, bottoms and shoes. Basics (T-shirts, shorts, trousers, skirts, sneakers) and hairstyles are free;
  shop items show as 🔒 with the word to ask the shop assistant for in your target language.

### Multiplayer (`server/multiplayer.js`)
- Positions are sent ~12×/s, sanity-checked on the server (speed and bounds), broadcast 10×/s and smoothed on screen.
- Proximity chat: only players within 240 px hear you. Mute is local; block is saved on the server and stops
  messages both ways (and ends a co-op with that player).
- Opening the same player in a second tab moves the player there; the old tab pauses.

### Co-op tasks (`server/coop.js`)
- Three scenarios with split information: **Picnic shopping** (shopping list vs. price board), **A gift for a friend**
  (the friend's wishes vs. the shop's stock) and **Catch the right bus** (destination vs. timetable).
- Two rounds: round 1 in player A's target language (A asks, B helps as the "native speaker"), then they swap.
- Answers are multiple choice and checked by the server. Player-to-player chat is never corrected by AI.
- **Language rule:** each round is played in one language. A message clearly in another language isn't sent (you get
  a friendly note in your own language and your text stays in the box), and the answer only counts once **both** players
  have said something in the round's language. Detection (`shared/lang.js`) is by script (hangul / kana / hanzi / Latin),
  and cautious between English and Spanish; short things like "ok" or numbers always go through.
- Finished co-ops add each other to **recent co-op partners**, and count toward the town goal.

### Friends, guides, reports (`server/social.js`, `server/multiplayer.js`, `public/js/ui/friends.js`)
- Friends are mutual (request → accept; asking someone who already asked you makes you friends at once). The panel
  refreshes every 5 s while open: online status, the place they're in (or when they were last seen).
- **📍 Go** is done by the server (it moves you next to them), so the movement speed check can't be fooled; 5 s cooldown;
  only to friends, or to a guide who's on duty; not to someone who blocked you.
- **Invite links** (`/?invite=code`) work only for a brand-new player (created in the last 24 h) and only once; an inviter
  is rewarded for at most 10 invites.
- **Guides:** players who finished First Week (or have done 15+ tasks / unlocked level 2) can switch it on. A newcomer
  (no First Week yet and fewer than 10 tasks) can thank a guide once, and only after both said at least two things to each
  other in the last 15 minutes (or did a co-op together). No leaderboards anywhere.
- **Community guidelines** must be accepted once before town chat or co-op chat (the server refuses messages until then).
- **Reports** are appended to `data/reports.jsonl` with the reason, an optional note and the last chat lines between the
  two players (kept in memory only for this purpose); max 10 reports per hour; "also block" is ticked by default.

### Accounts, data and research (`server/db.js`, `accounts.js`, `analytics.js`, `research.js`, `admin.js`)
- **Storage:** one SQLite file via Node's built-in `node:sqlite` (`server/db.js`). `store.js` keeps players in memory
  and writes changes in batched transactions (and on shutdown), so game code just calls `getPlayer` / `updatePlayer`.
  The old `data/db.json` is imported automatically the first time.
- **Accounts:** username + password, no email. Passwords are scrypt-hashed with a salt; logging in gives the browser a
  random token (only its SHA-256 hash is stored; sessions last 90 days of inactivity). 8 wrong passwords per username
  or connection in 10 minutes lock login for a while. Players from before accounts keep playing and are asked once per
  visit to choose a username and password ("Keep your progress"); after that, their old id no longer works as a login.
- **Event log:** sign-ups, logins, sessions, conversations, tasks, co-ops, First Week steps, friendships, invites, guide
  thanks, the market, reports and consent/survey answers, with a timestamp. **Never what anyone wrote.**
- **Admin page (`/admin`, needs `ADMIN_PASSWORD`):** players, **day-1 return** (came back the calendar day after signing
  up), **day-7 return** (came back on day 7) and "back within a week", per sign-up cohort; players per day for 14 days;
  activity totals; First Week completion; the confidence survey (first answers, after 7 days, and the change for the same
  people); **districts** (walked in / out through the gate, time and median stay), **places** (visits, time, median
  visit, tasks offered / tried / done and the completion rate), **photocard trades** (proposed, accepted, completed,
  cancelled by reason, median minutes, how often Korean learners wrote in Korean); the latest reports. CSV exports of
  survey answers and game events, pseudonymised, consenting adults only.
- **Where time goes (`server/measure.js`)**, from the server's own record of positions (not the browser's):
  `district_enter` / `district_exit` (from / to, walked or joined / left, seconds), `place_visit` (one per visit of
  3 s or more, with seconds). Times also come as `activeSeconds`, leaving out stretches of over 2 minutes without
  moving; when the server stops or restarts, open stays are closed with reason "server stopped".
- **Tasks per place:** `task_start` (a conversation opened with that place's task), `task_end` (tried = the player said
  something; completed; turns; seconds) and `task_complete` (now with the place).
- **Photocard trades** share a trade id across `photocard_trade_propose`, `_accept`, `_message` (in Korean or not),
  `photocard_trade` (cards, minutes) and `_cancel` (reason, whether they'd talked, cards offered). The other player in a
  trade, a shared ramyeon or eating together is stored only as a pseudonym.
- **Little Tokyo and recommendations:** `ramen_ticket`, `ramen_handover`, `ramen_served`, `gacha_pull`, `gacha_limit`,
  `kuji_limit`, `coin_exchange`, `goods_trade` (with `gachaItems`), and the task-recommendation events above.
- **Wayfinding:** `lost_help` (source: the 🧭 "I'm lost" button, the map's button, or `auto` when the arrow showed
  itself after a minute without getting closer; the task, its place, where the player was and how far away) and
  `map_open` (from the 🗺️ button / M, or from tapping a name). **Badges:** `badge_earned`, `badge_shown`.
- **Research consent** is asked once after signing up (in the player's language, optional, 18+ only) and can be
  withdrawn in the profile. The **confidence survey** (3 questions, 1–5: everyday situations, talking with strangers,
  living where the language is spoken) appears right after consenting and again on the first visit 7+ days later.
- **18+ check:** before your first chat with other players (town chat or co-op), you're asked if you're 18 or older
  (once; the research consent counts too). Under-18 players can still talk to every character; the server refuses
  their player-to-player chat and co-op invites.

### Sound (`public/js/audio.js`, `speech.js`, `speech/browserVoice.js`, `audioConfig.js`, `ui/sound.js`)
- **Character voices are on demand:** each character line has 🔊 (hear it once) and 🐢 (once at 0.7×). Nothing plays
  automatically. The game only ever calls `speak(text, language, characterId)` in `public/js/speech.js`; the provider
  behind it is currently the browser's own voices (`speech/browserVoice.js`, the only file that touches the browser's
  speech engine): a consistent voice per character, chosen by language and gender, preferring natural / premium / neural
  voices and skipping novelty ones, with pitch and speed for the character's age. To use a cloud neural TTS later, add a
  provider with the same three functions (`available`, `say`, `stop`) that fetches audio from the server (where repeated
  lines can be cached and a per-player limit enforced) and switch to it with `setSpeechProvider`. If a device has no voice
  for a language, the buttons are hidden and a one-time note says so.
- **One audio manager** (`audio.js`) with exactly one music channel and one ambience channel (rain is a layer of the
  ambience, muffled indoors). Each channel plays at most one track: a change fades the current track out over 1 s and
  stops it before the new one starts; if the area changes again meanwhile, only the latest one plays; asking for the
  track that's already playing does nothing. Each file is decoded once. So re-entering an area, opening a conversation
  or switching tabs never starts a duplicate.
- **Hysteresis at area edges** (`ui/sound.js`): a new area only counts when the player is clearly inside it (the same
  area 36 px away in every direction) for about 0.9 s, so standing in a doorway or on a boundary doesn't flip the music.
  In a conversation you hear the character's place straight away. Music ducks while a line is being read.
- **Places:** café chatter and cups, restaurant clatter and sizzling, quiet shops, street traffic and birds outdoors, a
  livelier crowd and its own music at the evening market in the square, and rain during rain events.
- **Settings** (music / ambience / voices volume, mute-all) are saved per player on the server and in the browser.
  Browsers block sound until the user interacts, so audio starts on the first click or key press.
- **Your own Matcha House track:** put the file in `public/audio/` and change one line in `public/js/audioConfig.js`
  (`AUDIO_FILES.music.matcha`). Any other place's sound can be swapped the same way.

#### Audio sources and licenses

| File (`public/audio/`) | What it is | Source | License |
|---|---|---|---|
| `music-town.wav` | Lo-fi town theme (electric piano, bass, shaker) | Synthesized by `scripts/make-audio.mjs` (this project) | CC0 1.0 |
| `music-matcha.wav` | Koto-style plucks in a Japanese *in* scale over a drone | Synthesized by `scripts/make-audio.mjs` (this project) | CC0 1.0 |
| `music-market.wav` | Upbeat pentatonic plucks, bass, woodblock | Synthesized by `scripts/make-audio.mjs` (this project) | CC0 1.0 |
| `music-littletokyo.wav` | Little Tokyo: city-pop / lo-fi loop (electric piano, walking bass, swung hats, vinyl crackle) | Synthesized by `scripts/make-audio.mjs` (this project) | CC0 1.0 |
| `amb-train.wav` | On the subway: wheel rumble, rail joints, hiss | Synthesized by `scripts/make-audio.mjs` (this project) | CC0 1.0 |
| `sfx-chime.wav`, `sfx-ticket.wav`, `sfx-beep.wav` | Announcement chime, ticket printer, transit-card beep | Synthesized by `scripts/make-audio.mjs` (this project) | CC0 1.0 |
| `amb-cafe.wav` | Chatter, cup clinks, espresso machine | Synthesized by `scripts/make-audio.mjs` (this project) | CC0 1.0 |
| `amb-restaurant.wav` | Busier chatter, plates, kitchen sizzle | Synthesized by `scripts/make-audio.mjs` (this project) | CC0 1.0 |
| `amb-indoor.wav` | Quiet room tone, ventilation, a door chime | Synthesized by `scripts/make-audio.mjs` (this project) | CC0 1.0 |
| `amb-street.wav` | Traffic, passing cars, wind, birdsong | Synthesized by `scripts/make-audio.mjs` (this project) | CC0 1.0 |
| `amb-market.wav` | Lively crowd, laughter, sizzle, a street musician | Synthesized by `scripts/make-audio.mjs` (this project) | CC0 1.0 |
| `amb-rain.wav` | Rain and drops | Synthesized by `scripts/make-audio.mjs` (this project) | CC0 1.0 |
| `amb-drivethru.wav` | Idling engines, cars rolling forward, faint kiosk chatter and register beeps | Synthesized by `scripts/make-audio.mjs` (this project) | CC0 1.0 |
| `music-ktown.wav` | K-Town: an original K-pop-style loop (four-on-the-floor kick, claps, pumping synth bass, chord stabs, a pentatonic hook; 122 bpm) | Synthesized by `scripts/make-audio.mjs` (this project) | CC0 1.0 |
| `amb-ktown.wav` | K-Town's streets: a busy crowd, sizzling street food, footsteps | Synthesized by `scripts/make-audio.mjs` (this project) | CC0 1.0 |
| `sfx-honk.wav` | A friendly double car horn | Synthesized by `scripts/make-audio.mjs` (this project) | CC0 1.0 |
| `sfx-static.wav` | Speaker crackle | Synthesized by `scripts/make-audio.mjs` (this project) | CC0 1.0 |

All of them are generated from scratch (oscillators, filtered noise, plucked-string synthesis): no third-party
recordings or samples are used, so there is nothing to attribute. Regenerate them with `node scripts/make-audio.mjs`.
If you replace a file with a recording, add a row here with its source and license. Good places for CC0 sounds are
Freesound (filter by "Creative Commons 0") and OpenGameArt (filter by "CC0").

### Town events (`shared/events.js`, `server/events.js`, `public/js/ui/events.js`)
- **Rain** comes and goes by the hour (about one hour in four, the same for everyone), **Lunar New Year** runs from 3 days
  before New Year's Day to the Lantern Festival, and **Thanksgiving week** from the Monday before the 4th Thursday of
  November to the Sunday after. `FORCE_EVENTS` switches any of them on.
- Characters only get **hidden instructions** (a general line per event plus a detail for some of them: Tom's bus is late
  in the rain, Chen serves tangyuan for the Lantern Festival, Mrs. Park hosts a Friendsgiving potluck, Ava mentions the
  Black Friday sale…). They weave it in lightly and never let it take over your goal; role reversals are left alone.
- **Seasonal treats** can be handed over only while their event is on (checked by the server): red bean latte and
  tangyuan, pumpkin pie and hot apple cider.
- **Decorations:** red lanterns, couplets and 福 on every door and a street banner for Lunar New Year; pumpkins, hay, corn,
  leaf piles and falling leaves for Thanksgiving; rain streaks, puddles and a grey tint when it rains. Conversation scenes
  get lanterns, a leaf garland, a pumpkin on the counter, an umbrella stand, or rain outdoors.
- A banner in the HUD lists what's on, in your language; **🌏 What's this?** opens a culture card (one cached AI call per
  event × native × target language).

### Culture tips that compare
- The 🌏 culture tip in conversations (and the event cards) now has a **"Back home vs. here"** part: how the same situation
  usually goes where the learner most likely grew up (from their native language) compared with this town, without
  presenting either as better.

### Town goal and the evening market (`server/town.js`)
- One counter for the whole town per day (tasks with characters, First Week steps, co-ops). Only the total is shown.
- Reaching `TOWN_GOAL` opens the market for the rest of the day: stalls, lanterns, a dusk tint, and **Rosa**, a vendor
  who sells bubble tea, tanghulu, takoyaki and churros (real hand-overs with receipts). Her conversations only open while
  the market is open (checked on the server).

### Project layout

```
server/
  index.js        Express + Socket.IO entry point (all socket events)
  config.js       settings from .env
  db.js           the SQLite database (tables, one-time import of the old JSON file)
  store.js        players and town state (in memory, saved to SQLite)
  accounts.js     usernames, password hashes, login sessions
  analytics.js    event log and the numbers for the admin page
  research.js     consent, the confidence survey, the 18+ check, research exports
  admin.js        the /admin page
public/audio/     music and ambience loops (generated by scripts/make-audio.mjs)
shared/townText.js signs, posters and flyers around town (in the language each player learns)
  npcs.js         the characters' personas (collected from places/)
  places.js       serves the browser's copy of places/ (no personas or task instructions)
  prompts.js      system prompts: dialogue, hints, memory
  npcBrain.js     Anthropic calls, JSON checking, fallbacks, hints, memory, rate limit
  tasks.js        rolling tasks, complications, coins, unlocks
  firstWeek.js    the First Week quest chain: steps, checks, rewards
  social.js       friends, invite links, guides, guidelines, reports
  town.js         the town's daily goal and the evening market
  events.js       rain / Lunar New Year / Thanksgiving: hidden instructions for the characters
  shop.js         selling rules, sale validation, outfits
  multiplayer.js  presence, movement, proximity chat, blocking
  coop.js         co-op scenarios, invites, rounds, rewards
  driveThru.js    the drive-through: car, speaker static, window, queue
  photocards.js   photocards and player-to-player trades
  fanSign.js      the STARMILK fan-sign line
  kmart.js        Dalbit 24: basket, till (1+1, bag, receipt), hot water, eating together
  ramen.js        Hoshimaru Ramen: the ticket machine, handing tickets over, what the chef may serve
  anime.js        Kumomaru Hobby: goods, the shared Ichiban Kuji box
  gacha.js        the gacha machines, 100-yen coins (両替), daily limits
  measure.js      where time goes: districts and places, from the server's own positions
  devTools.js     test-only events (DEV_TOOLS=1, local only): jump, coins, assign a task, API usage
shared/           used by both server and browser
  world.js        map layout, NPC positions, ranges, languages, levels
  items.js        clothing catalogue
  places.js       tables derived from the place configs
  kpop.js         STARMILK, the album, photocards (fictional)
  money.js        prices in the currency of the language being learned
  littletokyo.js  Little Tokyo's street layout: every lot, prop and machine position
  taskMix.js      task recommendations: stages, buckets, shares, interests (every ratio in one place)
  ramen.js        the ramen menu, the ticket machine and its position
  gacha.js        the gacha machines, odds, daily limits, the player's own day
places/           one config per place (characters, tasks, items, expressions, signs, audio): see places/README.md
public/           the browser game (index.html, css/, js/ with TownScene.js and ui/ panels)
scripts/set-api-key.py   save your API key into .env without showing it
scripts/playtest.mjs     the AI playtester (npm run playtest) → playtest-report.md
scripts/check-*.mjs      layout, paths, task mix, gacha odds, character looks (see section 3)
```

---

## 6. Troubleshooting

- **Characters only give canned replies:** no API key was found. Check `.env`, then restart the server.
  The server log says `(no ANTHROPIC_API_KEY set …)` at startup when the key is missing.
- **"The AI didn't respond properly":** see the server log. `invalid ANTHROPIC_API_KEY`, `model … not found`
  (check `NPC_MODEL`) and `rate limited` are reported there.
- **Both windows are the same player:** use `?slot=2` in the second window (see section 3).
- **"Connection lost — reconnecting…" banner:** the server stopped or restarted; the game reconnects by itself.
- **Port already in use:** another server is running on 3000. Stop it, or start with `PORT=3001 npm start`.
- **Returning players can't log in after the project folder was moved or renamed:** check the server is using
  `data/lingua.db` inside the project (it is, since the path fix); an empty stray database from an older version may sit
  in a folder named with `%20` next to the project (see section 1).
- **The playtester says "No ANTHROPIC_API_KEY":** it reads the same `.env` as the server; run
  `python3 scripts/set-api-key.py`. If port 3099 is busy, pass `--port 3098`.
