// What the town's four characters look like (used in town and in the conversation scenes).
import { avatarSpec } from "./avatar.js";
import { CHARACTERS } from "/shared/places.js";
import { fanSignMember } from "/shared/kpop.js";

// The town's characters: a fixed look and outfit each (hex colours allowed for NPC-only clothes),
// from places/<id>.js → characters[].look.
const NPC_LOOKS = Object.fromEntries(CHARACTERS.filter(c => c.look).map(c => [c.id, c.look]));
export function npcSpec(id) {
  // the fan-sign table: today's STARMILK member
  const d = id === "fansign" ? (({ look, outfit }) => ({ look, outfit }))(fanSignMember()) : NPC_LOOKS[id];
  const spec = avatarSpec(d?.look, d?.outfit);
  if (d?.apron) spec.apron = d.apron;
  if (d?.hat) spec.parts.hat = d.hat;
  return spec;
}
