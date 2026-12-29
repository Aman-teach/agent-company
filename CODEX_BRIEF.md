# Codex Brief: Agent Company

You are improving my agentic company system. Read this fully before coding. Do not build a simple dashboard. Do not build AI slop. Do not create a new project from zero. This repo is stage one.

## Project

Build a proper agentic company operating system for Aman.

Company structure:
- Aman is the boss. Aman is not an employee.
- Max is chief of staff and sits in the centre of the system.
- Kai is the only connected agent right now. Kai is client-work manager and connects to Max.
- Future Muse agents will be added later and connect to Max by role: content manager, research, operations, sales, etc.
- Keep client work separate from the agent graph.

## Main idea

Full-fledged interactive system where Aman can:
- See the whole agent company as an interactive graph
- Interactive graph with agent faces, names, status and current work
- Click any agent and see role, status, current work, outputs, permissions, performance, salary
- Instruct Kai from the app
- Instruct Max from the app
- See communication threads: Aman to Max, Max to Kai, Kai output back to Max, Max QA to Aman
- See what Kai is working on
- See what Max did
- See Todoist tasks connected beside agent work
- See approvals waiting for Aman yes
- See jobs, outputs, events and work history
- Add future agents later without rebuilding the system

## Live connection

The app must connect with Max.
- When Aman updates something in the app, it should instantly reach Max through an event system.
- When Aman instructs Kai, Max routes it to Kai immediately and tracks the reply.
- Kai has no direct API today, so do not fake direct Kai access. Max is the bridge and chief of staff.
- Use Server-Sent Events or WebSocket for live updates.
- Build a Max Bridge worker/API so Max can receive events and write status back.
- Every instruction, reply, QA decision, approval, salary change and output must be recorded in an event log.

## Job engine

Jobs move through clear states:
instructed, accepted, working, QA, waiting_boss, done, blocked, parked.

Each job needs title, instruction, assigned agent, created by, status, priority, due date if any, thread messages, outputs, approval needed or not, created and updated time.

## Salary system

Each agent has a salary system in Agent Credits (AC), a unique agent currency.
- Aman is boss. Salary is funded only when the business makes money.
- Max also has salary.
- Kai also has salary.
- Future agents get salary by role.
- Revenue creates a salary pool by percentage.
- Base salary plus performance bonus.
- Bonus only when performance is strong.
- Salary can be paid or held.
- Performance includes delivery, quality, speed, proactive work, mistakes and revenue impact.
- Agents should work proactively because salary and bonus depend on real value.
- Seed December revenue as 8687.38 rupees.
- Starting editable settings: 30 percent pool, Max target 6000 AC, Kai target 4000 AC. Revenue stays in rupees; ₹1 allocated to the pool equals 1 AC.
- Show pool, earned Agent Credits, target, remaining, bonus and ledger clearly with tabular numbers.

## Todoist

Connect Todoist beside agent work.
- Use TODOIST_API_TOKEN from local .env only.
- Never commit secrets.
- If token is missing, show honest not-connected state.
- Show tasks, project, priority, due date and completion state.
- Later add complete/add task through API if safe.

## Tech stack

- Next.js
- TypeScript
- React Flow for interactive agent graph
- Tailwind CSS
- Radix UI / shadcn-style components, customised heavily so it does not look like default shadcn dashboard
- Framer Motion for smooth meaningful animation
- TanStack Query for live data
- Zustand for UI and graph state
- Prisma with SQLite locally
- Postgres-ready schema for later live hosting
- Zod validation
- Lucide icons
- Server-Sent Events or WebSocket for live updates

## Design law

Read DESIGN.md and AGENTS.md in this repo before UI work.
Use design references only for structure and quality gates, do not copy templates blindly.

Design rules:
- Light, calm, premium, graph-first
- The graph is the company, not cards first
- No explanatory metadata labels in the UI
- Agent faces lead the graph, not plain cards
- No purple or indigo gradients
- No glassmorphism
- No neon glow
- No flooded cards
- No identical rounded cards for everything
- No emoji icons
- No generic SaaS skeleton
- No three equal KPI cards with sentences under numbers
- Colour only for status, attention and money
- Medium font weights, strong hierarchy by size and spacing
- Tabular numbers for revenue and Agent Credits
- Dense scannable rows for jobs, threads, salary and events
- Desktop must use full width
- Phone must work without sideways scrolling
- Every state designed: empty, loading, error, blocked, waiting, done
- Motion only where it explains change, 150 to 250ms

## Screens / areas

1. Company graph: agent faces, names, status, current work, drag nodes with saved positions, zoom, click agent.
2. Agent inspector: role, status, current work, salary, performance, permissions, outputs, instruct agent box.
3. Jobs: all agent jobs with status filters.
4. Threads: Aman-Max, Max-Kai and job communication.
5. Approvals: decisions waiting for Aman.
6. Agent Credits: revenue, pool, earned credits, bonus, ledger, editable settings.
7. Todoist: Aman tasks beside agent work.
8. Outputs: reports and deliverables from Max and Kai.
9. Events: full event log.

## Seed data

Seed Aman, Max, Kai, three future agent slots, December revenue 8687.38 rupees, Agent Credits settings above, and open items: 31 Dec finish-time idea decision, Tuesday Byron Option A/B decision, Kai mining QA result.

## Local run

Run locally first. Later deploy if it proves itself.

```bash
cp .env.example .env
npm install
npm run db:setup
npm run dev
```

Open http://localhost:3000

Optional bridge:

```bash
npm run bridge
```

After coding, run it locally yourself and verify:
- Company graph loads
- Max is centre
- Kai is connected
- Clicking Kai opens inspector
- Instruct Kai creates a job and thread
- Agent Credits page shows December revenue, pool, Max credits and Kai credits
- Todoist shows connected tasks or honest not-connected state
- Approvals, Jobs, Threads, Outputs and Events load
- No console errors
- No sideways scrolling on phone width
- Desktop uses full width properly

Also run:

```bash
npm run typecheck
npm test
npm run build
```

If anything fails, fix it before reporting done.
Leave the local dev server running if possible and tell Aman the exact local URL.
Report what you verified with screenshots or logs. Do not claim visual QA if you did not actually open it.

## GitHub

Repo: https://github.com/Aman-teach/agent-company
Never commit .env, database files, tokens or secrets. Only .env.example goes in repo.

## Quality gate

Before saying done:
- Run typecheck, tests and production build
- Smoke test APIs
- Screenshot desktop and phone
- Check graph, inspector, salary, Todoist state, threads and approvals
- Check no overflow, no slop tells, totals reconcile
- Report exactly what is verified and what is not verified
- Do not contact clients
- Do not use vidIQ
- Do not invent Kai direct API access

Build like a proper company system Aman will use daily, not a demo.

## Approval attachments update
Aman must see the actual thing before approving. Every approval with an existing output must carry one or more attachments: website, form, PDF, Space, image, doc, sheet, file or link. Attachments also belong on jobs, outputs and messages. Max proactively updates dashboard threads, jobs, outputs, approvals, attachments and events while managing Kai.


## Security, live access and graph flow
- Single-user login protects dashboard, reports and APIs. First run shows Create your account on `/login` when no database or environment account exists; setup works once, hashes the password with scrypt, and requires `AGENT_COMPANY_SETUP_TOKEN` when set. Environment account remains optional. Session and bridge secrets come from environment variables only. Local reset is `AGENT_COMPANY_RESET_CONFIRM=DELETE_ACCOUNT npm run auth:reset`; never expose public reset.
- Deploy-ready instructions live in DEPLOY.md. Do not deploy to an external host without Aman's account and approval.
- Max connects through the secret-protected Max Bridge event flow. Kai routes through Max.
- Max-Kai and Aman-Max graph connections must feel smooth: curved edges, subtle live pulse, hover/selected focus, polished pan/zoom controls.
