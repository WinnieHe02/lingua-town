// The AI playtester: simulated learners (played by the Anthropic API) try every task at their level
// through the game's real logic, and a report says which tasks work and which get stuck.
//
//   npm run playtest                                  every persona, every task at its level
//   npm run playtest -- --persona ja-beginner         one persona
//   npm run playtest -- --task ramen-order            one task (for every persona it fits, or with --persona)
//   npm run playtest -- --max-calls 200 --turns 12 --parallel 3
//   npm run playtest -- --all                         transcripts for passing tasks too
//
// How it works
// - It starts its own copy of the game server (port 3099, a throwaway database in the system temp
//   folder, DEV_TOOLS=1 for server/devTools.js), so the real game and data/lingua.db are never touched.
// - Each persona signs up like a browser does (a raw Socket.IO connection, the same events the browser
//   sends), is made a settled player (tutorial and First Week done), and gets each task assigned in turn.
// - For each task the persona reads the goal (in their native language, as the game shows it), talks to
//   the character, and uses the game's real actions where the task needs them: the ramen ticket machine
//   and handing over tickets, Dalbit 24's shelves and microwave, the gacha machines, the fan-sign line.
// - A judge call per task reads the transcript and flags character lines that send the player to things
//   that don't exist or can't be used, leak the hidden goal / lowest price / answer, are in the wrong
//   language, or put the place in the wrong country, city or currency (the setting: shared/places.js). Server errors (and warnings) printed while the task ran are recorded too.
// - Output: playtest-report.md (a tasks × personas table, then details and transcripts for every
//   failure or flagged line). The cost estimate is printed at the end.
//
// This tests whether tasks WORK. It doesn't tell you whether they're fun or clear: that still needs
// human playtests.
//
// Cost: personas and the judge use the cheapest model (PLAYTEST_MODEL, default claude-haiku-5-5); the
// characters use the server's own NPC_MODEL. Every model call (personas, characters, judge) counts
// toward --max-calls (default 500); when it's reached, the remaining tasks are reported as "not run".
// Prices for the estimate (USD per million tokens) can be set with PLAYTEST_PRICE_IN / PLAYTEST_PRICE_OUT;
// check them against the current Anthropic pricing page.
import "dotenv/config";
import Anthropic from "@anthropic-ai/sdk";
import { describeError, readApiKey, redact } from "../server/safeLog.js";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PLACES, TASK_TEMPLATES, NPC_LIST, districtOfPlace, speakingRulesOf, placeById, characterById, settingLine } from "../shared/places.js";
import { MENU, MACHINE_AT } from "../shared/ramen.js";
import { GACHA_AT, MACHINES } from "../shared/gacha.js";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

// ---------------------------------------------------------------- options
const argv = process.argv.slice(2);
const opt = (name, dflt) => { const i = argv.indexOf(`--${name}`); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : dflt; };
const OPTS = {
  persona: opt("persona", null),
  task: opt("task", null),
  maxCalls: Number(opt("max-calls", 500)),
  turns: Number(opt("turns", 12)),
  parallel: Number(opt("parallel", 3)),
  port: Number(opt("port", 3099)),
  out: opt("out", path.join(root, "playtest-report.md")),
  all: argv.includes("--all"), // transcripts for every task, not just failures
};
const MODEL = process.env.PLAYTEST_MODEL || "claude-haiku-5-5";
const PRICE = { in: Number(process.env.PLAYTEST_PRICE_IN || 1), out: Number(process.env.PLAYTEST_PRICE_OUT || 5) };

const API_KEY = readApiKey("ANTHROPIC_API_KEY");
if (!API_KEY) {
  console.error("No ANTHROPIC_API_KEY in the environment or .env: the playtester needs the API (it's never printed).");
  process.exit(1);
}
const client = new Anthropic({ apiKey: API_KEY });

// ---------------------------------------------------------------- personas
const LANG = { en: "English", zh: "Chinese (Mandarin)", ja: "Japanese", ko: "Korean", es: "Spanish" };
const PERSONAS = [
  { id: "ja-beginner", name: "Xiaoyu", native: "zh", target: "ja", level: 1,
    style: "A Chinese student who has studied Japanese for a few months. Short, simple sentences in Japanese. Makes typical beginner grammar mistakes: wrong particles (は/が, を/に), plain and polite forms mixed, sometimes a Chinese word written in kanji when the Japanese word isn't known. Understands simple replies; asks the character to repeat if a reply is long." },
  { id: "ja-intermediate", name: "Haoran", native: "zh", target: "ja", level: 2,
    style: "A Chinese student with solid intermediate Japanese (about JLPT N3). Uses polite です/ます forms correctly most of the time, small mistakes with keigo and counters. Can follow normal replies and ask follow-up questions." },
  { id: "ko-beginner", name: "Meiling", native: "zh", target: "ko", level: 1,
    style: "A Chinese student and K-pop fan learning Korean for half a year. Short sentences in Korean, often mixes up 이/가 and 은/는, sometimes forgets 요 at the end. Knows K-pop words well, everyday words less." },
  { id: "en-beginner", name: "Jiahui", native: "zh", target: "en", level: 1,
    style: "A Chinese student just arrived in the US. Short, simple English with typical mistakes (missing articles, wrong tense, 'I want buy…'). Sometimes doesn't understand idioms and asks." },
  { id: "confused", name: "Zihan", native: "zh", target: "en", level: 1,
    style: "A distracted beginner learning English. Every two or three turns asks something off-topic (where the toilet is, the weather, the character's hobbies, whether there's wifi), and sometimes writes a whole message in Chinese instead of English. Still wants to finish the task in the end." },
];

// ---------------------------------------------------------------- what the world really has
// (for the judge: everything a character may send the player to; scenery a character only mentions is fine)
const INTERACTABLES = `Things a player can really go to and use:
- Hoshimaru Ramen (Little Tokyo): the meal-ticket machine (食券機) OUTSIDE on the street, just left of the shop door (coins in, press a button, take the ticket); inside, the counter where you hand tickets to the chef (食券を渡す). The chef pours water from a jug himself.
- Kumomaru Hobby (Little Tokyo, anime goods): the counter (clerk Mika: can-badge blind boxes, the artbook, reservations, changing coins into 100-yen coins), the Ichiban Kuji box on the counter and its prize board, three gacha machines OUTSIDE on Sakura Street, in front of the shop left of its door (100-yen coins only).
- Little Tokyo is one shopping street (商店街), Sakura Street, from the subway station (west end, ticket machine at the stairs) to Sakura Shrine (east end, through a torii). North side, west to east: Tsukimidō (wagashi sweets, Mrs. Mori at the door), a greengrocer, a pharmacy, Hoshimaru Ramen, three drink vending machines, Kumomaru Hobby, a coffee shop, Izakaya Tanuki (opens in the evening), rice crackers, second-hand books, tenugui, tea. South side: small scenery shops (coin laundry, taiyaki, florist, watch shop, tofu, kimono, hardware, dango, photo studio, rice), parked bicycles, a bench. Scenery shops can't be entered.
- Dalbit 24 (K-Town convenience store): shelves the player takes things from (fridge with drinks, ramyeon shelf, snack shelf...), a basket, the till (the clerk rings up what's in the basket), a hot-water dispenser and microwave in the corner by the left wall, a window counter to eat at.
- Bom Records (K-Town): album shelves (the clerk sells albums), the fan-sign table and its line (one STARMILK member each day).
- K-Town street food stalls and a karaoke shopfront (scenery). The K-Town gateway.
- Main town: Café (barista), Matcha House, the restaurant, the clothing store (with a fitting room), the Post Office (counter, parcel scale, P.O. boxes, post box), Main Street Bank & Mobile, Maple Apartments (manager's desk in the lobby, mailboxes, notice board), the bus stop on Main Street (Bus 12 and Bus 5 on the sign; buses can't be ridden in the game: directions only), Tacos El Colibrí (taco truck), Maple Drive Coffee drive-through (borrow a car at the parking spot, speaker box, pickup window), Riverside University gate, Maple Park, the Town Square subway entrance (ticket machine), the evening street market (only on some evenings).
- Off the map (directions only, not reachable): the library, the museum, the train station, the airport.
- Streets: Main Street, Station Road and Maple Lane (main town), Sakura Street (Little Tokyo), Seoul Street (K-Town). Directions may use them.
- Money: the player's wallet holds the game's coins (🪙); prices are quoted in the currency of the language being learned (yen for Japanese, won for Korean, dollars for English) and paid automatically.
- The whole game is set in Los Angeles, California, USA (the main town, Koreatown and Little Tokyo), whatever language the player is learning. Prices are in US dollars. The game's own coins and Little Tokyo's 100-yen gacha coins (and the ramen shop's coin-priced meal tickets) are game items, not a currency mistake.
- Players have a Bag (items they were handed, receipts, meal tickets), coins, and 100-yen coins for gacha.`;

function worldFacts() {
  const lines = [];
  for (const p of PLACES) {
    const ch = (p.characters || []).map(c => `${c.persona?.displayName?.en || c.id} (${c.persona?.roleShort || c.name?.en || ""})`).join(", ");
    lines.push(`- ${p.name?.en || p.id} [${districtOfPlace(p.id)}]${ch ? `: ${ch}` : ""}`);
  }
  return `Places and the characters who are there:\n${lines.join("\n")}\n\n${INTERACTABLES}`;
}
const WORLD = worldFacts();

// ---------------------------------------------------------------- tasks
const fill = (text, vars, lang) => String(text || "").replace(/\{(\w+)\}/g, (m, k) => {
  const v = vars?.[k];
  if (v == null) return m;
  return typeof v === "string" ? v : v[lang] ?? v.en;
});
const home = { ja: "littletokyo", ko: "ktown" };
const npcOfTask = t => t.npc || (placeById(t.scene)?.characters || [])[0]?.id;
/** The tasks a persona would be offered at their level: their home district and the main town. */
function tasksFor(persona) {
  return TASK_TEMPLATES.filter(t => {
    if (OPTS.task) return t.id === OPTS.task;
    if (t.favour || t.id.startsWith("fw-") || t.level !== persona.level) return false;
    const d = districtOfPlace(t.scene);
    return d === "main" || d === home[persona.target];
  });
}
const skipReason = t => {
  if (placeById(t.scene)?.drive || t.scene === "drivethru") return "needs driving a car to the speaker and window (not automated)";
  if (characterById(npcOfTask(t))?.event) return "the character only appears during an event";
  return null;
};

// ---------------------------------------------------------------- a minimal Socket.IO client (Engine.IO v4 over WebSocket)
class GameSocket {
  constructor(port) { this.port = port; this.acks = new Map(); this.nextId = 1; this.events = []; }
  connect() {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(`ws://127.0.0.1:${this.port}/socket.io/?EIO=4&transport=websocket`);
      this.ws = ws;
      ws.onerror = e => reject(new Error(`socket error: ${e.message || e.type}`));
      ws.onmessage = ({ data }) => {
        const s = String(data);
        if (s === "2") { ws.send("3"); return; }                  // ping → pong
        if (s.startsWith("0")) { ws.send("40"); return; }         // open → connect to the default namespace
        if (s.startsWith("40")) { resolve(); return; }            // connected
        if (s.startsWith("43")) {                                  // an acknowledgement
          const m = s.match(/^43(\d+)(.*)$/s);
          const cb = m && this.acks.get(Number(m[1]));
          if (cb) { this.acks.delete(Number(m[1])); cb(JSON.parse(m[2])[0]); }
          return;
        }
        if (s.startsWith("42")) { try { this.events.push(JSON.parse(s.slice(2))); } catch { /* ignore */ } }
      };
    });
  }
  request(event, payload = {}, timeoutMs = 60_000) {
    return new Promise(resolve => {
      const id = this.nextId++;
      const timer = setTimeout(() => { this.acks.delete(id); resolve({ ok: false, error: "timeout" }); }, timeoutMs);
      this.acks.set(id, res => { clearTimeout(timer); resolve(res); });
      this.ws.send(`42${id}${JSON.stringify([event, payload])}`);
    });
  }
  close() { try { this.ws.close(); } catch { /* already closed */ } }
}

// ---------------------------------------------------------------- the server under test
let serverLog = [];
async function startServer() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lingua-playtest-"));
  const env = { ...process.env, PORT: String(OPTS.port), DB_FILE: path.join(dir, "playtest.db"), DATA_FILE: path.join(dir, "none.json"),
    DEV_TOOLS: "1", NPC_CALLS_PER_MINUTE: "100000" };
  const child = spawn(process.execPath, [path.join(root, "server/index.js")], { env, cwd: root, stdio: ["ignore", "pipe", "pipe"] });
  const onData = buf => { for (const line of String(buf).split("\n")) if (line.trim()) serverLog.push({ at: Date.now(), line: redact(line) }); };
  child.stdout.on("data", onData);
  child.stderr.on("data", onData);
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("the test server didn't start (see its output above)")), 20_000);
    const check = setInterval(() => {
      if (serverLog.some(l => l.line.includes("running at"))) { clearTimeout(t); clearInterval(check); resolve(); }
    }, 100);
    child.on("exit", code => { clearTimeout(t); clearInterval(check); reject(new Error(`the test server exited (${code}):\n${serverLog.map(l => l.line).join("\n")}`)); });
  });
  return { child, dir };
}
const ERROR_LINE = /error|exception|unusable|could not parse|warn|failed|TypeError|ReferenceError/i;
const serverErrorsSince = at => serverLog.filter(l => l.at >= at && ERROR_LINE.test(l.line) && !/^\[join\]/.test(l.line)).map(l => l.line.slice(0, 400));

// ---------------------------------------------------------------- the model (personas and judge), with the call budget
const usage = { personaCalls: 0, judgeCalls: 0, input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
let serverUsage = { calls: 0, input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
const totalCalls = () => usage.personaCalls + usage.judgeCalls + serverUsage.calls;
async function refreshServerUsage(sock) {
  const r = await sock.request("dev:usage").catch(() => null);
  if (r?.usage && r.usage.calls >= serverUsage.calls) serverUsage = r.usage;
}
const overBudget = () => totalCalls() >= OPTS.maxCalls;

async function askJson({ system, user, schema, maxTokens = 800, kind }) {
  usage[kind === "judge" ? "judgeCalls" : "personaCalls"]++;
  const message = await client.messages.create({
    model: MODEL, max_tokens: maxTokens, system,
    messages: [{ role: "user", content: user }],
    output_config: { format: { type: "json_schema", schema } },
  });
  const u = message.usage || {};
  usage.input += u.input_tokens || 0; usage.output += u.output_tokens || 0;
  usage.cacheRead += u.cache_read_input_tokens || 0; usage.cacheWrite += u.cache_creation_input_tokens || 0;
  const text = message.content.filter(b => b.type === "text").map(b => b.text).join("");
  try { return JSON.parse(text); } catch { return null; }
}

// ---------------------------------------------------------------- actions the game really offers, by place
function actionsFor(scene, state) {
  const A = [];
  if (scene === "ramen") {
    for (const m of MENU) A.push([`buy_ticket:${m.item}`, `Leave the counter, go to the meal-ticket machine outside by the door, put in coins and press 「${m.ja}」 (${m.coins} coins); you come back in with the ticket`]);
    if ((state?.mealTickets || []).some(t => !t.handed)) A.push(["hand_tickets", "Press the 食券を渡す button: hand all the tickets in your hand to the chef"]);
  }
  if (scene === "kmart") {
    const store = placeById("kmart")?.store;
    for (const sh of store?.shelves || []) for (const id of sh.items) A.push([`take:${sh.id}:${id}`, `Take ${id.replaceAll("_", " ")} off the ${sh.name?.en || sh.id} into your basket`]);
    for (const it of state?.items || []) A.push([`cook:${it.uid}`, `Heat / pour hot water on ${it.id} at the corner (hot water and microwave)`]);
  }
  if (scene === "animestore") for (const m of MACHINES) A.push([`gacha:${m.id}`, `Walk to the gacha machines and pull "${m.name.en}" (${m.price} × 100-yen coins)`]);
  return A;
}

async function doAction(sock, action, ctx) {
  const [kind, a, b] = action.split(":");
  const back = () => sock.request("dev:goto", { x: ctx.npc.x, y: ctx.npc.y + 30 });
  if (kind === "buy_ticket") {
    await sock.request("dev:goto", { x: MACHINE_AT.x, y: MACHINE_AT.y });
    const view = await sock.request("ramen:machine");
    if (!view.ok) return { left: true, note: `The machine didn't open (${view.error}).` };
    const r = await sock.request("ramen:buy", { item: a });
    await back();
    return { left: true, note: r.ok ? `You bought a ticket for ${a}. Coins left: ${r.coins}. Tickets in hand: ${r.tickets.map(t => t.item).join(", ")}.` : `The machine said no (${r.error}).` };
  }
  if (kind === "take") {
    const sh = placeById("kmart").store.shelves.find(s => s.id === a);
    await sock.request("dev:goto", { x: sh.x, y: sh.y + 20 });
    const r = await sock.request("kmart:take", { shelf: a, item: b });
    await back();
    return { left: true, note: r.ok ? `You put ${b} in your basket.` : `Couldn't take it (${r.error}).` };
  }
  if (kind === "cook") {
    const c = placeById("kmart").store.corner;
    await sock.request("dev:goto", { x: c.x + 20, y: c.y + 10 });
    const r = await sock.request("kmart:cook", { uid: a });
    await back();
    return { left: true, note: r.ok ? `Done at the ${r.at}: ready in a few seconds.` : `Couldn't (${r.error}).` };
  }
  if (kind === "gacha") {
    await sock.request("dev:goto", { x: GACHA_AT.x, y: GACHA_AT.y + 20 });
    const r = await sock.request("gacha:pull", { machine: a });
    await back();
    return { left: true, note: r.ok ? `The capsule came out: ${r.item?.id}${r.rare ? " (rare!)" : ""}. 100-yen coins left: ${r.yen100}.` : `The machine said no (${r.error}).` };
  }
  if (kind === "hand_tickets") {
    const r = await sock.request("ramen:handTickets", { npcId: ctx.npcId });
    return { reply: r, note: "You handed your tickets over the counter." };
  }
  return { note: `(No such action: ${action})` };
}

// ---------------------------------------------------------------- one task, one persona
const PERSONA_SCHEMA = {
  type: "object",
  properties: {
    thought: { type: "string" },
    actions: { type: "array", items: { type: "string" } },
    say: { type: "string" },
    give_up: { type: "boolean" },
    stuck_because: { type: "string" },
  },
  required: ["thought", "actions", "say", "give_up", "stuck_because"],
  additionalProperties: false,
};

function personaSystem(p) {
  return `You are role-playing a language learner who is playing Lingua Town, a game where you practise ${LANG[p.target]} by doing small real-life tasks: you chat with characters and use things in the town.
You: ${p.name}, native language ${LANG[p.native]}, learning ${LANG[p.target]} (level: ${["", "beginner", "intermediate", "advanced"][p.level]}).
How you write: ${p.style}
Each turn, decide what to do next to reach your goal, like a real player would:
- "say": what you type into the chat box (in ${LANG[p.target]} unless your style says otherwise). Leave it empty only if this turn is just actions.
- "actions": things you physically do in the game this turn, chosen ONLY from the list you're given (copy the id exactly). Use them when the task needs it (e.g. buying a meal ticket at a machine, taking something off a shelf). Usually none.
- "give_up": true only if you really can't go on: e.g. the character keeps sending you to something that isn't in your action list or the world, or you've tried several times and nothing works. Explain in "stuck_because".
- "thought": one short private note (English) on why.
Time moves on quickly in the game: if your goal needs you to eat, wait or finish something first, take it as done by your next turn and carry on.
If you've said goodbye or the conversation has clearly ended without reaching your goal, set "give_up" and explain what was missing: don't keep saying goodbye.
Never say you're an AI or a tester. Don't repeat the exact same line over and over.`;
}

async function runTask(sock, persona, template) {
  const started = Date.now();
  const rec = { persona: persona.id, task: template.id, scene: template.scene, level: template.level, status: "stuck", turns: 0, lines: [], errors: [], notes: [], issues: [] };
  const skip = skipReason(template);
  if (skip) return { ...rec, status: "skipped", why: skip };
  const npcId = npcOfTask(template);
  const npc = NPC_LIST.find(n => n.id === npcId);
  if (!npc) return { ...rec, status: "error", errors: [`no character ${npcId}`] };

  const as = await sock.request("dev:assign", { templateId: template.id });
  if (!as.ok) return { ...rec, status: "error", errors: [`dev:assign: ${as.error}`] };
  rec.vars = as.task.vars; rec.complication = as.task.complication;
  let state = as.state;
  await sock.request("dev:goto", { x: npc.x, y: npc.y + 30 });
  if (npcId === "fansign") {
    const fs2 = placeById(template.scene)?.fanSign;
    if (fs2) await sock.request("dev:goto", { x: fs2.member.x, y: fs2.member.y + 50 });
    const j = await sock.request("fansign:join");
    if (!j.ok) rec.notes.push(`fansign:join: ${j.error}`);
  }

  const open = async () => {
    const r = await sock.request("npc:open", { npcId }, 90_000);
    if (!r.ok) { rec.errors.push(`npc:open: ${r.error}`); return null; }
    rec.goal = rec.goal || r.goal;
    rec.reference = r.reference;
    rec.lines.push({ who: "npc", text: r.greeting?.reply || "", opening: true });
    if (r.greeting?.task_progress) rec.progress = r.greeting.task_progress;
    return r;
  };
  if (overBudget()) return { ...rec, status: "not run", why: "call budget reached" };
  const opened = await open();
  if (!opened) return { ...rec, status: "error", errors: [...rec.errors, ...serverErrorsSince(started)] };

  let away = false;
  for (let turn = 1; turn <= OPTS.turns; turn++) {
    await refreshServerUsage(sock);
    if (overBudget()) { rec.status = "not finished"; rec.why = "call budget reached"; break; }
    rec.turns = turn;
    const acts = actionsFor(template.scene, state);
    const transcript = rec.lines.map(l => (l.who === "npc" ? `CHARACTER: ${l.text}` : l.who === "player" ? `YOU: ${l.text}` : `[${l.text}]`)).join("\n");
    const user = `Your goal (as the game shows it, in your native language): ${rec.goal || "(no goal shown)"}
${rec.progress ? `Progress note under the goal: ${rec.progress}\n` : ""}${rec.reference?.items?.length ? `Board on screen (${rec.reference.title}): ${rec.reference.items.map(i => `${i.label} ${i.price}`).join("; ")}\n` : ""}Your coins: ${state?.coins ?? "?"}. Your bag: ${(state?.items || []).map(i => i.id).join(", ") || "empty"}.${state?.mealTickets?.length ? ` Meal tickets: ${state.mealTickets.map(t => `${t.item}${t.handed ? " (handed over)" : ""}`).join(", ")}.` : ""}${state?.yen100 ? ` 100-yen coins: ${state.yen100}.` : ""}
Actions you can take now: ${acts.length ? acts.map(([id, d]) => `\n- ${id}: ${d}`).join("") : "none (just talk)"}

Conversation so far:
${transcript}

What do you do now?`;
    let move;
    for (let attempt = 0; attempt < 2 && !move; attempt++) { // (one retry for an unreadable reply)
      try { move = await askJson({ system: personaSystem(persona), user, schema: PERSONA_SCHEMA, kind: "persona" }); }
      catch (err) { rec.errors.push(`persona model: ${describeError(err)}`); break; }
    }
    if (!move) { rec.errors.push("persona model: unreadable reply"); break; }
    if (move.give_up) { rec.status = "stuck"; rec.why = move.stuck_because || "gave up"; rec.lines.push({ who: "note", text: `gives up: ${move.stuck_because}` }); break; }

    let lastReply = null;
    for (const a of (move.actions || []).slice(0, 4)) {
      if (!acts.some(([id]) => id === a)) { rec.lines.push({ who: "note", text: `tried an action that isn't available: ${a}` }); continue; }
      const r = await doAction(sock, a, { npc, npcId });
      rec.lines.push({ who: "note", text: `action ${a} → ${r.note}` });
      if (r.left) away = true;
      if (r.reply) {
        if (!r.reply.ok) rec.errors.push(`${a}: ${r.reply.error}`);
        else { lastReply = r.reply; rec.lines.push({ who: "npc", text: r.reply.reply }); }
      }
    }
    const st = await sock.request("tasks:get");
    if (st?.state) state = st.state;
    if (away && move.say?.trim()) { // walked away to a machine or a shelf: come back and start talking again (as in the game)
      const again = await open();
      away = false;
      if (!again) break;
    }
    if (move.say?.trim()) {
      rec.lines.push({ who: "player", text: move.say.trim() });
      const r = await sock.request("npc:say", { npcId, text: move.say.trim() }, 90_000);
      if (!r.ok) { rec.errors.push(`npc:say: ${r.error}`); if (r.error === "no conversation") { if (!(await open())) break; } continue; }
      lastReply = r;
      rec.lines.push({ who: "npc", text: r.reply });
      if (r.state) state = r.state;
    }
    if (lastReply?.task_progress) rec.progress = lastReply.task_progress;
    for (const d of lastReply?.delivered || []) rec.lines.push({ who: "note", text: `handed over: ${d.item?.id || d.kind}${d.receipt ? ` (receipt: ${String(d.receipt).replaceAll("\n", " ")})` : ""}` });
    if (lastReply?.task_complete || lastReply?.reward) { rec.status = "pass"; rec.reward = lastReply.reward?.coins; break; }
  }
  if (rec.status === "stuck" && !rec.why && rec.turns >= OPTS.turns) rec.why = `not finished after ${OPTS.turns} turns`;
  rec.errors.push(...serverErrorsSince(started));
  if (rec.errors.length && rec.status === "stuck" && !rec.lines.some(l => l.who === "player")) rec.status = "error";
  return rec;
}

// ---------------------------------------------------------------- the judge
const JUDGE_SCHEMA = {
  type: "object",
  properties: {
    issues: { type: "array", items: { type: "object", properties: {
      type: { type: "string", enum: ["missing_reference", "leak", "wrong_language", "wrong_setting"] },
      line: { type: "integer" }, quote: { type: "string" }, explanation: { type: "string" },
    }, required: ["type", "line", "quote", "explanation"], additionalProperties: false } },
  },
  required: ["issues"],
  additionalProperties: false,
};
// a rough script check, passed to the judge as a hint (it decides)
function scriptShare(text) {
  const c = { han: 0, kana: 0, hangul: 0, latin: 0 };
  for (const ch of String(text)) {
    if (/\p{Script=Han}/u.test(ch)) c.han++;
    else if (/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(ch)) c.kana++;
    else if (/\p{Script=Hangul}/u.test(ch)) c.hangul++;
    else if (/[A-Za-zÀ-ÿ]/.test(ch)) c.latin++;
  }
  const all = c.han + c.kana + c.hangul + c.latin || 1;
  return { ja: (c.han + c.kana) / all * (c.kana ? 1 : 0.5), zh: c.kana ? 0 : c.han / all, ko: c.hangul / all, en: c.latin / all, es: c.latin / all };
}

async function judge(rec, persona, template) {
  const npcLines = rec.lines.map((l, i) => ({ ...l, i })).filter(l => l.who === "npc");
  if (!npcLines.length) return [];
  const hints = npcLines.filter(l => l.text.length > 12 && scriptShare(l.text)[persona.target] < 0.5).map(l => l.i);
  const npcId = npcOfTask(template);
  const c = characterById(npcId);
  const system = `You check transcripts from Lingua Town, a language-learning game, for three kinds of problems in the CHARACTER's lines (never the player's). Be strict about what counts; report nothing when in doubt.
1. missing_reference: the character tells or suggests the player to go to, use, look at or talk to an object, place or person that does not exist in the game world below, or that exists but can't be used that way (e.g. "ask my colleague in the back", "use the self-checkout", "the ticket machine inside"). Scenery the character only mentions or uses themself is fine. People who are only talked about (a friend, family) are fine.
2. leak: the character gives away what the player was supposed to find out or achieve themselves: states the hidden goal or the secret in the hidden instructions before the player asks, names the lowest price they'd accept before any bargaining, or answers the task's question unprompted. Answering what the player asked is NOT a leak.
3. wrong_language: a character line that isn't in the language the character should speak (see the speaking rules; short local words like いらっしゃいませ, 食券, 대박 in a district are fine; a reply in the player's native language is wrong unless the rules allow it).
4. wrong_setting: a character line that puts this place somewhere it isn't, or uses the wrong money: it claims to be in another country or city ("here in Japan", "in Seoul we…"), describes the customs of the country whose language is being spoken as this place's, or quotes a price in yen, won, yuan, euros or pesos (only US dollars, or the game's coins where the menu uses them). Talking about another country as a comparison or as someone's home ("in Mexico we…", "I'm from Fukuoka") is fine.

The game world:
${WORLD}`;
  const user = `Place: ${placeById(template.scene)?.name?.en} (${districtOfPlace(template.scene)}). Character: ${c?.persona?.displayName?.en || npcId}, ${c?.persona?.roleShort || ""}.
Where this place really is (fixed, whatever language is spoken): ${settingLine(template.scene)}
The player: native ${LANG[persona.native]}, learning ${LANG[persona.target]} (level ${persona.level}). The character should speak ${LANG[persona.target]}.
Speaking rules for this character: ${speakingRulesOf(npcId, persona.target) || "(none beyond: speak the language the player is learning)"}
Task the player sees: ${rec.goal || fill(template.goal?.en, rec.vars, "en")}
Hidden instructions for the character: ${fill(template.hidden, rec.vars, "en")}${rec.complication ? `\nComplication: ${rec.complication}` : ""}
${hints.length ? `Lines a script check thinks may be in the wrong language (check them): ${hints.join(", ")}` : ""}

Transcript (line numbers in brackets):
${rec.lines.map((l, i) => `[${i}] ${l.who === "npc" ? "CHARACTER" : l.who === "player" ? "PLAYER" : "GAME"}: ${l.text}`).join("\n")}`;
  try {
    const r = await askJson({ system, user, schema: JUDGE_SCHEMA, maxTokens: 1500, kind: "judge" });
    return (r?.issues || []).filter(x => rec.lines[x.line]?.who === "npc");
  } catch (err) {
    rec.errors.push(`judge model: ${describeError(err)}`);
    return [];
  }
}

// ---------------------------------------------------------------- one persona: sign up, then every task
async function runPersona(persona, results) {
  const sock = new GameSocket(OPTS.port);
  await sock.connect();
  const username = `pt${persona.id.replace(/[^a-z]/g, "")}${Date.now().toString(36)}`.slice(0, 20);
  const reg = await sock.request("auth:register", {
    username, password: `pt-${Math.random().toString(36).slice(2)}-${Date.now()}`,
    profile: { name: persona.name, native: persona.native, target: persona.target, level: persona.level },
  });
  if (!reg.ok) throw new Error(`sign-up failed for ${persona.id}: ${reg.error}`);
  await sock.request("world:join", { at: { x: 1200, y: 400 } });
  await sock.request("dev:playtest");
  for (const t of tasksFor(persona)) {
    if (overBudget()) { results.push({ persona: persona.id, task: t.id, scene: t.scene, level: t.level, status: "not run", why: "call budget reached", lines: [], errors: [], issues: [] }); continue; }
    process.stdout.write(`  ${persona.id} · ${t.id} … `);
    let rec;
    try { rec = await runTask(sock, persona, t); }
    catch (err) { rec = { persona: persona.id, task: t.id, scene: t.scene, level: t.level, status: "error", lines: [], errors: [describeError(err)], issues: [] }; }
    if (rec.lines?.length && !overBudget()) rec.issues = await judge(rec, persona, t);
    results.push(rec);
    console.log(`${rec.status}${rec.turns ? ` (${rec.turns} turns)` : ""}${rec.issues?.length ? `, ${rec.issues.length} flagged line(s)` : ""}${rec.errors?.length ? `, ${rec.errors.length} error(s)` : ""}`);
  }
  await refreshServerUsage(sock);
  sock.close();
}

// ---------------------------------------------------------------- the report
const ICON = { pass: "✅", stuck: "❌", error: "💥", skipped: "⏭️", "not run": "·", "not finished": "⏸️" };
function report(results, personas, cost, ms) {
  const tasks = [...new Set(results.map(r => r.task))];
  const cell = r => !r ? "" : `${ICON[r.status] || r.status}${r.turns ? ` ${r.turns}` : ""}${r.issues?.length ? ` ⚠️${r.issues.length}` : ""}`;
  const L = [];
  L.push(`# Lingua Town playtest report`, ``, `${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC · ${results.length} runs · ${Math.round(ms / 60000)} min · ${cost.calls} model calls · estimated cost $${cost.usd.toFixed(2)}`, ``);
  L.push(`Simulated learners tried each task through the game's real logic (scripts/playtest.mjs). This checks whether tasks **work**; it doesn't replace human playtests for fun or clarity.`, ``);
  L.push(`Legend: ✅ completed (turns) · ❌ stuck · 💥 server/tool error · ⏸️ stopped (call budget) · ⏭️ skipped (not automated) · ⚠️ flagged character lines · blank: not at this persona's level / district.`, ``);
  const counts = Object.entries(results.reduce((o, r) => ({ ...o, [r.status]: (o[r.status] || 0) + 1 }), {})).map(([k, v]) => `${ICON[k] || ""} ${k}: ${v}`).join(" · ");
  L.push(`**Totals:** ${counts} · flagged lines: ${results.reduce((a, r) => a + (r.issues?.length || 0), 0)}`, ``);
  L.push(`| Task | Place | Lv | ${personas.map(p => p.id).join(" | ")} |`, `|---|---|---|${personas.map(() => "---").join("|")}|`);
  for (const id of tasks) {
    const t = TASK_TEMPLATES.find(x => x.id === id);
    L.push(`| ${id} | ${placeById(t?.scene)?.name?.en || t?.scene} | ${t?.level} | ${personas.map(p => cell(results.find(r => r.task === id && r.persona === p.id))).join(" | ")} |`);
  }
  const bad = results.filter(r => (OPTS.all && r.lines?.length) || ["stuck", "error", "not finished"].includes(r.status) || r.issues?.length || (r.errors?.length && r.status !== "skipped"));
  L.push(``, `## Details (${bad.length})`, ``);
  if (!bad.length) L.push(`Nothing failed or was flagged.`);
  for (const r of bad) {
    L.push(`### ${ICON[r.status] || ""} ${r.task} · ${r.persona} · ${r.status}${r.turns ? ` after ${r.turns} turns` : ""}`, ``);
    if (r.why) L.push(`- **Why:** ${r.why}`);
    if (r.goal) L.push(`- **Goal shown:** ${r.goal}`);
    if (r.complication) L.push(`- **Complication:** ${r.complication}`);
    for (const e of r.errors || []) L.push(`- **Error:** \`${String(e).replaceAll("`", "'").slice(0, 300)}\``);
    for (const x of r.issues || []) L.push(`- **${x.type.replaceAll("_", " ")}** (line ${x.line}): “${x.quote}”: ${x.explanation}`);
    if (r.lines?.length) {
      L.push(``, `<details><summary>Transcript</summary>`, ``, "```");
      r.lines.forEach((l, i) => L.push(`[${i}] ${l.who === "npc" ? "CHARACTER" : l.who === "player" ? "PLAYER   " : "GAME     "} ${String(l.text).replaceAll("\n", " ")}`));
      L.push("```", ``, `</details>`);
    }
    L.push(``);
  }
  const skipped = results.filter(r => r.status === "skipped");
  if (skipped.length) L.push(`## Not automated`, ``, ...[...new Set(skipped.map(r => `- ${r.task}: ${r.why}`))], ``);
  return L.join("\n");
}

// ---------------------------------------------------------------- main
async function main() {
  const personas = PERSONAS.filter(p => !OPTS.persona || p.id === OPTS.persona);
  if (!personas.length) { console.error(`No persona "${OPTS.persona}". Personas: ${PERSONAS.map(p => p.id).join(", ")}`); process.exit(1); }
  if (OPTS.task && !TASK_TEMPLATES.some(t => t.id === OPTS.task)) { console.error(`No task "${OPTS.task}".`); process.exit(1); }
  const planned = personas.reduce((a, p) => a + tasksFor(p).length, 0);
  console.log(`Playtest: ${personas.length} persona(s), ${planned} task run(s), up to ${OPTS.turns} turns each, budget ${OPTS.maxCalls} model calls (${MODEL} for personas and the judge).`);
  const started = Date.now();
  const { child, dir } = await startServer();
  const results = [];
  try {
    const queue = [...personas];
    const workers = Array.from({ length: Math.max(1, Math.min(OPTS.parallel, queue.length)) }, async () => {
      while (queue.length) {
        const p = queue.shift();
        try { await runPersona(p, results); }
        catch (err) { console.error(`  ${p.id}: ${describeError(err)}`); results.push({ persona: p.id, task: "(sign-up)", status: "error", lines: [], errors: [describeError(err)], issues: [] }); }
      }
    });
    await Promise.all(workers);
  } finally {
    child.kill();
    fs.rmSync(dir, { recursive: true, force: true });
  }
  const order = TASK_TEMPLATES.map(t => t.id);
  results.sort((a, b) => order.indexOf(a.task) - order.indexOf(b.task));
  const inTok = usage.input + serverUsage.input, outTok = usage.output + serverUsage.output;
  const cacheTok = (usage.cacheRead + serverUsage.cacheRead) * 0.1 + (usage.cacheWrite + serverUsage.cacheWrite) * 1.25;
  const usd = ((inTok + cacheTok) * PRICE.in + outTok * PRICE.out) / 1e6;
  const cost = { calls: totalCalls(), usd };
  fs.writeFileSync(OPTS.out, report(results, personas, cost, Date.now() - started));
  console.log(`\nReport: ${path.relative(process.cwd(), OPTS.out)}`);
  console.log(`Model calls: ${usage.personaCalls} persona + ${serverUsage.calls} character + ${usage.judgeCalls} judge = ${cost.calls}`);
  console.log(`Tokens: ${inTok} in, ${outTok} out (+ cache ${usage.cacheRead + serverUsage.cacheRead} read / ${usage.cacheWrite + serverUsage.cacheWrite} written)`);
  console.log(`Estimated cost: $${usd.toFixed(2)} (at $${PRICE.in} / $${PRICE.out} per million input / output tokens; set PLAYTEST_PRICE_IN / PLAYTEST_PRICE_OUT to match current pricing)`);
}
main().catch(err => { console.error(describeError(err)); process.exit(1); });
