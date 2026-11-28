// Players and town state. The game reads and changes players in memory (fast, simple), and
// changes are written to SQLite shortly after (batched in one transaction), so nothing is lost
// on a restart. The rest of the server only uses the functions below.
import { cleanLook } from "../shared/items.js";
import { db, transaction } from "./db.js";

const players = new Map();
for (const row of db.prepare("SELECT data FROM players").all()) {
  const p = JSON.parse(row.data);
  players.set(p.id, p);
}

const dirty = new Set();
let saveTimer = null;
const upsertRow = db.prepare("INSERT OR REPLACE INTO players (id, data, updated_at) VALUES (?, ?, ?)");

/** Write every changed player now. */
export function flush() {
  clearTimeout(saveTimer);
  saveTimer = null;
  if (!dirty.size) return;
  const ids = [...dirty];
  dirty.clear();
  const now = Date.now();
  transaction(() => {
    for (const id of ids) {
      const p = players.get(id);
      if (p) upsertRow.run(id, JSON.stringify(p), now);
    }
  });
}

function scheduleSave(id) {
  dirty.add(id);
  if (!saveTimer) saveTimer = setTimeout(flush, 300);
}

// Save before the process stops (Ctrl+C, a hosting platform restarting the app).
for (const sig of ["SIGINT", "SIGTERM"]) process.once(sig, () => { flush(); process.exit(0); });
process.once("beforeExit", flush);

// ---------------------------------------------------------------- town
export function getTown() {
  const row = db.prepare("SELECT value FROM kv WHERE key = 'town'").get();
  return row ? JSON.parse(row.value) : null;
}

export function setTown(town) {
  db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES ('town', ?)").run(JSON.stringify(town));
  return town;
}

// ---------------------------------------------------------------- players
export function allPlayers() {
  return [...players.values()];
}

export function getPlayer(id) {
  return players.get(id) || null;
}

function migrateEquipped(equipped = {}) {
  const { body, ...rest } = equipped;
  return body && !rest.top ? { ...rest, top: body } : rest;
}

// Create or update a player's profile. Game progress fields are only set on creation.
export function upsertPlayer(profile) {
  const existing = players.get(profile.id);
  // A new level or a new language to learn means fresh tasks at the right level.
  const levelChanged = existing && (existing.level !== profile.level || (existing.target && existing.target !== profile.target));
  const player = {
    coins: 0,
    history: [],
    recentScores: [],
    inventory: [],
    equipped: {},
    npcMemory: {},
    createdAt: new Date().toISOString(),
    ...existing,
    look: cleanLook(existing?.look, profile.id),
    // The "body" slot became "top" when trousers, skirts and shoes were added.
    equipped: migrateEquipped(existing?.equipped),
    // Changing your level in the profile resets which task levels are unlocked.
    unlockedLevel: !existing || levelChanged ? profile.level : existing.unlockedLevel ?? profile.level,
    // ...and draws fresh tasks at the new level.
    ...(levelChanged ? { tasks: undefined } : {}),
    day: undefined, days: undefined, // leftovers from the old day-based task system
    id: profile.id,
    name: profile.name,
    native: profile.native,
    target: profile.target,
    level: profile.level,
    color: profile.color,
    updatedAt: new Date().toISOString(),
  };
  players.set(profile.id, player);
  scheduleSave(profile.id);
  return player;
}

export function updatePlayer(id, changes) {
  const player = players.get(id);
  if (!player) return null;
  Object.assign(player, changes);
  scheduleSave(id);
  return player;
}
