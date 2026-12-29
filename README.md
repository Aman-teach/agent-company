# Agent Company

Aman's agentic company operating system. Aman is boss, Max is chief of staff in the centre, Kai is the connected client-work manager, future agents connect to Max. Byron stays outside the team as a client.

## Run locally
```bash
cp .env.example .env
npm install
npm run db:setup
npm run dev
```
Open http://localhost:3000. You will be redirected to `/login`. On first run, `/login` shows **Create your account**: enter your username or email, password and confirm password, then enter the dashboard. There is no default password.

`npm run db:setup` creates local `.env` secrets if they are missing or still placeholders. An environment account (`AGENT_COMPANY_USERNAME` plus `AGENT_COMPANY_PASSWORD_HASH`) is optional and disables first-run setup when configured. Plain `AGENT_COMPANY_PASSWORD` works only as a local fallback and is ignored in production.

Forgot the local password? Delete only the saved account, then create it again on `/login`:

```bash
AGENT_COMPANY_RESET_CONFIRM=DELETE_ACCOUNT npm run auth:reset
```

## Optional Todoist
Put `TODOIST_API_TOKEN` in local `.env`, restart dev server. Token never goes to GitHub.

## Max Bridge
```bash
npm run bridge
```
The bridge polls `/api/bridge/events` and prints new company events. Set `MAX_BRIDGE_SECRET` in the app environment and bridge shell. The bridge sends it as a Bearer token; without it, bridge routes return 401. Live UI updates use Server-Sent Events at `/api/events/stream`.

## Verify
```bash
npm run typecheck
npm test
npm run build
```

## Structure
- `app/` Next.js UI and API routes
- `components/` graph, inspector, panels
- `lib/` salary engine, validation, Prisma client, event bus
- `prisma/` SQLite schema and seed, Postgres-ready model design
- `scripts/max-bridge.mjs` local Max Bridge worker
- `DESIGN.md` design law, `AGENTS.md` company rules


Salary uses Agent Credits (AC). Business revenue is recorded in rupees; ₹1 allocated to the pool equals 1 AC.

## Live deployment and Max connection
See [DEPLOY.md](DEPLOY.md) for Vercel/Railway/Render, Postgres, HTTPS, required secrets, backups and the Max Bridge flow. Production is not deployed from this repo automatically.
