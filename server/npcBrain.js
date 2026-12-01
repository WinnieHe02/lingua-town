// AI NPC dialogue. All Anthropic calls happen here, on the server; the browser only
// ever sends what the player typed and receives what the NPC says.
import Anthropic from "@anthropic-ai/sdk";
import { describeError, logError } from "./safeLog.js";
import { config } from "./config.js";
import { NPC_PERSONAS } from "./npcs.js";
import {
  npcSystemPrompt, hintSystemPrompt, memorySystemPrompt, cultureSystemPrompt, improveSystemPrompt, characterFor,
  eventCultureSystemPrompt,
} from "./prompts.js";
import { getPlayer, updatePlayer } from "./store.js";
import { taskForNpc, completeTask, publicState } from "./tasks.js";
import { PURCHASE_SCHEMA, shopPromptBlock, tryPurchase } from "./shop.js";
import { RENTAL_SCHEMA, rentalPromptBlock, tryRental } from "./housing.js";
import { PLACE_OF, deliverySchema, deliveryPromptBlock, tryDeliver, handOverLease } from "./deliveries.js";
import { consumableById } from "../shared/consumables.js";
import { relationOf, relationshipBlock, applyConversation, availableBeat, GIFTS, FAVOURS } from "./relationships.js";
import { addFavourTask } from "./tasks.js";
import { phraseSchema, phraseInstruction, collectPhrase, rememberSuggestion } from "./notebook.js";
import { NPCS } from "../shared/world.js";
import { expressionsFor, findExpressions } from "../shared/expressions.js";
import { missionPromptBlock, missionAfterTurn } from "./missions.js";
import { giveItem } from "./deliveries.js";
import { checkRemembered } from "./firstWeek.js";
import { logEvent } from "./analytics.js";
import { eventPromptBlock, eventsNow } from "./events.js";
import { EVENTS } from "../shared/events.js";
import { SHOP_ITEMS } from "../shared/items.js";
import { handoverOf, placeOfCharacter, speakingRulesOf, cultureTipsOf, settingLine, settingOf } from "../shared/places.js";
import { FAN_NPC, fanSignPersona, fanSignBlock, isPolite, finish as finishFanSign, todaysMember } from "./fanSign.js";
import { giveCard } from "./photocards.js";
import { stationPromptBlock, mishearBlock, mishearFor, SPEAKER_FIELDS, afterStationTurn, garble, OPENINGS } from "./driveThru.js";
import { KMART_CLERK, CHECKOUT_SCHEMA, clerkBlock, ringUp, taskOutcomeOk as kmartOutcomeOk } from "./kmart.js";
import { ramenBlock, greetingMoment, handOver as handOverTickets, ticketList } from "./ramen.js";
import { animeStoreBlock } from "./anime.js";
import { exchange as exchangeCoins, exchangeBlock } from "./gacha.js";
const ANIME_CLERK = "animeclerk";
import { RAMEN_STAFF } from "../shared/ramen.js";

const client = config.anthropicApiKey ? new Anthropic({ apiKey: config.anthropicApiKey, maxRetries: 2, timeout: 30_000 }) : null;

const MAX_PLAYER_CHARS = 300;
// Sometimes it's noisy and the character mishears the first order: practice for "that's not what I ordered".
const MISHEAR_CHANCE = Number(process.env.MISHEAR_CHANCE ?? 0.4);
// What a misheard order turns into: places/<id>.js → handover.misorders.
const pickMishear = place => pick(handoverOf(place)?.misorders || []) || null;
const STUCK_TURNS = 2;          // simplify after this many struggling turns in a row
const HISTORY_LIMIT = 30;       // messages kept per conversation

// ---------------------------------------------------------------- schemas
const TURN_SCHEMA = {
  type: "object",
  properties: {
    reply: { type: "string" },
    understood: { type: "boolean" },
    communication_score: { type: "integer", enum: [1, 2, 3] },
    task_progress: { type: "string" },
    task_complete: { type: "boolean" },
    phrase: phraseSchema(),
  },
  required: ["reply", "understood", "communication_score", "task_progress", "task_complete", "phrase"],
  additionalProperties: false,
};

// The clerk can also sell clothes: same turn JSON plus a structured "purchase".
const SHOP_TURN_SCHEMA = {
  ...TURN_SCHEMA,
  properties: { ...TURN_SCHEMA.properties, purchase: PURCHASE_SCHEMA },
  required: [...TURN_SCHEMA.required, "purchase"],
};
const RENT_TURN_SCHEMA = {
  ...TURN_SCHEMA,
  properties: { ...TURN_SCHEMA.properties, rental: RENTAL_SCHEMA },
  required: [...TURN_SCHEMA.required, "rental"],
};
/** The turn schema for this character: base fields plus selling, renting or handing things over. */
function schemaFor(session) {
  let base = sells(session) ? SHOP_TURN_SCHEMA : rents(session) ? RENT_TURN_SCHEMA : TURN_SCHEMA;
  // At the drive-through, things are only handed over at the window; the speaker confirms the order.
  if (session.station === "speaker") base = { ...base, properties: { ...base.properties, ...SPEAKER_FIELDS.properties }, required: [...base.required, ...SPEAKER_FIELDS.required] };
  // At a fan-sign the member also judges whether the fan's one sentence was polite.
  if (session.fanSign) base = { ...base, properties: { ...base.properties, polite_speech: { type: "boolean" } }, required: [...base.required, "polite_speech"] };
  // The convenience-store clerk rings up what's in the customer's basket (server/kmart.js).
  if (isKmart(session)) base = { ...base, properties: { ...base.properties, checkout: CHECKOUT_SCHEMA }, required: [...base.required, "checkout"] };
  // The anime store clerk changes coins into 100-yen coins for the gacha machines (server/gacha.js).
  if (session.npcId === ANIME_CLERK) base = { ...base, properties: { ...base.properties, exchange_coins: { type: "integer" } }, required: [...base.required, "exchange_coins"] };
  const place = session.station && session.station !== "window" ? null : PLACE_OF[session.npcId];
  if (!place || characterFor(session.persona, session.task).roleReversal) return base;
  return {
    ...base,
    properties: { ...base.properties, item_delivered: deliverySchema(place) },
    required: [...base.required, "item_delivered"],
  };
}

const HINT_SCHEMA = {
  type: "object",
  properties: {
    keywords: {
      type: "array",
      items: {
        type: "object",
        properties: { word: { type: "string" }, meaning: { type: "string" } },
        required: ["word", "meaning"],
        additionalProperties: false,
      },
    },
    starter: { type: "string" },
  },
  required: ["keywords", "starter"],
  additionalProperties: false,
};

const CULTURE_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    explanation: { type: "string" },
    contrast: { type: "string" },
    next: { type: "string" },
    phrases: {
      type: "array",
      items: {
        type: "object",
        properties: { phrase: { type: "string" }, meaning: { type: "string" } },
        required: ["phrase", "meaning"],
        additionalProperties: false,
      },
    },
  },
  required: ["title", "explanation", "contrast", "next", "phrases"],
  additionalProperties: false,
};

const IMPROVE_SCHEMA = {
  type: "object",
  properties: {
    rating: { type: "string", enum: ["natural", "ok", "unclear"] },
    better: { type: "string" },
    why: { type: "string" },
    alternatives: { type: "array", items: { type: "string" } },
    meaning: { type: "string" },
    function: { type: "string", enum: ["greeting", "ordering", "asking", "requesting", "explaining", "complaining", "bargaining", "paying", "directions", "small_talk"] },
  },
  required: ["rating", "better", "why", "alternatives", "meaning", "function"],
  additionalProperties: false,
};

const MEMORY_SCHEMA = {
  type: "object",
  properties: {
    memory: { type: "string" },
    depth: { type: "integer", enum: [0, 1, 2] },
    flattery: { type: "boolean" },
    arc_shared: { type: "boolean" },
  },
  required: ["memory", "depth", "flattery", "arc_shared"],
  additionalProperties: false,
};

// ---------------------------------------------------------------- fallbacks
const FALLBACK_LINES = {
  en: ["Sorry, it's a bit noisy in here — could you say that again?", "Sorry, what was that?"],
  zh: ["不好意思，这里有点吵，你能再说一遍吗？", "抱歉，你刚才说什么？"],
  ja: ["すみません、ちょっとうるさくて…もう一度言っていただけますか？", "すみません、何とおっしゃいましたか？"],
  ko: ["죄송해요, 여기가 좀 시끄러워서요. 다시 한번 말씀해 주시겠어요?", "죄송해요, 뭐라고 하셨어요?"],
  es: ["Perdona, hay un poco de ruido. ¿Me lo repites?", "Perdona, ¿cómo dices?"],
};
// Canned lines for offline mode (no API key): lets you test the whole game flow for free.
const OFFLINE = {
  greet: {
    en: "Hi there! How can I help you?", zh: "你好！有什么可以帮你的？", ja: "いらっしゃいませ！何にしますか？",
    ko: "안녕하세요! 뭘 도와드릴까요?", es: "¡Hola! ¿En qué te puedo ayudar?",
  },
  replies: {
    en: ["Got it! Anything else?", "Sure thing. Let me check… yes, no problem.", "Great, all done. Have a nice day!"],
    zh: ["好的！还要别的吗？", "没问题，我看一下……可以的。", "好了，都办好了。祝你今天愉快！"],
    ja: ["かしこまりました！ほかにはいかがですか？", "はい、確認しますね…大丈夫です。", "はい、以上です。良い一日を！"],
    ko: ["알겠습니다! 다른 건 필요하세요?", "네, 확인해 볼게요… 괜찮아요.", "다 됐어요. 좋은 하루 보내세요!"],
    es: ["¡Entendido! ¿Algo más?", "Claro. A ver… sí, sin problema.", "Perfecto, ya está. ¡Que tengas un buen día!"],
  },
  progress: {
    en: "(offline mode) Keep going!", zh: "（离线模式）继续加油！", ja: "（オフラインモード）その調子！",
    ko: "(오프라인 모드) 계속해 보세요!", es: "(modo sin conexión) ¡Sigue así!",
  },
};

const pick = arr => arr[Math.floor(Math.random() * arr.length)];

// ---------------------------------------------------------------- rate limit
// Protects your API budget when the game is shared with a link: each player gets at most
// NPC_CALLS_PER_MINUTE model calls (turns, greetings and hints) per rolling minute.
const recentCalls = new Map(); // playerId -> timestamps
function allowCall(playerId) {
  if (!client) return true;
  const now = Date.now();
  const calls = (recentCalls.get(playerId) || []).filter(at => now - at < 60_000);
  if (calls.length >= config.npcCallsPerMinute) { recentCalls.set(playerId, calls); return false; }
  calls.push(now);
  recentCalls.set(playerId, calls);
  return true;
}

// ---------------------------------------------------------------- sessions
// One conversation per player+NPC while the dialogue panel is open.
const sessions = new Map();
const key = (playerId, npcId) => `${playerId}:${npcId}`;

export function npcIsAvailable(npcId) {
  return Boolean(NPC_PERSONAS[npcId]);
}

function clampText(s, max = 600) {
  return typeof s === "string" ? s.trim().slice(0, max) : "";
}

/** Validate a model turn. Returns a clean object or null if it's unusable. */
export function validateTurn(raw) {
  if (!raw || typeof raw !== "object") return null;
  const reply = clampText(raw.reply);
  if (!reply) return null;
  const score = Math.round(Number(raw.communication_score));
  return {
    reply,
    understood: raw.understood !== false,
    communication_score: score >= 1 && score <= 3 ? score : 2,
    task_progress: clampText(raw.task_progress, 200),
    task_complete: raw.task_complete === true,
    purchase: raw.purchase && typeof raw.purchase === "object" ? raw.purchase : null,
    rental: raw.rental && typeof raw.rental === "object" ? raw.rental : null,
    item_delivered: raw.item_delivered && typeof raw.item_delivered === "object" ? raw.item_delivered : null,
    phrase: raw.phrase && typeof raw.phrase === "object" ? raw.phrase : null,
    order_confirmed: raw.order_confirmed === true,
    order_summary: clampText(raw.order_summary, 300),
    repeating: raw.repeating === true,
    polite_speech: raw.polite_speech === true,
    checkout: raw.checkout && typeof raw.checkout === "object" ? raw.checkout : null,
    exchange_coins: Number.isFinite(Number(raw.exchange_coins)) ? Number(raw.exchange_coins) : 0,
  };
}

const sells = session => Boolean(session.persona.sells) && !characterFor(session.persona, session.task).roleReversal;
const rents = session => Boolean(session.persona.rents);
const isKmart = session => session.npcId === KMART_CLERK && !characterFor(session.persona, session.task).roleReversal;

// Offline mode can't understand language, so it fakes a sale when the message names an item and a colour.
function offlineSale(text) {
  const lower = text.toLowerCase();
  for (const item of SHOP_ITEMS) {
    const named = [item.id, ...Object.values(item.name), item.name.en.split(" ").pop()].some(n => lower.includes(n.toLowerCase()));
    if (!named) continue;
    for (const [colorId, c] of Object.entries(item.colors)) {
      if ([c.en, c.zh.replace("色", ""), c.ja, c.ko.replace("색", ""), c.es].some(w => w && lower.includes(w.toLowerCase()))) {
        return { make_sale: true, item_id: item.id, color: colorId, size: item.sizes ? "M" : "none", price: item.price };
      }
    }
  }
  return null;
}

function textOf(message) {
  return message.content.filter(b => b.type === "text").map(b => b.text).join("");
}

/** For other modules that need the model (word lookups, translations). */
export const aiAvailable = () => Boolean(client);

/** Every model call this server made since it started (scripts/playtest.mjs reads it through dev:usage). */
export const apiUsage = { calls: 0, input: 0, output: 0, cacheRead: 0, cacheWrite: 0, model: config.npcModel };

// Call the model and parse its JSON. Throws on API errors; returns null if the output is unusable.
export async function callJson({ system, messages, schema, maxTokens = 2000, effort = config.npcEffort }) {
  const message = await client.messages.create({
    model: config.npcModel,
    max_tokens: maxTokens,
    system,
    messages,
    output_config: { effort, format: { type: "json_schema", schema } },
  });
  const u = message.usage || {};
  apiUsage.calls++; apiUsage.input += u.input_tokens || 0; apiUsage.output += u.output_tokens || 0;
  apiUsage.cacheRead += u.cache_read_input_tokens || 0; apiUsage.cacheWrite += u.cache_creation_input_tokens || 0;
  if (message.stop_reason === "refusal" || message.stop_reason === "max_tokens") {
    console.warn(`[npc] unusable response: stop_reason=${message.stop_reason}`);
    return null;
  }
  try {
    return JSON.parse(textOf(message));
  } catch {
    console.warn("[npc] could not parse JSON:", textOf(message).slice(0, 200));
    return null;
  }
}

export function logApiError(where, err) {
  // Never log the raw error: it can carry the request's headers (and the API key). See safeLog.js.
  if (err instanceof Anthropic.AuthenticationError) console.error(`[npc] ${where}: invalid ANTHROPIC_API_KEY (${describeError(err)})`);
  else if (err instanceof Anthropic.NotFoundError) console.error(`[npc] ${where}: model "${config.npcModel}" not found — check NPC_MODEL`);
  else if (err instanceof Anthropic.RateLimitError) console.error(`[npc] ${where}: rate limited`);
  else if (err instanceof Anthropic.APIConnectionError) console.error(`[npc] ${where}: network error`);
  else logError(`[npc] ${where}:`, err);
}

function buildSystem(session, player) {
  const rel = relationOf(player.npcMemory?.[session.npcId]);
  const base = npcSystemPrompt({
    persona: session.persona,
    player,
    task: session.task,
    relationship: relationshipBlock(session.npcId, rel, player.name),
    knowsName: rel.stage !== "stranger",
    simplify: session.struggling >= STUCK_TURNS,
    setting: settingLine(placeOfCharacter(session.npcId)), // where this place really is (never the target language's country)
    menuLang: settingOf(placeOfCharacter(session.npcId)).menuLang, // the language its menu is really written in
  });
  const extras = [`# One more JSON field (for the player's phrase notebook; never mention it in your reply)\n${phraseInstruction(player)}`];
  extras.push(localExpressionsBlock(session, player));
  // A place's own speaking rules (e.g. a dialect, or a few words of another language): places/<id>.js → characters[].speaking.
  const rules = speakingRulesOf(session.npcId, player.target);
  if (rules) extras.push(`# How you speak here\n${rules}`);
  if (sells(session)) extras.push(shopPromptBlock(player));
  if (rents(session)) extras.push(rentalPromptBlock(player));
  if (PLACE_OF[session.npcId] && (!session.station || session.station === "window")) extras.push(deliveryPromptBlock(PLACE_OF[session.npcId], player));
  // The drive-through: speaker box, pickup window, or someone on foot (server/driveThru.js).
  if (session.station) extras.push(stationPromptBlock(session, player));
  if (session.fanSign) extras.push(fanSignBlock(player));
  if (isKmart(session)) extras.push(clerkBlock(session, player));
  if (session.npcId === RAMEN_STAFF) extras.push(ramenBlock(session, player));
  if (session.npcId === ANIME_CLERK) extras.push(animeStoreBlock(), exchangeBlock(player));
  // Rain, Lunar New Year, Thanksgiving…: hidden background the character weaves in (not in role reversals).
  const events = characterFor(session.persona, session.task).roleReversal ? "" : eventPromptBlock(session.npcId);
  if (events) extras.push(events);
  // Notice-board missions: who saw the lost cat, Mrs. Park's worry (or joy).
  const mission = missionPromptBlock(session.playerId, session.npcId, characterFor(session.persona, session.task).roleReversal);
  if (mission) extras.push(mission);
  const customerSpoke = session.history.some(m => m.role === "user" && !m.content.startsWith("["));
  if (session.station) {
    if (session.mishearAs && (customerSpoke || session.station === "window") && !(session.deliveries || []).length) extras.push(mishearBlock(session));
  } else if (session.mishearAs && customerSpoke && !(session.deliveries || []).length) {
    const wrong = consumableById(session.mishearAs);
    extras.push(`# Today it's noisy (most important for your next order)\nThe machines are loud right now. You MISHEAR the person's first ` +
      `order: you honestly believe they asked for "${wrong.name.en}" and nothing else. In your reply, cheerfully repeat back ONLY that misheard order (say its name, ` +
      `e.g. "${wrong.name.en}, coming right up!"); don't mention what they really said, because you didn't hear it. Then hand over item "${wrong.id}" with a receipt for it. The mishearing is the noise's ` +
      "fault, not theirs: rate their message normally and set understood to true. Don't hint that anything is wrong. If they point it out, " +
      "apologise warmly and make what they actually wanted.");
  }
  return [base, ...extras].join("\n\n");
}

export const NO_TRANSLATION_BONUS = 3; // coins

const placeOfNpc = npcId => NPCS.find(n => n.id === npcId)?.scene || "street";

/**
 * Local, natural expressions (shared/expressions.js): characters may use ONLY the curated ones for
 * their place and the player's level (none for beginners), and never other slang.
 */
function localExpressionsBlock(session, player) {
  const list = expressionsFor(player.target, placeOfNpc(session.npcId), player.level);
  if (!list.length) {
    return "# Slang\nUse standard, everyday language. Don't use slang, abbreviations or regional expressions.";
  }
  const lines = list.map(e => `- "${e.text}"${e.meaning.en ? ` (${e.meaning.en})` : ""}`).join("\n");
  return `# Local expressions
You may use these real, local everyday expressions where they'd come naturally (at most one per reply, and not in every reply):
${lines}
Don't use any other slang, abbreviations or regional expressions: only the ones above, plus standard language.`;
}

/** Curated expressions that appear in a character's line, explained in the player's own language. */
function expressionsIn(reply, session, player) {
  const candidates = expressionsFor(player.target, placeOfNpc(session.npcId), player.level);
  if (!candidates.length || !reply) return [];
  const seen = new Set();
  return findExpressions(reply, candidates).filter(f => !seen.has(f.id) && seen.add(f.id)).map(f => {
    const e = candidates.find(c => c.id === f.id);
    return { id: e.id, text: e.text, meaning: e.meaning[player.native] || e.meaning.en, note: e.note[player.native] || e.note.en };
  });
}

function localUsed(reply, session, player) {
  const list = expressionsIn(reply, session, player);
  if (list.length) logEvent(session.playerId, "expression_used", { ids: list.map(e => e.id), npcId: session.npcId, level: player.level });
  return list;
}

const average = xs => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 2);

// One model turn: append the player's line, ask for the NPC's JSON reply, record it.
async function runTurn(session, player, playerLine, { action = false } = {}) { // action: a narrated action by the player (e.g. handing over meal tickets), not words
  // Hoshimaru Ramen: answering いらっしゃいませ as your first words gets a puzzled beat (and a culture tip)
  const moment = session.npcId === RAMEN_STAFF ? greetingMoment(session, playerLine) : null;
  session.history.push({ role: "user", content: playerLine + (moment?.note || "") });
  let turn = null;
  let fallback = false;

  if (!client) {
    const n = session.offlineTurn++;
    turn = {
      reply: n === 0 && playerLine.startsWith("[") ? OFFLINE.greet[player.target] : OFFLINE.replies[player.target][Math.min(n - 1, 2)] ?? OFFLINE.replies[player.target][2],
      understood: true,
      communication_score: 2,
      task_progress: session.task ? OFFLINE.progress[player.native] : "",
      task_complete: Boolean(session.task) && n >= 3,
      purchase: sells(session) && !playerLine.startsWith("[") ? offlineSale(playerLine) : null,
    };
  } else {
    try {
      turn = validateTurn(await callJson({
        system: buildSystem(session, player),
        messages: session.history,
        schema: schemaFor(session),
      }));
    } catch (err) {
      logApiError("turn", err);
    }
    if (!turn) {
      fallback = true;
      turn = {
        reply: pick(FALLBACK_LINES[player.target]),
        understood: false,
        communication_score: null,
        task_progress: session.lastProgress,
        task_complete: session.complete,
      };
    }
  }

  // Without a task there's no progress to report (the model sometimes writes one anyway).
  if (!session.task) turn.task_progress = "";

  // Assistant turns are stored as the JSON the model produced, so the history stays consistent.
  session.history.push({ role: "assistant", content: JSON.stringify(turn) });
  if (session.history.length > HISTORY_LIMIT) session.history.splice(1, 2); // keep the opening line

  // A sale the clerk agreed to: the server checks it (item, colour, size, price floor, coins) before any coins move.
  let purchase = null;
  if (!fallback && turn.purchase?.make_sale) {
    purchase = tryPurchase(session.playerId, turn.purchase);
    if (purchase && !purchase.ok) {
      const why = { coins: "the customer doesn't have enough coins", owned: "the customer already owns that item in that colour" }[purchase.reason]
        || "the till couldn't process that item";
      session.history.push({ role: "user", content: `[The till beeps: the sale did not go through because ${why}.]` });
    }
  }

  // A flat the manager agreed to rent out: the server checks the fee and the flat first.
  let rental = null;
  if (!fallback && turn.rental?.make_rental) {
    rental = tryRental(session.playerId, turn.rental);
    if (rental && !rental.ok) {
      const why = { coins: "they don't have enough coins for the move-in fee", same: "they already live in that kind of flat" }[rental.reason]
        || "that flat isn't available";
      session.history.push({ role: "user", content: `[The rental system says no: ${why}. The keys stay on the hook.]` });
    }
  }

  // Things handed over: the lease and key from a rental, or whatever the character prepared.
  const delivered = [];
  if (rental?.ok) delivered.push(...handOverLease(session.playerId, rental));
  // Nothing is handed over before the customer has said anything (e.g. in the greeting).
  if (!fallback && turn.item_delivered?.deliver && (action || !playerLine.startsWith("["))) {
    const d = tryDeliver(session, turn.item_delivered);
    if (d?.error === "coins") { // e.g. an album: the till says no
      session.history.push({ role: "user", content: `[The till beeps: the customer doesn't have enough coins (it costs ${d.price} coins). Nothing was handed over.]` });
    } else if (d?.error === "ticket") { // a meal-ticket shop: no ticket, nothing served
      session.history.push({ role: "user", content: `[You reach for their ticket, but they have no meal ticket for "${d.item}". Nothing was handed over: in your next reply, ask them for the ticket (bought at the machine outside, left of the door).]` });
    } else if (d?.error === "limit") {
      session.history.push({ role: "user", content: "[The customer has already drawn Ichiban Kuji 10 times today (the store's daily limit). Nothing was handed over: tell them kindly to come back tomorrow.]" });
    } else if (d?.error === "bowl") {
      session.history.push({ role: "user", content: "[Kaedama is only for someone who already has a bowl of ramen in front of them. Nothing was handed over.]" });
    } else if (d) {
      const { misheard, ...shown } = d; // whether it was a planned mix-up stays on the server
      delivered.push(shown);
      // A planned mix-up is the noise's fault: it never counts against the player.
      if (misheard) { turn.understood = true; turn.communication_score = Math.max(2, turn.communication_score || 2); }
    }
  }

  // The anime store: 100-yen coins for the gacha machines (両替); the server checks and swaps the coins.
  let exchange = null;
  if (session.npcId === ANIME_CLERK && !fallback && turn.exchange_coins > 0 && !playerLine.startsWith("[")) {
    exchange = exchangeCoins(session, turn.exchange_coins);
    if (exchange?.error) {
      session.history.push({ role: "user", content: `[The till: the customer doesn't have enough coins to change ${exchange.n} of them into 100-yen coins. Nothing was changed.]` });
      exchange = null;
    }
  }
  // The convenience store's till: the server rings up the customer's basket (1+1, bag, receipt).
  let kmart = null;
  if (isKmart(session) && !fallback && turn.checkout && !playerLine.startsWith("[")) {
    kmart = ringUp(session, player, turn.checkout);
    if (kmart?.error === "empty") {
      session.history.push({ role: "user", content: "[The till beeps: there's nothing on the counter to ring up. The customer needs to bring things from the shelves first.]" });
      kmart = null;
    }
  }

  // A phrase the player used well goes into their notebook (checked against what they actually wrote).
  let notebook = null;
  if (!fallback && !playerLine.startsWith("[")) {
    notebook = collectPhrase(session.playerId, NPCS.find(n => n.id === session.npcId)?.scene, turn.phrase, turn, playerLine);
  }

  // The fan-sign: their ONE sentence was said; a polite one earns a signed polaroid.
  let fanSign = null;
  if (session.fanSign && !fallback && !playerLine.startsWith("[") && !session.fanSignDone) {
    session.fanSignDone = true;
    const m = todaysMember();
    const polite = isPolite(playerLine, player.target, turn.polite_speech);
    const card = polite ? giveCard(session.playerId, `pc-signed-${m.id}`, "fansign") : null;
    finishFanSign(session.playerId);
    logEvent(session.playerId, "fansign_sentence", { polite, member: m.id, target: player.target, level: player.level });
    fanSign = { polite, member: m.id, card: card ? { uid: card.uid, id: card.id } : null };
  }

  let reward = null;
  if (!fallback) {
    const isNarration = playerLine.startsWith("[");
    if (!isNarration) {
      const struggled = !turn.understood || turn.communication_score === 1;
      session.struggling = struggled ? session.struggling + 1 : 0;
      session.playerTurns++;
      session.scores.push(turn.understood ? turn.communication_score : 1);
    }
    session.lastProgress = turn.task_progress || session.lastProgress;
    // Only a goal reached after the player actually spoke counts. Some First Week steps also need a
    // real outcome checked by the server: the flat step needs a rental, the meal step the right dish.
    const step = session.task?.questStep;
    const wantsDone = turn.task_complete || (step === "flat" && rental?.ok) || Boolean(fanSign?.polite) || Boolean(kmart?.fixed);
    const outcome = session.task?.outcome;
    const outcomeOk = outcome === "served" ? (session.deliveries || []).some(d => d.matches)
      : outcome === "kaedama" ? (session.deliveries || []).some(d => d.id === "kaedama")
      : outcome?.startsWith("item:") ? (session.deliveries || []).some(d => d.id === outcome.slice(5))
      : outcome === "delivered" ? (session.deliveries || []).length > 0
      : outcome === "exchange" ? (session.exchanged || 0) > 0
      : step === "flat" ? Boolean(getPlayer(session.playerId)?.home)
      : step === "meal" ? (session.deliveries || []).some(d => d.matches)
        : step === "parcel" ? (session.deliveries || []).some(d => d.id === "parcel_box")
          : session.station ? session.station === "window" && (session.deliveries || []).length > 0
            : session.fanSign ? Boolean(fanSign?.polite)
              : isKmart(session) ? kmartOutcomeOk(session)
              : true;
    if (session.task && wantsDone && outcomeOk && !session.complete && session.playerTurns > 0) {
      session.complete = true;
      reward = completeTask(session.playerId, session.task.instanceId, average(session.scores));
      if (reward?.quest?.delivered?.length) delivered.push(...reward.quest.delivered);
      // A small bonus for getting there without full-sentence translations (word lookups are fine).
      if (reward && !session.usedTranslation) {
        const p = getPlayer(session.playerId);
        updatePlayer(session.playerId, { coins: (p.coins || 0) + NO_TRANSLATION_BONUS });
        reward.noTranslationBonus = NO_TRANSLATION_BONUS;
        reward.coins += NO_TRANSLATION_BONUS;
      }
    }
  }
  // A notice-board mission finished in this conversation (e.g. Mango is home).
  const mission = missionAfterTurn(session.playerId, session.npcId, session.playerTurns);
  // The drive-through: remember the order for the window; through the speaker, some words are lost to static.
  let reply = turn.reply;
  if (session.station && !fallback) afterStationTurn(session, turn, delivered);
  if (session.station === "speaker") reply = garble(turn.reply, player.level, player.target, turn.repeating);
  return {
    ...turn,
    reply,
    static: session.station === "speaker" && reply !== turn.reply,
    order_confirmed: undefined, order_summary: undefined, repeating: undefined, polite_speech: undefined, checkout: undefined,
    fanSign,
    kmart,
    mission,
    cultureTip: moment?.tip || (exchange ? { place: "animestore", id: "lt-ryougae" } : null), // a culture tip card to show with this reply
    exchange, // 100-yen coins the clerk just changed for you
    exchange_coins: undefined,
    task_complete: session.complete,
    simplified: session.struggling >= STUCK_TURNS,
    fallback,
    reward,
    purchase,
    rental,
    item_delivered: undefined, // the hidden matches_order flag never reaches the browser
    phrase: undefined,
    notebook,
    expressions: localUsed(reply, session, player),
    delivered,
    state: reward || purchase?.ok || rental?.ok || delivered.length || mission || fanSign?.card || kmart || exchange ? publicState(session.playerId) : undefined,
  };
}

// ---------------------------------------------------------------- relationships
const GIFT_NOTE = {
  en: "A thank-you gift from {name} 💝", zh: "{name}送你的谢礼 💝", ja: "{name}からのお礼 💝",
  ko: "{name}의 감사 선물 💝", es: "Un regalo de agradecimiento de {name} 💝",
};

function saveRelation(playerId, npcId, rel) {
  const player = getPlayer(playerId);
  updatePlayer(playerId, { npcMemory: { ...player.npcMemory, [npcId]: rel } });
}

// ---------------------------------------------------------------- public API
export async function openConversation(playerId, npcId, { station = null } = {}) {
  const player = getPlayer(playerId);
  const persona = npcId === FAN_NPC ? fanSignPersona(NPC_PERSONAS[npcId]) : NPC_PERSONAS[npcId]; // today's STARMILK member
  if (!player || !persona) return null;
  if (!allowCall(playerId)) return { error: "rate" };
  const task = taskForNpc(playerId, npcId);

  const session = {
    playerId, npcId, persona, task, station,
    startedAt: Date.now(),
    fanSign: npcId === FAN_NPC,
    history: [],
    scores: [],
    struggling: 0,
    playerTurns: 0,
    offlineTurn: 0,
    lastProgress: "",
    complete: false,
    busy: false,
    // Chosen by the server, so a "mix-up" is always a real, visible wrong item.
    // The First Week meal always has something go wrong, so there's a problem to sort out.
    mishearAs: station ? mishearFor(station, player, pickMishear)
      : Boolean(handoverOf(PLACE_OF[npcId])?.misorders) && !task?.role && (task?.questStep === "meal" || Math.random() < MISHEAR_CHANCE)
        ? pickMishear(PLACE_OF[npcId]) : null,
  };
  const old = sessions.get(key(playerId, npcId));
  if (old) endAttempt(old, "reopened");
  sessions.set(key(playerId, npcId), session);
  // you've met them now (the Town residents page, and task text stops introducing them)
  if (!player.npcMemory?.[npcId]?.metAt) updatePlayer(playerId, { npcMemory: { ...player.npcMemory, [npcId]: { ...(player.npcMemory?.[npcId] || {}), metAt: Date.now() } } });
  // Research: a task offered in this conversation (and, when it closes, whether it was tried and done).
  if (task) logEvent(playerId, "task_start", { templateId: task.templateId, place: placeOfCharacter(npcId), npcId, level: task.level, repeat: task.repeat, quest: Boolean(task.questStep) });

  // How well this character knows them: notes waiting from last time, and the end of a story comes with a gift.
  const rel = relationOf(player.npcMemory?.[npcId]);
  const notes = rel.notes;
  const delivered = [];
  const beat = availableBeat(npcId, rel);
  if (beat?.index === 3 && GIFTS[npcId] && !rel.giftGiven && !task?.role) {
    const gift = giveItem(playerId, GIFTS[npcId], { receipt: GIFT_NOTE[player.target].replace("{name}", persona.displayName[player.target]) });
    if (gift) {
      rel.giftGiven = true;
      notes.push("gift");
      delivered.push({ item: { uid: gift.uid, id: gift.id }, receipt: gift.receipt, kind: placeOfCharacter(npcId), held: true });
    }
  }
  if (notes.length || rel.giftGiven) saveRelation(playerId, npcId, { ...rel, notes: [] });

  const known = rel.stage !== "stranger";
  let opening = (station && OPENINGS[station]) || task?.opening
    || (known ? persona.openingKnown.replace("{name}", player.name) : persona.opening);
  if (delivered.length) opening = `${opening.replace(/\]$/, "")} You have your thank-you gift ready and hand it over right away.]`;
  const turn = await runTurn(session, player, opening);
  return {
    notes,
    delivered,
    npcName: persona.displayName[player.target],
    goal: task?.goalNative || null,
    taskLevel: task?.level || null,
    repeat: task?.repeat || 0,
    roleReversal: Boolean(task?.role),
    reference: persona.reference && {
      title: persona.reference.title[player.target],
      // original names (the place's own language), the player's target-language reading under them, US dollars
      items: persona.reference.items.map(i => {
        const ml = settingOf(placeOfCharacter(npcId)).menuLang;
        const label = i.label[ml] || i.label.en, reading = i.label[player.target];
        return { label, lang: ml, reading: ml !== player.target && reading && reading !== label ? reading : null, price: i.price.en };
      }),
    },
    offline: !client,
    station,
    greeting: turn,
  };
}

export async function say(playerId, npcId, text) {
  const session = sessions.get(key(playerId, npcId));
  const player = getPlayer(playerId);
  if (!session || !player) return { error: "no conversation" };
  const line = clampText(String(text ?? ""), MAX_PLAYER_CHARS).replace(/^\[+/, ""); // players can't fake narration
  if (!line) return { error: "empty" };
  if (session.busy) return { error: "busy" };
  if (session.fanSignDone) return { error: "ended" }; // one sentence per turn in the fan-sign line
  if (!allowCall(playerId)) return { error: "rate" };
  session.busy = true;
  try {
    return await runTurn(session, player, line);
  } finally {
    session.busy = false;
  }
}

/** Hoshimaru Ramen: 食券を渡す, the customer hands their meal tickets over the counter; the chef reacts (and may serve). */
export async function ramenHandOver(playerId) {
  const session = sessions.get(key(playerId, RAMEN_STAFF));
  const player = getPlayer(playerId);
  if (!session || !player) return { error: "no conversation" };
  if (session.busy) return { error: "busy" };
  if (!allowCall(playerId)) return { error: "rate" };
  const now = handOverTickets(playerId);
  if (!now.length) return { error: "no tickets" };
  session.busy = true;
  try {
    return await runTurn(session, getPlayer(playerId), `[The customer hands you their meal tickets over the counter, without a word: ${ticketList(now)}.]`, { action: true });
  } finally {
    session.busy = false;
  }
}

export async function hint(playerId, npcId) {
  const session = sessions.get(key(playerId, npcId));
  const player = getPlayer(playerId);
  if (!session || !player) return { error: "no conversation" };

  if (!allowCall(playerId)) return { error: "rate" };
  // Counts as struggling: the next NPC reply gets a little simpler too.
  session.struggling = Math.max(session.struggling, 1);

  if (!client) {
    // Offline: a fixed example (meanings shown as the word in the player's native language).
    const W = {
      latte: { en: "latte", zh: "拿铁", ja: "ラテ", ko: "라떼", es: "café con leche" },
      iced: { en: "iced", zh: "冰的", ja: "アイス", ko: "아이스", es: "con hielo" },
    };
    const starter = { en: "Can I get a…", zh: "我想要一杯…", ja: "…をください", ko: "…주세요", es: "Quería un…" };
    return {
      keywords: ["latte", "iced"].map(k => ({ word: W[k][player.target], meaning: W[k][player.native] })),
      starter: starter[player.target],
    };
  }
  const transcript = session.history.map(m => {
    if (m.role === "user") return `Player: ${m.content}`;
    try { return `${session.persona.displayName[player.target]}: ${JSON.parse(m.content).reply}`; } catch { return ""; }
  }).join("\n");
  try {
    const raw = await callJson({
      system: hintSystemPrompt({ persona: session.persona, player, task: session.task }),
      messages: [{ role: "user", content: `Conversation so far:\n${transcript}\n\nGive the hint for the player's next message.` }],
      schema: HINT_SCHEMA,
      maxTokens: 1000,
    });
    const keywords = Array.isArray(raw?.keywords)
      ? raw.keywords.slice(0, 3).map(k => ({ word: clampText(k.word, 40), meaning: clampText(k.meaning, 60) })).filter(k => k.word)
      : [];
    if (!keywords.length) return { error: "hint unavailable" };
    return { keywords, starter: clampText(raw.starter, 60) };
  } catch (err) {
    logApiError("hint", err);
    return { error: "hint unavailable" };
  }
}

/** The conversation so far as plain text (narration in [brackets] left out). */
function transcriptOf(session, player) {
  return session.history.map(m => {
    if (m.role === "user") return m.content.startsWith("[") ? "" : `Learner: ${m.content}`;
    try { return `${session.persona.displayName[player.target]}: ${JSON.parse(m.content).reply}`; } catch { return ""; }
  }).filter(Boolean).join("\n");
}

const OFFLINE_CULTURE = {
  en: { title: "Offline mode", explanation: "Culture tips need the AI characters (an API key on the server).", next: "", phrases: [] },
  zh: { title: "离线模式", explanation: "文化小贴士需要 AI 角色（服务器上需要 API key）。", next: "", phrases: [] },
  ja: { title: "オフラインモード", explanation: "文化のヒントには AI キャラクター（サーバーの API キー）が必要です。", next: "", phrases: [] },
  ko: { title: "오프라인 모드", explanation: "문화 팁을 보려면 AI 캐릭터(서버의 API 키)가 필요해요.", next: "", phrases: [] },
  es: { title: "Modo sin conexión", explanation: "Los consejos culturales necesitan los personajes con IA (una clave de API en el servidor).", next: "", phrases: [] },
};

/** Cultural context for this moment of the conversation, explained in the player's native language. */
export async function culture(playerId, npcId) {
  const session = sessions.get(key(playerId, npcId));
  const player = getPlayer(playerId);
  if (!session || !player) return { error: "no conversation" };
  if (!client) return OFFLINE_CULTURE[player.native];
  if (!allowCall(playerId)) return { error: "rate" };
  try {
    const raw = await callJson({
      system: cultureSystemPrompt({ persona: session.persona, player, task: session.task, events: eventsNow(), tips: cultureTipsOf(placeOfCharacter(npcId)), setting: settingLine(placeOfCharacter(npcId)) }),
      messages: [{ role: "user", content: `Conversation so far:\n${transcriptOf(session, player)}\n\nExplain the cultural context of this moment.` }],
      schema: CULTURE_SCHEMA,
      maxTokens: 1200,
    });
    if (!raw?.explanation) return { error: "unavailable" };
    return {
      title: clampText(raw.title, 80),
      explanation: clampText(raw.explanation, 700),
      contrast: clampText(raw.contrast, 400),
      next: clampText(raw.next, 300),
      phrases: (Array.isArray(raw.phrases) ? raw.phrases : []).slice(0, 3)
        .map(p => ({ phrase: clampText(p.phrase, 60), meaning: clampText(p.meaning, 80) })).filter(p => p.phrase),
    };
  } catch (err) {
    logApiError("culture", err);
    return { error: "unavailable" };
  }
}

// Culture cards about town events don't depend on the conversation: one AI call per (event, native, target).
const eventCards = new Map();
const EVENT_DESC = {
  rain: "a rainy day",
  lunar_new_year: "Lunar New Year season (red lanterns and couplets are up, many residents celebrate)",
  thanksgiving: "Thanksgiving week (the US holiday on the fourth Thursday of November)",
};

/** A culture card about an event that is on right now. */
export async function eventCulture(playerId, eventId) {
  const player = getPlayer(playerId);
  if (!player || !EVENTS[eventId] || !eventsNow().includes(eventId)) return { error: "unavailable" };
  const k = `${eventId}:${player.native}:${player.target}`;
  if (eventCards.has(k)) return eventCards.get(k);
  if (!client) return OFFLINE_CULTURE[player.native];
  if (!allowCall(playerId)) return { error: "rate" };
  try {
    const raw = await callJson({
      system: eventCultureSystemPrompt({ native: player.native, target: player.target, event: EVENT_DESC[eventId] }),
      messages: [{ role: "user", content: "Write the culture card." }],
      schema: CULTURE_SCHEMA,
      maxTokens: 1200,
    });
    if (!raw?.explanation) return { error: "unavailable" };
    const card = {
      title: clampText(raw.title, 80),
      explanation: clampText(raw.explanation, 700),
      contrast: clampText(raw.contrast, 400),
      next: clampText(raw.next, 300),
      phrases: (Array.isArray(raw.phrases) ? raw.phrases : []).slice(0, 3)
        .map(p => ({ phrase: clampText(p.phrase, 60), meaning: clampText(p.meaning, 80) })).filter(p => p.phrase),
    };
    eventCards.set(k, card);
    return card;
  } catch (err) {
    logApiError("event culture", err);
    return { error: "unavailable" };
  }
}

/** Feedback on one of the player's own messages in this conversation (only when they ask). */
export async function improve(playerId, npcId, text) {
  const session = sessions.get(key(playerId, npcId));
  const player = getPlayer(playerId);
  if (!session || !player) return { error: "no conversation" };
  const line = clampText(String(text ?? ""), MAX_PLAYER_CHARS);
  // Only sentences the player actually said here, with what the character said just before.
  const i = session.history.findLastIndex(m => m.role === "user" && m.content === line);
  if (i < 0) return { error: "unknown message" };
  if (!client) return { rating: "ok", better: line, why: OFFLINE_CULTURE[player.native].explanation, alternatives: [] };
  if (!allowCall(playerId)) return { error: "rate" };
  let before = "";
  for (let j = i - 1; j >= 0 && !before; j--) {
    if (session.history[j].role === "assistant") { try { before = JSON.parse(session.history[j].content).reply; } catch { /* skip */ } }
  }
  try {
    const raw = await callJson({
      system: improveSystemPrompt({ persona: session.persona, player, task: session.task }),
      messages: [{ role: "user", content: `The character said: ${before || "(nothing yet)"}\nThe learner replied: ${line}` }],
      schema: IMPROVE_SCHEMA,
      maxTokens: 1000,
    });
    if (!raw?.better) return { error: "unavailable" };
    const better = clampText(raw.better, 300);
    // Remembered on the server, so only suggestions it actually made can be saved to the notebook.
    const suggestionId = rememberSuggestion(playerId, {
      text: better, meaning: clampText(raw.meaning, 160), fn: raw.function, place: NPCS.find(n => n.id === npcId)?.scene,
    });
    return {
      suggestionId,
      rating: ["natural", "ok", "unclear"].includes(raw.rating) ? raw.rating : "ok",
      better,
      why: clampText(raw.why, 400),
      alternatives: (Array.isArray(raw.alternatives) ? raw.alternatives : []).slice(0, 2).map(a => clampText(a, 300)).filter(Boolean),
    };
  } catch (err) {
    logApiError("improve", err);
    return { error: "unavailable" };
  }
}

/**
 * End a conversation: update the character's notes about the player and the hidden relationship stage.
 * Returns what changed ({ events, favourTask }) so the server can tell the player about a new favour.
 */
/** Research: how a conversation with a task ended (tried = the player said something). Logged once. */
function endAttempt(session, reason) {
  if (!session.task || session.attemptLogged) return;
  session.attemptLogged = true;
  logEvent(session.playerId, "task_end", {
    templateId: session.task.templateId, place: placeOfCharacter(session.npcId), npcId: session.npcId, level: session.task.level,
    tried: session.playerTurns > 0, completed: Boolean(session.complete), turns: session.playerTurns,
    seconds: Math.round((Date.now() - session.startedAt) / 1000), reason,
  });
}

export async function closeConversation(playerId, npcId) {
  const k = key(playerId, npcId);
  const session = sessions.get(k);
  sessions.delete(k);
  if (session) endAttempt(session, "closed");
  if (!session || session.playerTurns === 0) return null;
  if (session.fanSign) return null; // a different member each day: no friendship to remember
  const player = getPlayer(playerId);
  if (!player) return null;
  // In a role reversal the NPC plays a stranger, so it shouldn't learn anything about the player.
  if (characterFor(session.persona, session.task).roleReversal) return null;
  const rel = relationOf(player.npcMemory?.[npcId]);
  const beat = availableBeat(npcId, rel);
  let result = { memory: rel.summary, depth: 0, flattery: false, arc_shared: false };

  if (client) {
    const transcript = session.history
      .filter(m => !(m.role === "user" && m.content.startsWith("[")))
      .map(m => {
        if (m.role === "user") return `Them: ${m.content}`;
        try { return `Me: ${JSON.parse(m.content).reply}`; } catch { return ""; }
      }).join("\n");
    try {
      // Only this conversation plus the short notes: never the full history of past visits.
      const raw = await callJson({
        system: memorySystemPrompt({ persona: session.persona, beat: beat?.text }),
        messages: [{ role: "user", content: `Previous notes: ${rel.summary || "(none)"}\n\nLatest conversation:\n${transcript}` }],
        schema: MEMORY_SCHEMA,
        maxTokens: 900,
      });
      if (raw?.memory) result = { ...raw, memory: clampText(raw.memory, 600) };
    } catch (err) {
      logApiError("memory", err);
    }
  }
  // Doing a friend's favour lets their story continue.
  if (session.complete && session.task?.templateId === FAVOURS[npcId]) rel.favourDone = true;
  const { rel: next, events, depth } = applyConversation(npcId, rel, result);
  next.summary = result.memory || rel.summary;
  // Stage changes are noticed next time (e.g. "Lin remembered your name"); a favour shows up in the tasks right away.
  for (const e of events) if (e.startsWith("stage:")) next.notes.push(e.slice(6));
  let favourTask = null;
  if (events.includes("favour")) {
    favourTask = addFavourTask(playerId, FAVOURS[npcId]);
    if (favourTask) next.notes.push("favour");
  }
  saveRelation(playerId, npcId, next);
  // First Week: a real chat with someone who now knows you finishes the last step.
  const quest = checkRemembered(playerId, { depth, stage: next.stage });
  console.log(`[relationship] ${session.persona.displayName.en} → ${player.name}: ${next.stage} (depth ${depth}${result.flattery ? ", flattery" : ""}, social ${next.social}, visits ${next.visits}, story ${next.arcBeat})${events.length ? " " + events.join(" ") : ""}`);
  return { events, favourTask, quest };
}

/**
 * The player asked for a full translation of one of this character's lines. True if that line really
 * is from this conversation (then the task's no-translation bonus is gone for this conversation).
 */
export function markTranslated(playerId, npcId, text) {
  const session = sessions.get(key(playerId, npcId));
  if (!session) return false;
  const said = session.history.filter(m => m.role === "assistant").some(m => {
    try { return JSON.parse(m.content).reply === text; } catch { return false; }
  });
  if (said) session.usedTranslation = true;
  return said;
}

/** Whether this conversation still qualifies for the no-translation bonus. */
export const translationFree = (playerId, npcId) => !sessions.get(key(playerId, npcId))?.usedTranslation;

export function isTalking(playerId, npcId) {
  return sessions.has(key(playerId, npcId));
}

export function closeAllFor(playerId) {
  for (const k of [...sessions.keys()]) {
    if (k.startsWith(`${playerId}:`)) closeConversation(playerId, k.slice(playerId.length + 1));
  }
}
