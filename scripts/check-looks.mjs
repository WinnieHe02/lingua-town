// Checks every character's look (places/*.js → characters[].look, and STARMILK in shared/kpop.js): each
// piece of clothing must exist in shared/items.js in that colour, and the skin, hair and hat must be ones
// public/js/avatar.js can draw. An unknown piece used to be left out, so a character could appear without
// a top (Mika, the anime store clerk). Run: node scripts/check-looks.mjs
import { ITEMS, SKINS, HAIR_COLORS, HAIRS, SLOTS } from "../shared/items.js";
import { CHARACTERS } from "../shared/places.js";
import { MEMBERS } from "../shared/kpop.js";

const NPC_HATS = ["chef", "beret", "bandana"]; // drawn by avatar.js for characters only
const problems = [];
const who = [
  ...CHARACTERS.filter(c => c.look).map(c => ({ name: `${c.person?.en || c.id} (${c.id}, ${c.scene})`, look: c.look.look, outfit: c.look.outfit, hat: c.look.hat })),
  ...MEMBERS.map(m => ({ name: `${m.name.en} (STARMILK)`, look: m.look, outfit: m.outfit })),
];
for (const c of who) {
  const l = c.look || {};
  if (!SKINS[l.skin]) problems.push(`${c.name}: skin "${l.skin}" isn't a skin`);
  if (!HAIRS.includes(l.hair)) problems.push(`${c.name}: hair "${l.hair}" isn't a hair style`);
  if (!HAIR_COLORS[l.hairColor] && !/^#[0-9a-f]{6}$/i.test(l.hairColor || "")) problems.push(`${c.name}: hair colour "${l.hairColor}" isn't a colour`);
  for (const [slot, e] of Object.entries(c.outfit || {})) {
    const item = ITEMS.find(i => i.id === e.itemId);
    if (!SLOTS.includes(slot)) problems.push(`${c.name}: "${slot}" isn't a slot`);
    else if (!item) problems.push(`${c.name}: ${slot} "${e.itemId}" isn't an item`);
    else if (item.slot !== slot) problems.push(`${c.name}: "${e.itemId}" goes in ${item.slot}, not ${slot}`);
    else if (!item.colors[e.color]) problems.push(`${c.name}: ${e.itemId} doesn't come in "${e.color}" (it comes in ${Object.keys(item.colors).join(", ")})`);
  }
  if (c.hat && !NPC_HATS.includes(c.hat.id) && !ITEMS.some(i => i.id === c.hat.id && i.slot === "hat")) problems.push(`${c.name}: hat "${c.hat.id}" isn't drawn`);
}
console.log(`${who.length} characters checked`);
console.log(problems.length ? problems.map(p => `✗ ${p}`).join("\n") : "✓ every look is complete");
process.exitCode = problems.length ? 1 : 0;
