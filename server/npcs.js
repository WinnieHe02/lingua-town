// NPC personas. Each NPC always speaks the CURRENT PLAYER'S target language, so the persona is
// written once (in English, for the model) with per-language details (names, prices, menu items)
// where it matters. The personas live with their place: places/<id>.js → characters[].persona.
//
// reference: something the player can look at in the chat panel (menu, price list, timetable),
// shown in their target language and also given to the model.
import { CHARACTERS } from "../shared/places.js";

export const NPC_PERSONAS = Object.fromEntries(CHARACTERS.filter(c => c.persona).map(c => [c.id, c.persona]));
