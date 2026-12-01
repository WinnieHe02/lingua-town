// The database: one SQLite file (Node's built-in node:sqlite, no extra packages).
// Everything else talks to it through store.js (players, town), accounts.js, analytics.js
// and research.js, so the storage could be swapped later without touching game code.
//
// Tables:
//   players   one row per player; the game state is a JSON document (cached in memory by store.js)
//   kv        small town-wide values (today's shared goal)
//   accounts  username → player, with a scrypt password hash
//   sessions  login tokens (only their SHA-256 hash is stored)
//   events    analytics: what happened when (no chat content)
//   surveys   research confidence survey answers
//   reports   player reports
import { DatabaseSync } from "node:sqlite";
import { logError } from "./safeLog.js";
import fs from "node:fs";
import path from "node:path";
import { config } from "./config.js";

if (config.dbFile !== ":memory:") fs.mkdirSync(path.dirname(config.dbFile), { recursive: true });
export const db = new DatabaseSync(config.dbFile);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA busy_timeout = 3000;
  CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at INTEGER);
  CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS accounts (
    username TEXT PRIMARY KEY, player_id TEXT NOT NULL UNIQUE, hash TEXT NOT NULL, salt TEXT NOT NULL, created_at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY, player_id TEXT NOT NULL, created_at INTEGER NOT NULL, last_used INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, player_id TEXT, type TEXT NOT NULL, data TEXT);
  CREATE INDEX IF NOT EXISTS events_player ON events (player_id, at);
  CREATE INDEX IF NOT EXISTS events_type ON events (type, at);
  CREATE TABLE IF NOT EXISTS surveys (
    id INTEGER PRIMARY KEY AUTOINCREMENT, player_id TEXT NOT NULL, wave INTEGER NOT NULL,
    q1 INTEGER NOT NULL, q2 INTEGER NOT NULL, q3 INTEGER NOT NULL, at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS reports (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, data TEXT NOT NULL);
`);

/** Run several writes as one transaction. */
export function transaction(fn) {
  db.exec("BEGIN");
  try {
    const out = fn();
    db.exec("COMMIT");
    return out;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

// One-time import from the old JSON file (data/db.json) the first time the database is empty.
const empty = db.prepare("SELECT COUNT(*) AS n FROM players").get().n === 0;
if (empty && config.legacyJsonFile && fs.existsSync(config.legacyJsonFile)) {
  try {
    const old = JSON.parse(fs.readFileSync(config.legacyJsonFile, "utf8"));
    const insert = db.prepare("INSERT OR REPLACE INTO players (id, data, updated_at) VALUES (?, ?, ?)");
    transaction(() => {
      for (const p of Object.values(old.players || {})) insert.run(p.id, JSON.stringify(p), Date.now());
      if (old.town) db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES ('town', ?)").run(JSON.stringify(old.town));
    });
    fs.renameSync(config.legacyJsonFile, `${config.legacyJsonFile}.migrated`);
    console.log(`[db] imported ${Object.keys(old.players || {}).length} players from ${path.basename(config.legacyJsonFile)}`);
  } catch (err) {
    logError("[db] could not import the old JSON data:", err);
  }
}
