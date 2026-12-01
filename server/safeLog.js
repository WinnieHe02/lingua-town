// Safe error logging: never prints API keys, request/response headers or environment variable values.
// Every error the server (or a script) logs goes through describeError(): error type, HTTP status if any, and the
// first line of the message, shortened, with secrets redacted. No stack traces, no headers, no request objects.

// Environment variables whose values must never appear in a log line, even if a library quotes them in a message.
const SECRET_ENV = ["ANTHROPIC_API_KEY", "ADMIN_PASSWORD"];
const MAX_MESSAGE = 200;

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Removes anything that looks like a secret from a piece of text.
export function redact(text) {
  let s = String(text ?? "");
  s = s.replace(/\b(bearer|basic)\s+[^\s"'`,;)}\]]+/gi, "$1 [REDACTED]");
  s = s.replace(/\b(x-api-key|authorization|cookie|set-cookie)\b(["']?\s*[:=]\s*["']?)[^\s"'`,;)}\]]+/gi, "$1$2[REDACTED]");
  s = s.replace(/sk-ant-[^\s"'`,;)}\]]*/gi, "sk-ant-[REDACTED]");
  for (const name of SECRET_ENV) {
    // Each line of the value separately too, in case the value itself spans several lines.
    const raw = process.env[name] || "";
    for (const part of [raw, ...raw.split(/\r?\n/)].map(p => p.trim()).filter(p => p.length >= 6)) {
      s = s.replace(new RegExp(escapeRe(part), "g"), "[REDACTED]");
    }
  }
  return s;
}

// "AuthenticationError 401: invalid x-api-key", "TypeError: Cannot read properties of undefined", …
export function describeError(err) {
  if (err == null) return "unknown error";
  if (typeof err !== "object") return redact(String(err)).split(/\r?\n/)[0].slice(0, MAX_MESSAGE);
  const type = redact(err.constructor?.name && err.constructor.name !== "Object" ? err.constructor.name : err.name || "Error");
  const status = Number.isInteger(err.status) ? ` ${err.status}` : "";
  const firstLine = redact(typeof err.message === "string" ? err.message : "").split(/\r?\n/)[0].trim();
  const message = firstLine.length > MAX_MESSAGE ? firstLine.slice(0, MAX_MESSAGE) + "…" : firstLine;
  return `${type}${status}${message ? `: ${message}` : ""}`;
}

export function logError(tag, err) {
  console.error(`${tag} ${describeError(err)}`);
}

// A last line of defence: crashes and unhandled promise rejections are logged the same safe way instead of
// Node's default, which prints the whole error object (including any request headers a library attached).
let installed = false;
export function installCrashLogging(tag = "[server]") {
  if (installed) return;
  installed = true;
  process.on("unhandledRejection", (reason) => logError(`${tag} unhandled rejection:`, reason));
  process.on("uncaughtException", (err) => { logError(`${tag} crashed:`, err); process.exit(1); });
}

// Reads an API key from the environment: trimmed, and with a warning (never the value) if it looks pasted wrong.
export function readApiKey(name = "ANTHROPIC_API_KEY") {
  const raw = process.env[name] || "";
  const key = raw.trim();
  if (/[\r\n]/.test(key)) console.warn(`${name} looks malformed (contains extra lines). Paste only the key itself, on one line.`);
  if (key.includes("=")) console.warn(`${name} looks malformed (contains "="). Paste only the key, not "${name}=…".`);
  if (/\s/.test(key.replace(/[\r\n]/g, ""))) console.warn(`${name} looks malformed (contains spaces).`);
  return key;
}
