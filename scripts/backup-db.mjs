// Make a consistent copy of the game database while the server keeps running.
// Usage: npm run backup            → backups/lingua-YYYY-MM-DD-HHMM.db
//        node scripts/backup-db.mjs some/where/copy.db
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import path from "node:path";
import "dotenv/config";

const source = process.env.DB_FILE || fileURLToPath(new URL("../data/lingua.db", import.meta.url));
const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "").replace(/^(\d{8})(\d{4})$/, "$1-$2");
const target = process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "backups", `lingua-${stamp}.db`);
if (!fs.existsSync(source)) { console.error(`No database at ${source}`); process.exit(1); }
fs.mkdirSync(path.dirname(target), { recursive: true });
if (fs.existsSync(target)) { console.error(`${target} already exists`); process.exit(1); }
const db = new DatabaseSync(source);
db.exec(`VACUUM INTO '${target.replace(/'/g, "''")}'`); // a clean, consistent snapshot
db.close();
console.log(`Backed up ${source} → ${target}`);
