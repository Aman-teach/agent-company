# Agent Company

Aman's agentic company operating system. Aman is boss, Max is chief of staff in the centre, Kai is the connected client-work manager, future agents connect to Max. Byron stays outside the team as a client.

## Run locally
```bash
cp .env.example .env
npm install
npm run db:setup
npm run dev
```
Open http://localhost:3000

## Optional Todoist
Put `TODOIST_API_TOKEN` in local `.env`, restart dev server. Token never goes to GitHub.

## Max Bridge
```bash
npm run bridge
```
The bridge polls `/api/bridge/events` and prints new company events. Set the same `MAX_BRIDGE_TOKEN` in `.env` for the app and bridge shell. Live UI updates use Server-Sent Events at `/api/events/stream`.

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
