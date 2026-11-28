// Tutorial progress, saved per player. Steps only move forward; skipping finishes it.
// Players who were already playing before the tutorial existed get it marked done, with every button shown.
import { TUTORIAL_STEPS, REVEALS } from "../shared/tutorial.js";
import { getPlayer, updatePlayer } from "./store.js";
import { logEvent } from "./analytics.js";

function current(player) {
  if (player.tutorial) return player.tutorial;
  // decided once, the first time we look, and saved (so getting a drink later doesn't count as "veteran")
  const veteran = (player.history || []).length || (player.items || []).length || (player.inventory || []).length || player.coins > 0;
  const fresh = veteran
    ? { step: TUTORIAL_STEPS.length, done: true, skipped: false, revealed: [...REVEALS] }
    : { step: 0, done: false, skipped: false, revealed: [] };
  updatePlayer(player.id, { tutorial: fresh });
  return fresh;
}

/** What the browser sees. */
export function tutorialState(player) {
  const s = current(player);
  // Once the tutorial is over (finished or skipped), every main button is always shown; during it they
  // appear one at a time. (Older saves that finished it with some buttons still hidden get them all too.)
  return { step: s.step, done: s.done, revealed: s.done ? [...REVEALS] : s.revealed };
}

/** { step } moves to a later step, { skip } or { done } finishes, { reveal } shows a HUD button. */
export function updateTutorial(playerId, { step, skip, done, reveal } = {}) {
  const player = getPlayer(playerId);
  if (!player) return null;
  const s = { ...current(player), revealed: [...current(player).revealed] };
  if (typeof step === "string") {
    const i = TUTORIAL_STEPS.indexOf(step);
    if (i > s.step && !s.done) {
      s.step = i;
      logEvent(playerId, "tutorial_step", { step });
    }
  }
  if ((skip || done) && !s.done) {
    s.done = true;
    s.skipped = Boolean(skip);
    // Skipping shows every button at once (the player chose to find their own way).
    if (skip) s.revealed = [...REVEALS];
    logEvent(playerId, skip ? "tutorial_skip" : "tutorial_done", { step: TUTORIAL_STEPS[s.step] || "end" });
  }
  if (REVEALS.includes(reveal) && !s.revealed.includes(reveal)) s.revealed.push(reveal);
  updatePlayer(playerId, { tutorial: s });
  return tutorialState(getPlayer(playerId));
}
