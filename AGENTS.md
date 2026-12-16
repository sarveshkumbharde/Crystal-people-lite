# Crystal People (Lite) — implementation guide for Codex

Build and verify a working monthly performance check-in app for one manager and 20 fictional employees. When asked to implement this project, work through the whole brief, including tests and submission documents. Start by inspecting the repository. Preserve existing work, reuse compatible tooling and scaffold missing pieces. Keep this file at the repository root.

## Scope and priorities

The hiring brief requires simple login, manager scoring and written feedback, an employee timeline, persistent Supabase records and at least one useful free AI integration. Implement all of the extensions below as requested, including both Gemini workflows. Prioritize a working review from creation to employee view before polishing the dashboards.

Use one app with two roles. Skip registration, password recovery, payroll, multi-tenancy, chat and automated employment decisions. This is a demo for adult professional evaluators in India using fictional information only. Keep the confidential assignment PDF out of the repository.

## Stack and layout

- Use React with Vite and strict TypeScript in `client/`. Use React Router, Tailwind CSS, Recharts and accessible controls. Use TanStack Query for loading and invalidating server data if helpful.
- Use Node.js, Express and strict TypeScript in `server/`. Separate HTTP handlers, session and role checks, validation, database queries, business logic and Gemini calls. Use Zod for runtime validation.
- Use **Prisma ORM** with Supabase-hosted PostgreSQL. Express must use the generated Prisma Client for all application queries. Keep database credentials and Prisma imports server-side. Use verified TLS for remote connections.
- Use Google's `@google/genai` SDK from Express only. Keep the model configurable. Do not substitute Next.js, Firebase, a paid model or browser-side database writes.
- Prefer npm workspaces and one lockfile in a new repository. Provide cross-platform root scripts for `npm run dev`, `db:generate`, `db:migrate`, `db:deploy`, `db:seed`, `lint`, `typecheck`, `test`, `build` and `start`. Document the supported Node LTS version and include a working `npm ci` setup.
- Proxy /api to Express during Vite development. For production, serve the built React app from Express on one origin. Register API routes and JSON 404s before SPA fallback. Support refreshing deep links and use the host's PORT.

## Environment and access

Commit a documented `server/.env.example` with placeholders. Ensure development, migrations and seed scripts load the same configuration. Ignore local secrets, build output and dependencies.

```dotenv
DATABASE_URL=
DIRECT_URL=
SESSION_SECRET=
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.1-flash-lite
PORT=4000
APP_ORIGIN=http://localhost:5173
```

Use a long random session secret. Never expose credentials through VITE_ variables, logs, exceptions or Git. Validate configuration on startup. Missing Gemini credentials should disable AI with a clear message while reviews remain usable. Do not silently replace Supabase or Gemini with mock results. Use test doubles only in tests. If a service is unavailable, continue independent work and document exactly which live checks remain.

Use a free-tier project. Before a live demo, verify the chosen text model and project limits in [pricing](https://ai.google.dev/gemini-api/docs/pricing) and [AI Studio](https://aistudio.google.com/rate-limit). Obtain a key through [Google AI Studio](https://aistudio.google.com/apikey). Never enable billing or switch to a paid fallback automatically. Follow [Gemini terms](https://ai.google.dev/gemini-api/terms) for audience, region and data use.

## Build the main user journey

1. Show a simple sign-in screen with a manager shortcut and employee selector backed by seeded demo identities. Label this as a public demo with simulated login and synthetic records. Anyone can select a demo identity. Never describe this as production authentication.
2. Express verifies the selected identity against the database and issues an expiring signed HttpOnly cookie with SameSite=Lax and Secure in production. Derive identity and role on the server. Verify origin on mutating requests. Restore the session on refresh. Clear the cookie and all user-specific cached UI data on logout or account switch.
3. Show the manager the current review month and all 20 employees, searchable by name. Include counts for total, completed and pending, status filters, and a month picker. An employee is pending when no review exists for that month. Counts reflect the selected month across the full team.
4. Let the manager create or edit a review. Show the employee and month clearly. Require three independent integer ratings from 1 through 5 for **Output Quality**, **Attendance** and **Teamwork**, plus a trimmed written comment of 1–2,000 characters. Start new ratings unselected. Offer an editable AI feedback draft. Save only on explicit submission. Preserve input on failure and prevent repeated clicks.
5. After a successful save, update the row, counters and affected queries. Editing preloads the prior review and updates the same record. On a duplicate create, show a conflict message and offer to load the existing review. Never overwrite silently.
6. Show employees their own monthly timeline, newest first, with all three scores, average and original manager feedback. Add a month filter, latest summary, accessible trend chart in chronological order and a separate AI coaching panel. Label chart and coaching time ranges explicitly. Do not present missing months as zero. Include a readable table or text equivalent for the chart.
7. Make the layout responsive down to 360px, with keyboard-friendly rating groups, visible focus, labels, sufficient contrast and text status indicators. Provide loading skeletons, empty and error states, retry controls and save confirmations. Avoid decorative charts, placeholder buttons and horizontal page overflow.

## Prisma setup and migration workflow

- Use matching Prisma CLI and Client versions and a compatible PostgreSQL adapter. For a new Prisma 7 project, use `prisma`, `@prisma/client`, `@prisma/adapter-pg` and `pg`. Use the driver only through Prisma. Create one shared Prisma Client per Express process, reuse it across requests and close it on shutdown.
- Put models in `server/prisma/schema.prisma`, versioned migrations in `server/prisma/migrations/` and the repeatable TypeScript seed in `server/prisma/seed.ts`. Configure the CLI and seed command in `server/prisma.config.ts`. Load server environment variables explicitly. Use `DATABASE_URL` for the runtime adapter and `DIRECT_URL` for migration connections. Use Supabase's direct or session-mode connection for migrations, never transaction pooling. Keep migration credentials out of the running web app.
- Run Prisma commands from the server workspace via root scripts. Map `db:generate` to `prisma generate`, `db:migrate` to `prisma migrate dev` on an isolated development database, `db:deploy` to `prisma migrate deploy` and `db:seed` to `prisma db seed`. Generate the client before type checking or building. Run the demo seed explicitly after applying migrations.
- Review generated migrations before applying them. Add PostgreSQL CHECK constraints and access restrictions that Prisma cannot express directly to the migration SQL. Commit these files. Avoid parallel migration histories, manual schema changes in the Supabase dashboard and destructive resets.
- Model `User` and `Review` with distinct named relations for employee and manager, a `Role` enum, `reviewMonth DateTime @db.Date` and `@@unique([employeeId, reviewMonth])`. Map camelCase fields to snake_case database columns. Normalize month values to the first day at UTC midnight.
- Use Prisma `create` for new reviews. Translate a `P2002` violation of the employee/month key into HTTP 409. Use a manager-scoped update for edits. Reserve upserts or duplicate-skipping inserts for the idempotent seed. Use explicit field selections and filter by the authenticated user in the query itself.

## PostgreSQL rules

- Store users with UUID primary key, display name, unique demo login identifier and a checked manager or employee role.
- Store reviews with UUID primary key, employee_id and manager_id foreign keys, review_month DATE fixed to the first of the month, three checked non-null SMALLINT scores, nonblank bounded comment, created_at and updated_at TIMESTAMPTZ. Enforce UNIQUE(employee_id, review_month) in PostgreSQL. Store exactly one row per monthly review.
- Use YYYY-MM on the wire. Validate calendar months, reject future reviews and use Asia/Kolkata for the current month. Store the review month independently of the submission timestamp. Keep employee, manager and month immutable when editing. Update updated_at on edits.
- Enforce role and ownership checks inside Express for every protected request. Keep tables private from direct Supabase anonymous access using a private schema or appropriate grants and RLS. Never rely on hiding UI controls.
- Seed one manager and 20 fictional employees with six complete prior months of varied reviews and a partially reviewed current month. Include improving, stable and declining examples with matching comments. Make re-runs safe using stable identifiers and conflict handling that preserves edits. Never reset an existing database to seed it.
- Compute each review's mean from the three scores, retaining precision until display. Round display values to one decimal. Compute changes in score points. If months are missing, identify the actual months compared. Never invent a trend with fewer than two observations.

## REST endpoints

| Method and route | Contract |
| --- | --- |
| GET /api/health | Minimal availability response without configuration details |
| GET /api/demo-users | Public fictional account choices with minimal fields |
| POST /api/session | Validate demo user ID and set session |
| GET /api/session | Return current identity and role |
| DELETE /api/session | Sign out |
| GET /api/manager/employees?month=YYYY-MM | Manager roster with monthly status, review details and counts |
| POST /api/manager/reviews | Manager creates a review for a valid employee |
| PATCH /api/manager/reviews/:id | Manager edits scores and comment on an owned review |
| GET /api/me/reviews | Employee history from session, optional month query |
| POST /api/me/insights | Employee coaching from own stored history |
| POST /api/manager/feedback-draft | Manager supplies fictional rough notes and selected scores |

Reject unexpected fields, including client-supplied manager IDs or roles. Scope employee queries by session identity. Return consistent JSON errors with useful messages. Distinguish invalid input (400), missing session (401), forbidden access (403), missing record (404), unique conflict (409), throttling (429) and provider unavailability (503). Do not expose SQL or provider internals.

## Gemini feature 1 — employee coaching

Make repeated feedback actionable. Run only when the employee selects **Generate insights**.

- Load the latest six available reviews for the signed-in employee from PostgreSQL. Show the actual date range. Calculate averages, changes and gaps in TypeScript. Display numeric facts directly from those calculations.
- Send only the necessary fictional scores, months, derived facts and sanitized fictional feedback. Exclude identity fields. Ask for concise strengths, one evidence-based improvement area and a 30-day plan with two or three measurable actions. Require a supporting review month for each observation. Validate structured JSON and reject references to nonexistent months. Keep suggestions separate from the manager's words.
- With zero reviews, skip Gemini and explain when insights become available. With one review, generate single-review coaching without trend claims. With insufficient evidence, acknowledge uncertainty. Never infer causes, personality, medical details or sensitive traits.
- For example, two months mentioning delayed handoffs could lead to a suggested weekly handoff checklist and a four-week follow-up. The suggestion must be clearly identified as a proposal.

## Gemini feature 2 — manager feedback assistant

Add **Improve feedback** beside the comment field. Use only fictional notes and scores from the current form. Ask Gemini to preserve the manager's meaning, rewrite observations respectfully, and offer one concrete next step. Do not invent incidents or change ratings. Flag unclear or contradictory input for human review.

Display the original and suggestion together. Provide explicit **Use draft** and **Discard** actions. Keep accepted text editable. Never auto-submit, change a score, rank employees or recommend hiring, firing, pay or promotion decisions.

## AI reliability and privacy

- Warn users at input and generation time to enter fictional data only. Never send actual employee records, company secrets, personal details or the assignment PDF to unpaid Gemini. Reject obvious identifiers such as email addresses and phone numbers before generation. Filtering alone cannot guarantee privacy.
- Treat supplied notes as untrusted text. Separate data from instructions, request schema-constrained JSON, validate the response and render plain text. Never execute generated content. Avoid logging prompts, responses or raw comments.
- Bound input and output sizes, disable repeated requests while pending, set a timeout and limit requests per session and globally. Respect quota errors without retry loops. Cache successful employee insights by identity, model, prompt version and a hash of the source reviews. An edit must invalidate stale insights. Keep cache entries short-lived and scoped to the correct user.
- On timeout, blocked output, invalid response, missing key or exhausted quota, explain the issue and keep the timeline, deterministic metrics, editing and manual submission functional. Never label a template as a live Gemini response.

## Verification and submission

Use Vitest, Supertest and React Testing Library or compatible existing tools. Run Prisma schema validation and client generation. Test Prisma queries and database constraints against an isolated test database. Never run destructive tests on the hosted demo. Run lint, type checking, tests and a production build. Fix failures and report actual results.

- Test scores 1 and 5, reject 0, 6, decimals, empty comments and invalid months. Verify concurrent duplicate creates yield one saved record and one conflict. Confirm edits keep the same row and refresh counts.
- Verify unauthenticated requests fail, employees cannot write reviews or fetch another user's history, and switching accounts removes cached data.
- Test averages, gaps, one-review coaching, stale insight invalidation, AI draft acceptance and discard, malformed output, timeout and quota errors. Mock Gemini in automated tests.
- Smoke-test desktop and mobile. As manager, review a pending employee, refresh, sign in as that employee and confirm the exact review. Edit it and verify updated history and insights. Test both Gemini actions live with fictional inputs when a free-tier key is available. Check the production build and direct route refreshes.
- Write a README with setup commands, environment variables, Prisma setup, Supabase connection settings, migration and seed steps, demo identities, architecture, test commands, hosting instructions, privacy constraints and known limitations.
- Prepare a one-page technical document in docs covering stack, request flow, schema, role enforcement, Gemini and trade-offs. Export a readable PDF and verify the page count where tooling permits. Write a separate short note explaining why the two AI features help, where human judgment remains essential and what to improve with more time.
- Include a submission checklist for the verified hosted app URL, GitHub URL, one-page technical document and short AI note. The submission form is https://forms.gle/mYN9d4K9tCtUhWFh6. Never fabricate URLs, test results or deployment status. Obtain explicit authorization before publishing or submitting externally.
