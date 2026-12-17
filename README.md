# Crystal People Lite

Monthly check-ins for a public demo with fictional data. Anyone can select any role, including manager. Use only with adult professional evaluators in India. Never enter real employee data or business secrets.

## Run locally

Use Node 22 LTS (22.15 tested), npm 10 or 11 and PostgreSQL. The hosted target is a free Supabase PostgreSQL project. From the repository root run `npm ci`. Copy `server/.env.example` to `server/.env` and configure it as below. Workspace scripts run from the server directory and load this file. Injected environment values take precedence.

| Variable | Value |
| --- | --- |
| DATABASE_URL | PostgreSQL runtime URI. Use the Supabase transaction pooler on 6543, session pooler on 5432 or a direct connection. |
| DIRECT_URL | Migration URI. Use a direct host or session pooler on 5432. Never use transaction mode. Supply only to CLI jobs in hosting. |
| SESSION_SECRET | Generate a private value with `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`. |
| GEMINI_API_KEY | Optional server-only [AI Studio key](https://aistudio.google.com/apikey) for an unbilled free project. Blank disables generation. |
| GEMINI_MODEL | Defaults to `gemini-3.1-flash-lite`. Check availability before each demo. |
| PORT | Express port, default 4000. Vite proxies /api to this default port. |
| APP_ORIGIN | Exact browser origin without trailing slash, normally http://localhost:5173 for development. |

Use the Connect dialog in Supabase. Encode special characters in passwords. Append `?sslmode=verify-full` to remote URLs, or use & if there are existing parameters. For Supabase pooler hosts, the app and CLI automatically use the [Supabase public CA](https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt) bundled at `server/prisma/supabase-root-2021.crt`. Include that file when deploying. No local PostgreSQL setup is required. To override the CA, add `&sslrootcert=/absolute/path/to/root.crt` using a URL-encoded path on each host. The migration config translates these into required TLS, strict certificate checks and Prisma's sslcert parameter. Do not disable verification. The table owner can seed and run the app. For separate runtime users grant only necessary reads and review writes with matching RLS policies. The migration revokes public client access and enables RLS.

For a local-only run, create an empty PostgreSQL database and use the same local URI for both values, e.g. `postgresql://USER:PASSWORD@127.0.0.1:5432/crystal_demo`. Only loopback permits non-TLS connections.

```sh
npm run db:generate
npm run db:deploy
npm run db:seed
npm run dev
```

Open http://localhost:5173. Choose manager Mira Nair or select one of the 20 employees, such as Aarav Shah. Stable logins are manager and employee1 through employee20. The seed inserts six prior months and eight current reviews. Reruns skip existing reviews and keep edits. Review a pending person, sign out and select the same name to see the saved entry. Switch back to edit it.

For schema development point both URLs at an isolated development database with shadow database privileges. Use `npm run db:migrate -- --create-only` to prepare a migration, review its SQL and run `npm run db:migrate`. Never reset a shared project. Run seed explicitly after migrations. Do not apply duplicate schema edits in the dashboard.

## Architecture

See the [file-by-file guide](docs/file-guide.md) for the frontend, backend and test directories.

React, React Router, Tailwind and Recharts live in client. Express serves JSON under /api and the built SPA from client/dist. Server modules handle signed sessions, Zod validation, review math, scoped Prisma queries and Gemini. Session cookies expire after four hours. Origin checks protect writes. Only a manager can save. The employee history query takes its identity from the cookie. Comments and scores are editable while review ownership and month remain fixed. The current calendar month uses Asia/Kolkata.

The public account selector simulates sign-in. There is no production identity proof, audit log or protection against two managers editing the same existing row in separate tabs. Changes from other sessions require refresh. A single server process limits AI generation to four calls per session and twelve total per minute. Coaching results expire after five minutes and changes to source content bypass the cache. Scale-out would need a shared store.

## Verification

```sh
npm run lint
npm run typecheck
npm exec -w server -- prisma validate
npm test
npm run build
```

Use `npm run test:client` for `client/tests/` and `npm run test:server` for `server/tests/`. Both run from the repository root.

Without TEST_DATABASE_URL, Vitest skips only the database suite. For the database integration test create an isolated local database named crystal_test. In a separate terminal set DATABASE_URL, DIRECT_URL and TEST_DATABASE_URL to the same local URI before these commands. For example in PowerShell use `$env:TEST_DATABASE_URL=$env:DATABASE_URL=$env:DIRECT_URL='postgresql://USER:PASSWORD@127.0.0.1:5432/crystal_test'`. Never target the demo. Run from the root.

```sh
npm run db:deploy
npm run db:seed
npm run test:server
```

Gemini is simulated during automated testing. For a manual browser check, create a review, refresh the page, switch to that employee and verify the same scores and feedback. Edit the review and repeat at a width of 360px.

## Hosting and privacy

Use a Node web service with HTTPS and a free database. Install with `npm ci --include=dev` and run `npm run build`. Run migration and seed commands in a separate release job with the database credentials. Keep DIRECT_URL out of the running service. Set NODE_ENV=production, APP_ORIGIN to the public HTTPS origin and let the host supply PORT. Launch with `npm start`. Check /api/health, reload /manager and /me, and repeat the review workflow. For local preview of the build use APP_ORIGIN=http://localhost:4000 with NODE_ENV unset and run `npm start`.

Before enabling AI verify the text model in [pricing](https://ai.google.dev/gemini-api/docs/pricing), [project limits](https://aistudio.google.com/rate-limit) and [terms](https://ai.google.dev/gemini-api/terms). Do not activate billing. Free service inputs and outputs may be used for improvement. Only submit synthetic examples. Identifier checks cannot ensure privacy. Never submit the assignment PDF. Test both actions with fictitious notes, check the draft against the original and verify coaching cites existing months. A missing key, invalid reply, timeout or quota error leaves normal reviews available.

See the [technical overview](docs/technical.pdf), [AI note](docs/ai-note.md) and [submission checklist](docs/submission.md).
