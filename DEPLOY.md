# Deploying Lingua Town

Lingua Town is **one Node.js process** that serves the game, the real-time connection (Socket.IO) and the admin page,
and keeps everything in **one SQLite file**. A deployment therefore needs three things:

1. **Node.js 22.13 or newer** (for the built-in `node:sqlite`; no database server to install).
2. **A disk that survives restarts** for the database file (`DB_FILE`).
3. **Exactly one instance.** Who is online, conversations in progress and co-op sessions live in memory, so don't
   scale to several instances or use "zero-downtime" deploys that run two copies at once.

## Settings

Set these as environment variables on the hosting platform (locally they live in `.env`; see `.env.example`).

| Variable | Needed? | Example | Notes |
|---|---|---|---|
| `ANTHROPIC_API_KEY` | yes | `sk-ant-…` | Only the server uses it; it never reaches the browser. |
| `ADMIN_PASSWORD` | recommended | a long random phrase | Turns on `/admin`. Any username, this password. |
| `DB_FILE` | yes (on hosts) | `/var/data/lingua.db` | Must be on the persistent disk / volume. |
| `NPC_CALLS_PER_MINUTE` | optional | `20` | Per-player limit on AI calls (protects your budget). |
| `TOWN_GOAL` | optional | `10` | Tasks per day for the evening market; lower it for a small class. |
| `NPC_MODEL`, `NPC_EFFORT` | optional | `claude-haiku-5-5`, `low` | |
| `PORT` | no | | Hosting platforms set it for you. |

The health check URL is `/healthz` (answers `ok`).

## Render

**Quickest:** the repository has a blueprint, `render.yaml` (a free web service with a health check; free instances have no disk, so players' data is wiped on every restart or redeploy, and the comments in the file say how to switch to Starter with a disk). On Render: **New → Blueprint** → pick the repository; Render asks you for `ANTHROPIC_API_KEY` and `ADMIN_PASSWORD` (they're never stored in the repository). Or set it up by hand:

1. Push the project to a GitHub repository. `.env`, `node_modules/`, `data/*.db` and `backups/` are git-ignored, so
   your key and players' data stay on your computer.
2. On https://render.com: **New → Web Service** → pick the repository.
   - Runtime: Node · Build command: `npm install` · Start command: `npm start`
   - Instance type: **Starter** or above (free instances can't have a disk and sleep after 15 minutes).
3. **Disks → Add disk**: mount path `/var/data`, 1 GB is plenty.
4. **Environment**: add `ANTHROPIC_API_KEY`, `ADMIN_PASSWORD` and `DB_FILE=/var/data/lingua.db`.
5. **Settings → Health check path**: `/healthz`.
6. Deploy, then open `https://<your-app>.onrender.com`. Check `https://<your-app>.onrender.com/admin`.

Render stops the old instance before starting the new one when a disk is attached, which is what Lingua Town needs.

## Railway

1. **New Project → Deploy from GitHub repo**; Railway detects Node and runs `npm start`.
2. Add a **Volume** to the service, mounted at `/data`.
3. **Variables**: `ANTHROPIC_API_KEY`, `ADMIN_PASSWORD`, `DB_FILE=/data/lingua.db`.
4. **Settings → Networking → Generate Domain** for a public `https://…up.railway.app` address.
5. Keep **Replicas = 1**.

## Your own server (a small VPS)

```bash
# once
git clone <your repo> lingua-town && cd lingua-town
npm install --omit=dev
cp .env.example .env    # then fill in ANTHROPIC_API_KEY, ADMIN_PASSWORD, DB_FILE
```

Run it as a service so it restarts on crashes and reboots, e.g. with systemd (`/etc/systemd/system/lingua.service`):

```ini
[Unit]
Description=Lingua Town
After=network.target

[Service]
WorkingDirectory=/home/lingua/lingua-town
ExecStart=/usr/bin/node server/index.js
Restart=always
User=lingua

[Install]
WantedBy=multi-user.target
```

Put HTTPS in front of it, e.g. with Caddy (it gets certificates automatically and passes WebSockets through):

```
lingua.example.org {
  reverse_proxy localhost:3000
}
```

## Moving existing players

On the first start with an empty database, the server imports `data/db.json` (the old save file) and renames it to
`db.json.migrated`. To move a running town to a host, copy a backup of the database to the host's disk at the path
in `DB_FILE` before the first start.

## Backups

```bash
npm run backup                     # → backups/lingua-YYYYMMDD-HHMM.db (safe while the server is running)
node scripts/backup-db.mjs /path/to/copy.db
```

On a host, run it from the platform's shell (or a cron job) and download the file. To restore: stop the server,
put the backup at `DB_FILE`, start the server.

## Before you share the link: a checklist

- [ ] **Spend limit**: set a monthly limit for the API key in the Anthropic Console. Anyone with the link can talk to
      the AI characters; `NPC_CALLS_PER_MINUTE` limits each player, not the total.
- [ ] **Admin password** set, and `/admin` asks for it.
- [ ] **Persistence**: sign up, restart/redeploy, log in again: your player is still there.
- [ ] **HTTPS** (all the platforms above do it for you); passwords are sent at login, so never run it publicly on
      plain `http://`.
- [ ] **Research**: if you'll use the data, make sure your consent text matches what your course / IRB approved
      (the wording is in `public/js/i18n.js`, keys `rsText`, `sv_q1`–`sv_q3`). Exports on `/admin` only include
      players who consented and said they're 18+, and never include chat.
- [ ] **Moderation**: someone checks the reports on `/admin` regularly. Reports include the recent chat lines between
      the two players; blocking is immediate and on the server.
- [ ] **Take it down** (or remove the API key) when the course ends.

## What runs where

- **Browser**: Phaser game and HTML panels from `public/`; it stores only the profile and a login token.
- **Server** (`server/`): game rules, AI calls, validation of everything that matters (coins, items, rentals,
  relationships, rewards), accounts, analytics.
- **Database** (`DB_FILE`): players (game state as JSON), accounts (scrypt password hashes), login sessions (token
  hashes), analytics events, survey answers, reports, the town's daily goal.
