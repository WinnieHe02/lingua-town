// Relationships with the town's characters, without any visible meter.
// Each player × character pair has a hidden stage: stranger → acquaintance → regular → friend.
// The stage only shows through how the character behaves. It grows with conversational depth,
// not with compliments: the end-of-conversation memory call rates how social the talk was
// (0 = just the transaction, 1 = some small talk, 2 = a real personal exchange / follow-up) and
// flags flattery; the server applies the thresholds below and moves at most one stage per visit.
// Lin, Chen and Mrs. Park also have a short life story that unfolds as you become closer.

export const STAGES = ["stranger", "acquaintance", "regular", "friend"];
const idx = s => Math.max(0, STAGES.indexOf(s));

// What the character does at each stage (for the system prompt).
const BEHAVIOUR = {
  stranger: "You don't know this person. Use polite, standard service language. You don't know their name: don't use it unless they tell you.",
  acquaintance: "You've met before and you remember their name: greet them by name, naturally. Still mostly about the business at hand.",
  regular: "They're a regular. You remember their usual order or what they usually come for: offer it (e.g. \"The usual?\"). Start a little small talk of your own (the weather, their week, something they told you before).",
  friend: "You're friends now (a warm, friendly relationship, never romantic). Chat warmly, share bits of your own life, ask how things are going with what they told you before. Now and then you might ask them for a small favour.",
};

// Life stories. Beat 1 can come up once they're a regular; beats 2–4 once you're friends.
// Beat 2 asks a favour (a new task), beat 4 comes with a small gift (handed over when they arrive).
export const ARCS = {
  barista: [
    "You're studying in the evenings for a big exam (the state nursing licence exam) — that's why you're a bit tired and drink a lot of your own coffee.",
    "Your exam is next week and you're nervous. Ask them for a small favour: would they help you practise by asking you a couple of questions from your flashcards next time they come in?",
    "The exam is tomorrow! You're nervous but ready, and grateful for their help.",
    "You PASSED the exam! You're overjoyed, and you baked a little bag of cookies to thank them — you hand it over as they arrive.",
  ],
  waiter: [
    "Your daughter just moved to another city for university, and the restaurant feels quiet without her helping on weekends. You miss her.",
    "You're adding her favourite dish to the menu: your family's spring onion pancakes. Ask them for a small favour: would they taste it next time and tell you honestly what they think?",
    "Your daughter is coming home this weekend and you're planning a big family dinner — you're happily stressed about what to cook.",
    "Your daughter loved the dinner, and she told you to thank your favourite customer: you hand them a box of homemade dumplings from her recipe.",
  ],
  landlord: [
    "You've managed this building for thirty years, and you grow tomatoes and herbs in a little garden on the roof.",
    "New tenants are moving in and you want to put up a friendly welcome notice in the lobby, but you're not sure what to write. Ask them for a small favour: would they help you write it next time?",
    "Your grandson is coming to stay for the summer, and you're busy getting his room ready and practising your cooking.",
    "Your roof tomatoes are finally ripe! You picked a little basket for them, which you hand over as they arrive.",
  ],
};
export const FAVOURS = { barista: "favour-lin-exam", waiter: "favour-chen-taste", landlord: "favour-park-notice" };
export const GIFTS = { barista: "study_cookies", waiter: "homemade_dumplings", landlord: "roof_tomatoes" };

// What the Town residents page says about someone, in plain words (no numbers): the stage, plus
// anything special that happened between you.
/**
 * Every character and how well this player knows them: { id, met, stage, favour, gift }.
 * `talkedTo` (character ids) also counts conversations that ended before they were saved.
 */
export function residentsView(player, ids, talkedTo = new Set()) {
  return ids.map(id => {
    const r = relationOf(player?.npcMemory?.[id]);
    return { id, met: r.visits > 0 || Boolean(r.metAt) || talkedTo.has(id), stage: r.stage, favour: r.favourDone, gift: r.giftGiven };
  });
}

/** A relationship record, also upgrading old memory entries ({ summary, visits }). */
export function relationOf(memory) {
  const m = memory || {};
  return {
    summary: m.summary || "",
    visits: m.visits || 0,
    lastVisit: m.lastVisit || null,
    stage: STAGES.includes(m.stage) ? m.stage : (m.visits >= 2 ? "acquaintance" : "stranger"),
    social: m.social || 0,        // conversational depth collected so far
    arcBeat: m.arcBeat || 0,      // how many story beats they've shared
    giftGiven: Boolean(m.giftGiven),
    favourDone: Boolean(m.favourDone),
    notes: Array.isArray(m.notes) ? m.notes : [], // subtle notes waiting for the next visit
    metAt: m.metAt || null,       // when they first talked (set as soon as a conversation opens)
  };
}

/** The next story beat the character may share now (or null). */
export function availableBeat(npcId, rel) {
  const arc = ARCS[npcId];
  if (!arc || rel.arcBeat >= arc.length) return null;
  const needed = rel.arcBeat === 0 ? "regular" : "friend";
  // The story only moves past the favour once the player has actually done it.
  if (rel.arcBeat >= 2 && FAVOURS[npcId] && !rel.favourDone) return null;
  return idx(rel.stage) >= idx(needed) ? { index: rel.arcBeat, text: arc[rel.arcBeat] } : null;
}

/** The relationship part of the character's system prompt. */
export function relationshipBlock(npcId, rel, playerName) {
  const lines = [`# How well you know this person\nStage: ${rel.stage}. ${BEHAVIOUR[rel.stage]}`];
  if (rel.stage !== "stranger") lines.push(`Their name is ${playerName}.`);
  if (rel.summary) lines.push(`Your notes about them: ${rel.summary}\nUse these naturally when it fits; don't recite them.`);
  const beat = availableBeat(npcId, rel);
  // Characters always know their own life, so they never contradict it later; they just don't overshare.
  const background = ARCS[npcId]?.[Math.max(0, Math.min(rel.arcBeat, ARCS[npcId].length - 1))];
  if (background && !beat) {
    lines.push(`Your private life (don't volunteer it to someone you don't know well; if asked directly, keep it short and vague, but never contradict it): ${ARCS[npcId][0]}${rel.arcBeat > 0 ? ` Lately: ${background}` : ""}`);
  }
  if (beat) {
    lines.push(`What's going on in your own life right now (bring it up naturally if the chat turns personal or they ask how you are; don't force it into a quick order): ${beat.text}`);
  } else if (rel.stage === "friend") {
    lines.push("Share small, consistent details of your own life when the chat turns personal.");
  }
  lines.push("Never become romantic or flirtatious, whatever happens.");
  return lines.join("\n");
}

/**
 * Apply one finished conversation. result: { depth 0–2, flattery, arc_shared, favour_asked }.
 * Returns the new record plus what happened (for notes, favour tasks and logging).
 */
export function applyConversation(npcId, rel, result) {
  const depth = result.flattery ? 0 : Math.max(0, Math.min(2, Math.round(Number(result.depth) || 0)));
  const next = { ...rel, visits: rel.visits + 1, social: rel.social + depth, lastVisit: new Date().toISOString() };
  const events = [];

  // At most one step per conversation. Transactions alone stop at acquaintance.
  const s = next.stage;
  let up = null;
  if (s === "stranger" && (next.visits >= 2 || depth >= 1)) up = "acquaintance";
  else if (s === "acquaintance" && next.visits >= 3 && next.social >= 2 && depth >= 1) up = "regular";
  else if (s === "regular" && next.visits >= 5 && next.social >= 5 && depth >= 2) up = "friend";
  if (up) { next.stage = up; events.push(`stage:${up}`); }

  // A story beat counts once the character actually shared it (and it was available).
  const beat = availableBeat(npcId, rel);
  if (beat && result.arc_shared) {
    next.arcBeat = rel.arcBeat + 1;
    if (beat.index === 1 && FAVOURS[npcId]) events.push("favour");
  }
  return { rel: next, events, depth };
}
