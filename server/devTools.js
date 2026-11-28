// Test-only socket events, for checking places by hand and for the AI playtester (scripts/playtest.mjs).
// Only with DEV_TOOLS=1, and only for a browser or script on this computer: never through a tunnel or
// proxy (server/index.js checks that before calling this). Never set DEV_TOOLS on a shared server.
import { getPlayer, updatePlayer } from "./store.js";
import { moveTo } from "./multiplayer.js";
import { publicState, assignForTesting } from "./tasks.js";
import { apiUsage } from "./npcBrain.js";
import { putBack } from "./kmart.js";

export function registerDevTools(socket, withPlayer) {
  // jump somewhere on the map
  socket.on("dev:goto", withPlayer((playerId, { x, y } = {}) => moveTo(socket.id, Number(x), Number(y), "dev") || { error: "offline" }));
  // top up coins
  socket.on("dev:coins", withPlayer((playerId, { n = 20 } = {}) => { updatePlayer(playerId, { coins: (getPlayer(playerId).coins || 0) + Number(n) }); return { state: publicState(playerId) }; }));
  // 100-yen coins for the gacha machines, and today's pulls back to zero
  socket.on("dev:yen100", withPlayer((playerId, { n = 30 } = {}) => { updatePlayer(playerId, { yen100: Number(n), pulls: null }); return { state: publicState(playerId) }; }));
  // as if they'd never used the ramen ticket machine
  socket.on("dev:freshRamen", withPlayer(playerId => { updatePlayer(playerId, { mealTicketsBought: 0, mealTickets: [] }); return { state: publicState(playerId) }; }));
  // a settled player: tutorial done, First Week finished, adult, interests asked, some coins
  socket.on("dev:playtest", withPlayer((playerId, { coins = 60 } = {}) => {
    updatePlayer(playerId, {
      tutorial: { step: 0, done: true, revealed: [] }, firstWeek: { status: "done", step: 99 },
      adult: true, interestsAsked: true, coins: Number(coins),
    });
    return { state: publicState(playerId) };
  }));
  // exactly this task now (tickets, basket and coins reset so every task starts the same way)
  socket.on("dev:assign", withPlayer((playerId, { templateId, coins = 60 } = {}) => {
    updatePlayer(playerId, { mealTickets: [], coins: Number(coins) });
    putBack(playerId); // (an empty basket at Dalbit 24)
    const inst = assignForTesting(playerId, String(templateId || ""));
    return inst ? { task: inst, state: publicState(playerId) } : { error: "unknown task" };
  }));
  // the model calls this server has made (for the cost estimate)
  socket.on("dev:usage", withPlayer(() => ({ usage: { ...apiUsage } })));
}
