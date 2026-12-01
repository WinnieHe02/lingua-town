// (fileURLToPath, not URL.pathname: a folder name with a space must stay a space, not "%20")
import { fileURLToPath } from "node:url";
import "dotenv/config";
import { readApiKey } from "./safeLog.js";

export const config = {
  port: Number(process.env.PORT) || 3000,
  // DEV_TOOLS=1: test-only socket events (dev:goto, dev:coins) for checking places by hand. Never set it on a shared server.
  devTools: process.env.DEV_TOOLS === "1",
  // Trimmed; a key pasted with extra lines or "ANTHROPIC_API_KEY=" in front logs a warning (never the value).
  anthropicApiKey: readApiKey("ANTHROPIC_API_KEY"),
  npcModel: process.env.NPC_MODEL || "claude-haiku-5-5",
  // low = fastest replies; raise to "medium" if NPC replies feel too shallow.
  npcEffort: process.env.NPC_EFFORT || "low",
  // Max AI calls per player per minute (protects your API budget when sharing the game).
  npcCallsPerMinute: Number(process.env.NPC_CALLS_PER_MINUTE) || 20,
  // The SQLite database (players, accounts, analytics, surveys, reports). ":memory:" for tests.
  dbFile: process.env.DB_FILE || fileURLToPath(new URL("../data/lingua.db", import.meta.url)),
  // The old JSON save file: imported into the database once, the first time it's empty.
  legacyJsonFile: process.env.DATA_FILE || fileURLToPath(new URL("../data/db.json", import.meta.url)),
  // The admin page (/admin) is only available when this is set.
  adminPassword: process.env.ADMIN_PASSWORD || "",
};
