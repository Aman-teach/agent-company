# Deploy Agent Company

Agent Company is deploy-ready, but production needs Aman's hosting account, database and secrets. Do not deploy with local SQLite or plain-text passwords.

## Recommended shape

- App: Vercel, Railway or Render running the Next.js app over HTTPS.
- Database: managed Postgres such as Neon, Supabase Postgres, Railway Postgres or Render Postgres.
- Domain: private subdomain with HTTPS enforced by the host.
- Backups: enable the database provider's automated backups and test one restore.
- Access: the built-in single-user login protects the dashboard, reports and APIs. Keep the repository private as a second layer.

## Database switch

Local development stays on SQLite. Before production:

1. Create the Postgres database.
2. In `prisma/schema.prisma`, change the datasource provider from `sqlite` to `postgresql`.
3. Set `DATABASE_URL` to the provider's pooled Postgres URL in the host secret store.
4. Run `npx prisma db push` once against production, then `npm run db:seed`.
5. Commit the provider change only when production becomes the main database, or keep a separate deployment branch. The models use portable scalar fields and relations, so no model redesign is expected.

For a small always-on deployment, Railway or Render can keep app and Postgres together. Vercel plus Neon is also a clean fit. SQLite on Vercel is not suitable because the filesystem is ephemeral.

## Required environment variables

Set these in the host secret store, never in GitHub:

```text
DATABASE_URL=postgresql://...
AGENT_COMPANY_SESSION_SECRET=<at least 32 random characters>
MAX_BRIDGE_SECRET=<different secret, at least 32 random characters>
AGENT_COMPANY_SETUP_TOKEN=<recommended, at least 32 random characters>
TODOIST_API_TOKEN=<optional>
NEXT_PUBLIC_APP_NAME=Agent Company
```

First-run account setup happens on `/login` when no database account and no environment account exist. Set `AGENT_COMPANY_SETUP_TOKEN` before public deploy so only Aman can complete that one-time setup; the login page asks for it only during setup. If the token is not set, first setup is still allowed only once, so create the account immediately after deploy.

Optional environment account instead of database account:

```text
AGENT_COMPANY_USERNAME=aman
AGENT_COMPANY_PASSWORD_HASH=scrypt$32768$8$1$...
```

Generate that hash locally without putting the password in shell history:

```bash
printf '%s' 'your-long-password' | npm run auth:hash
```

`AGENT_COMPANY_PASSWORD` is a local-only fallback and is ignored in production. Production sessions fail closed if a 32+ character session secret is missing.

## Deploy steps

1. Push `main` to the private GitHub repo.
2. Create the app in Vercel, Railway or Render from that repo.
3. Add the environment variables above.
4. Use build command `npm run build` and start command `npm run start` where the host asks.
5. Attach the domain and confirm HTTPS.
6. Open `/api/health`; it should return only `{ "ok": true, "service": "agent-company" }`.
7. Open `/`; it should redirect to `/login`.
8. Open `/login`, create the account with the setup token if configured, confirm the graph loads, then log out, sign in again, and confirm `/api/state` returns 401 while logged out.
9. Rotate `MAX_BRIDGE_SECRET` if it was ever shared in chat or logs.

## How Max connects

```text
Aman updates dashboard
  -> job/message/approval/output/event is saved
  -> Max Bridge polls GET /api/bridge/events with Authorization: Bearer MAX_BRIDGE_SECRET
  -> Max receives the instruction or decision
  -> Max routes Kai work through the existing Muse connection
  -> Kai replies to Max
  -> Max QA-checks and writes status, thread, output and approval attachment back
  -> dashboard updates live through Server-Sent Events
```

Run the bridge where Max's worker runs:

```bash
AGENT_COMPANY_URL=https://your-domain.example MAX_BRIDGE_SECRET=... npm run bridge
```

The bridge secret is separate from Aman's login. The bridge can read company events and post bridge events; it does not give browser access to the dashboard. Kai has no direct API today, so Kai still routes through Max. Do not fake direct Kai access.

## Security notes

- Session cookie: signed, httpOnly, SameSite=Lax, Secure in production, 12-hour expiry.
- Password: scrypt hash, timing-safe verification, login rate limiting.
- Mutations: same-origin check plus SameSite cookie.
- Headers: CSP, frame denial, nosniff, no-referrer, permissions policy, HSTS.
- Public routes: only `/login`, auth status/login/setup APIs and minimal `/api/health`. Setup works only before the first account exists and requires `AGENT_COMPANY_SETUP_TOKEN` when set. Bridge routes require the bridge secret.
- No system is literally foolproof. Keep the host account protected with MFA, use a long unique password, keep secrets out of chat, and rotate secrets after any suspected leak.


## Local account reset

There is no public password reset. On a trusted local machine only:

```bash
AGENT_COMPANY_RESET_CONFIRM=DELETE_ACCOUNT npm run auth:reset
```

This deletes the saved database account only. Company data stays. Open `/login` and create the account again.
