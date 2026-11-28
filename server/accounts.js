// Simple accounts: a username and a password (no email). Passwords are stored as scrypt hashes with
// a random salt; a login gives the browser a random session token, of which only a SHA-256 hash is
// stored. Players who started before accounts existed can "claim" their player with a username.
import crypto from "node:crypto";
import { promisify } from "node:util";
import { db } from "./db.js";

const scrypt = promisify(crypto.scrypt);
const USERNAME = /^[\p{L}\p{N}_.-]{3,20}$/u;
const MIN_PASSWORD = 6;
const SESSION_DAYS = 90;
const MAX_FAILURES = 8;               // wrong passwords per username (or connection) …
const FAILURE_WINDOW_MS = 10 * 60_000; // … per 10 minutes

const norm = u => String(u || "").trim().normalize("NFKC").toLowerCase();
const sha = s => crypto.createHash("sha256").update(s).digest("hex");

export function checkCredentials(username, password) {
  if (!USERNAME.test(String(username || "").trim())) return "username";
  if (String(password || "").length < MIN_PASSWORD || String(password).length > 200) return "password";
  return null;
}

async function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = (await scrypt(String(password), salt, 64)).toString("hex");
  return { hash, salt };
}

function newSession(playerId) {
  const token = crypto.randomBytes(32).toString("hex");
  const now = Date.now();
  db.prepare("INSERT INTO sessions (token_hash, player_id, created_at, last_used) VALUES (?, ?, ?, ?)").run(sha(token), playerId, now, now);
  return token;
}

export const usernameTaken = username => Boolean(db.prepare("SELECT 1 FROM accounts WHERE username = ?").get(norm(username)));
export const hasAccount = playerId => Boolean(db.prepare("SELECT 1 FROM accounts WHERE player_id = ?").get(playerId));
export const usernameOf = playerId => db.prepare("SELECT username FROM accounts WHERE player_id = ?").get(playerId)?.username || null;

/** Create an account for a player id (a new player, or claiming an existing one). Returns { token } or { error }. */
export async function createAccount(playerId, username, password) {
  const bad = checkCredentials(username, password);
  if (bad) return { error: bad };
  if (hasAccount(playerId)) return { error: "has account" };
  if (usernameTaken(username)) return { error: "taken" };
  const { hash, salt } = await hashPassword(password);
  try {
    db.prepare("INSERT INTO accounts (username, player_id, hash, salt, created_at) VALUES (?, ?, ?, ?, ?)")
      .run(norm(username), playerId, hash, salt, Date.now());
  } catch {
    return { error: "taken" }; // someone took it a moment ago
  }
  return { token: newSession(playerId) };
}

// Wrong passwords, per username and per connection, to slow down guessing.
const failures = new Map();
const tooMany = key => (failures.get(key) || []).filter(t => Date.now() - t < FAILURE_WINDOW_MS).length >= MAX_FAILURES;
const fail = key => failures.set(key, [...(failures.get(key) || []).filter(t => Date.now() - t < FAILURE_WINDOW_MS), Date.now()]);

/** Log in. Returns { token, playerId } or { error }. */
export async function login(username, password, connectionKey = "") {
  const u = norm(username);
  if (tooMany(`u:${u}`) || tooMany(`c:${connectionKey}`)) return { error: "too many" };
  const row = db.prepare("SELECT player_id, hash, salt FROM accounts WHERE username = ?").get(u);
  // Hash even when the user doesn't exist, so timing doesn't reveal which usernames exist.
  const { hash } = await hashPassword(String(password || ""), row?.salt || "0".repeat(32));
  const ok = row && crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(row.hash, "hex"));
  if (!ok) {
    fail(`u:${u}`); fail(`c:${connectionKey}`);
    return { error: "wrong" };
  }
  return { token: newSession(row.player_id), playerId: row.player_id };
}

/** A saved session token → player id (or null). */
export function resume(token) {
  if (typeof token !== "string" || token.length !== 64) return null;
  const row = db.prepare("SELECT player_id, last_used FROM sessions WHERE token_hash = ?").get(sha(token));
  if (!row) return null;
  if (Date.now() - row.last_used > SESSION_DAYS * 86_400_000) {
    db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(sha(token));
    return null;
  }
  db.prepare("UPDATE sessions SET last_used = ? WHERE token_hash = ?").run(Date.now(), sha(token));
  return row.player_id;
}

export function logout(token) {
  if (typeof token === "string") db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(sha(token));
}
