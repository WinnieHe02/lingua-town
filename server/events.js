// What's going on in town right now, and how it changes the characters. Events reach the model
// only as hidden instructions (the player is never told "there is an event": they notice it from
// the characters and the decorations). Culture tips about an event compare the player's home
// culture with the town's, and are cached per (event, native, target) to keep AI calls small.
import { activeEvents, EVENTS } from "../shared/events.js";

const FORCED = String(process.env.FORCE_EVENTS || "").split(",").map(s => s.trim()).filter(Boolean);

export const eventsNow = () => activeEvents(new Date(), FORCED);

// What every character knows about each event (written for the model, in English).
const GENERAL = {
  rain: "It's raining quite hard outside right now. People come in with wet umbrellas and shoes. Mention the rain naturally when it fits (small talk about the weather, the wet floor, an umbrella stand by the door), the way real people do.",
  lunar_new_year: "It's Lunar New Year season in town: red lanterns and couplets are up, and many residents celebrate. Greet people with a New Year wish in your language when it fits (e.g. \"Happy New Year!\"), and you may mention the festive mood, family reunions, red envelopes or the Lantern Festival. Don't assume the person celebrates it; ask kindly if it comes up.",
  thanksgiving: "It's Thanksgiving week (the US holiday on the fourth Thursday of November): the town has pumpkins and autumn leaves out, many people are travelling to see family, and on Thursday most places close early. You may ask about their plans for the long weekend, or mention a \"Friendsgiving\" dinner. Don't assume they know the holiday; explain simply if they ask.",
};

// Extra details for particular characters.
const SPECIFIC = {
  rain: {
    barista: "Hot drinks are popular today; you might suggest one to warm up.",
    clerk: "You can point out the rain boots, which are selling well today.",
    tourist: "Your bus is running about 10 minutes late because of the rain, and you're holding a dripping umbrella.",
    postal: "Parcels may be a day late because of the weather; you're keeping letters dry in plastic covers.",
    landlord: "Remind tenants to close their windows; the roof garden is getting a good drink.",
    vendor: "Your stall has a big canopy, so people are huddling under it to stay dry.",
  },
  lunar_new_year: {
    barista: "This week there's a seasonal red bean latte (item \"red_bean_latte\").",
    waiter: "The restaurant is busy with family reunion dinners; this week you serve sweet rice-ball soup, tangyuan (item \"tangyuan\"), the Lantern Festival treat. You hung a big 福 sign upside down by the door (it means good fortune has \"arrived\").",
    postal: "You're very busy: lots of people sending cards and parcels home to family for the New Year.",
    landlord: "You put red couplets on the building's front door and you give tenants small red envelopes for luck.",
    banker: "International transfers are busy this week: many students are sending or receiving New Year money from family.",
    clerk: "There's a small display of red clothes, a lucky colour for the New Year.",
    tourist: "You're going to watch the lion dance in the park this evening.",
  },
  thanksgiving: {
    barista: "This week there's pumpkin pie (item \"pumpkin_pie\") and hot apple cider (item \"apple_cider\"). The café closes at noon on Thursday.",
    waiter: "The restaurant is closed on Thanksgiving Thursday; you're cooking for a big family dinner, and you're curious what holidays the customer has at home.",
    clerk: "A \"Black Friday\" sale is coming on Friday, the day after Thanksgiving; people are already asking about it.",
    tourist: "You're waiting for a bus to the train station to visit your family for the holiday.",
    landlord: "You're organising a \"Friendsgiving\" potluck in the lobby on Thursday evening for tenants who can't go home; everyone brings a dish. Invite them if it fits.",
    postal: "It's one of the busiest weeks: people sending holiday cards; the post office is closed on Thursday.",
    banker: "The bank is closed on Thursday for the holiday.",
  },
};

/** The part of a character's system prompt about what's going on in town. */
export function eventPromptBlock(npcId, events = eventsNow()) {
  if (!events.length) return "";
  const lines = events.map(id => `- ${GENERAL[id]}${SPECIFIC[id]?.[npcId] ? ` ${SPECIFIC[id][npcId]}` : ""}`);
  return `# What's going on in town right now (background: weave it in lightly, never let it take over the player's goal)\n${lines.join("\n")}`;
}

/** For the culture-tip prompt: a short line naming the events. */
export function eventsLine(events = eventsNow()) {
  return events.length ? `Right now in town: ${events.map(id => EVENTS[id].name.en).join(", ")}.` : "";
}
