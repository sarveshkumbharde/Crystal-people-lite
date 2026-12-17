# Crystal People file guide

## Follow a review through the app

1. `main.tsx` mounts `App.tsx`. The session hook restores the identity and the router chooses the appropriate page.
2. The manager opens `ReviewEditor.tsx` from `TeamRoster.tsx`. The editor sends a POST for a new review or a PATCH for an edit.
3. Express checks the origin, cookie and role. The manager router validates the payload and the review repository writes it through Prisma.
4. When the employee signs in, the employee router uses the session identity to fetch their history. The employee page displays the results. Gemini runs only on explicit request.

All paths below are relative to the indicated workspace. Generated `dist/` output and installed `node_modules/` dependencies are omitted.

## Frontend · `client/`

| File | Responsibility |
| --- | --- |
| [`index.html`](../client/index.html) | Provides the root element and loads the browser entry point. |
| [`package.json`](../client/package.json) | Lists the React dependencies and Vite development, build and type-check commands. |
| [`tsconfig.json`](../client/tsconfig.json) | Enables strict TypeScript and JSX checks for the app, tests and Vite config. |
| [`vite.config.ts`](../client/vite.config.ts) | Loads React and Tailwind and proxies /api to Express during development. |
| [`src/main.tsx`](../client/src/main.tsx) | Loads global styles and mounts App inside BrowserRouter. |
| [`src/App.tsx`](../client/src/App.tsx) | Renders the session loading state, login page or signed-in layout. Routes each role to its page and loads the employee bundle on demand. |
| [`src/pages/LoginPage.tsx`](../client/src/pages/LoginPage.tsx) | Fetches public demo identities and signs in the chosen manager or employee. |
| [`src/pages/ManagerPage.tsx`](../client/src/pages/ManagerPage.tsx) | Owns the selected review month and resets the roster when it changes. |
| [`src/pages/EmployeePage.tsx`](../client/src/pages/EmployeePage.tsx) | Loads the signed-in employee’s reviews and combines the score summary, coaching and timeline. |
| [`src/features/manager/TeamRoster.tsx`](../client/src/features/manager/TeamRoster.tsx) | Shows full-team counts, filters by name and status, opens the editor and refreshes after saving. |
| [`src/features/manager/ReviewEditor.tsx`](../client/src/features/manager/ReviewEditor.tsx) | Collects ratings and comments, requests editable Gemini drafts, submits creates or edits and offers to load a conflicting review. |
| [`src/features/employee/ScoreTrend.tsx`](../client/src/features/employee/ScoreTrend.tsx) | Displays the latest average, chronological Recharts graph and text equivalents including gaps. |
| [`src/features/employee/ReviewTimeline.tsx`](../client/src/features/employee/ReviewTimeline.tsx) | Filters monthly review cards and shows scores and original manager feedback. |
| [`src/features/employee/CoachingPanel.tsx`](../client/src/features/employee/CoachingPanel.tsx) | Requests Gemini insights on demand and presents evidence, proposed actions and errors. |
| [`src/components/AppHeader.tsx`](../client/src/components/AppHeader.tsx) | Shows the active identity, branding and sign-out action. |
| [`src/components/Avatar.tsx`](../client/src/components/Avatar.tsx) | Displays initials derived from a display name. |
| [`src/components/Brand.tsx`](../client/src/components/Brand.tsx) | Renders the shared Crystal People wordmark and icon. |
| [`src/components/RequestState.tsx`](../client/src/components/RequestState.tsx) | Displays a loading skeleton or a request error with a retry button. |
| [`src/hooks/useSession.ts`](../client/src/hooks/useSession.ts) | Restores the session, checks it on window focus and handles expiry and sign-out. |
| [`src/hooks/useData.ts`](../client/src/hooks/useData.ts) | Manages GET requests, errors and retries and ignores results after the view changes. |
| [`src/api/client.ts`](../client/src/api/client.ts) | Sends JSON requests to /api, converts failed responses to typed errors and signals session expiry. |
| [`src/types.ts`](../client/src/types.ts) | Defines TypeScript shapes for accounts, sessions, reviews, rosters, metrics and coaching. |
| [`src/constants.ts`](../client/src/constants.ts) | Defines scoring categories and the fictional-data warning. |
| [`src/utils/formatMonth.ts`](../client/src/utils/formatMonth.ts) | Formats a YYYY-MM value for display without a time-zone shift. |
| [`src/styles/global.css`](../client/src/styles/global.css) | Loads Tailwind and defines layout, responsive breakpoints, typography and focus styles. |
| [`src/assets/hills.svg`](../client/src/assets/hills.svg) | Provides the landscape illustration on the login screen. |
| [`tests/App.test.tsx`](../client/tests/App.test.tsx) | Checks restored sessions, sign-out, role redirects and clearing the previous account’s UI using simulated HTTP responses. |
| [`tests/ReviewEditor.test.tsx`](../client/tests/ReviewEditor.test.tsx) | Checks that new scores are unselected and that accepting or discarding a draft never saves automatically. |

## Backend · `server/`

| File | Responsibility |
| --- | --- |
| [`package.json`](../server/package.json) | Declares Express, Prisma, Gemini and test dependencies and server commands. |
| [`tsconfig.json`](../server/tsconfig.json) | Type-checks the source, tests, Prisma config and seed under strict Node module rules. |
| [`tsconfig.build.json`](../server/tsconfig.build.json) | Restricts the production JavaScript build to server source files. |
| [`.env.example`](../server/.env.example) | Documents the expected environment variables without credentials. |
| [`prisma.config.ts`](../server/prisma.config.ts) | Points the Prisma CLI to the migration connection, schema, migrations and seed command. |
| [`prisma/schema.prisma`](../server/prisma/schema.prisma) | Defines User, Review, their named relations, the role enum and the unique employee-month pair. |
| [`prisma/migrations/migration_lock.toml`](../server/prisma/migrations/migration_lock.toml) | Records PostgreSQL as the migration provider. |
| [`prisma/migrations/202612160001_init/migration.sql`](../server/prisma/migrations/202612160001_init/migration.sql) | Creates tables, constraints and indexes, enables row-level security and restricts public access. |
| [`prisma/seed.ts`](../server/prisma/seed.ts) | Creates fictional identities and sample reviews while preserving existing monthly records. |
| [`prisma/supabase-root-2021.crt`](../server/prisma/supabase-root-2021.crt) | Provides the public root certificate used to verify the Supabase pooler connection. |
| [`src/index.ts`](../server/src/index.ts) | Connects Prisma, starts the HTTP listener and closes resources on shutdown. |
| [`src/app.ts`](../server/src/app.ts) | Assembles Express, installs role guards, registers health and API routes and serves the production SPA. |
| [`src/env.ts`](../server/src/env.ts) | Loads environment variables, validates settings and configures verified TLS for Prisma and the migration CLI. |
| [`src/db/prisma.ts`](../server/src/db/prisma.ts) | Creates the shared Prisma Client and PostgreSQL adapter for this process. |
| [`src/routes/session.ts`](../server/src/routes/session.ts) | Lists demo identities and handles sign-in, session restoration and sign-out. |
| [`src/routes/manager.ts`](../server/src/routes/manager.ts) | Handles roster queries, review creation and editing, and feedback draft requests. |
| [`src/routes/employee.ts`](../server/src/routes/employee.ts) | Loads the current employee’s history and sends up to six stored reviews for coaching. |
| [`src/middleware/requestPolicy.ts`](../server/src/middleware/requestPolicy.ts) | Checks the origin of writes, disables response caching and rejects unexpected input. |
| [`src/middleware/session.ts`](../server/src/middleware/session.ts) | Issues signed cookies and verifies expiry, identity and role on protected requests. |
| [`src/middleware/errors.ts`](../server/src/middleware/errors.ts) | Translates validation failures, application errors and Prisma errors into safe JSON responses. |
| [`src/repositories/users.ts`](../server/src/repositories/users.ts) | Queries minimal public identity fields and looks up an account by ID. |
| [`src/repositories/reviews.ts`](../server/src/repositories/reviews.ts) | Runs scoped Prisma queries for team status, creates, owned edits and employee history. |
| [`src/validation/reviews.ts`](../server/src/validation/reviews.ts) | Defines Zod schemas for month, ratings, feedback and creation input. |
| [`src/domain/reviews.ts`](../server/src/domain/reviews.ts) | Computes the Kolkata review month, UTC dates, averages, changes and gaps. |
| [`src/domain/Problem.ts`](../server/src/domain/Problem.ts) | Carries an HTTP status and a safe message for expected application failures. |
| [`src/services/gemini.ts`](../server/src/services/gemini.ts) | Runs both Gemini workflows, sanitizes inputs, validates responses, limits requests and caches coaching. |
| [`tests/routes.test.ts`](../server/tests/routes.test.ts) | Checks the HTTP role guards and identity passed to queries using mocked repositories. |
| [`tests/reviews.test.ts`](../server/tests/reviews.test.ts) | Tests score and comment validation, month boundaries and numeric summaries. |
| [`tests/gemini.test.ts`](../server/tests/gemini.test.ts) | Uses a simulated Gemini provider to test coaching evidence, caching, privacy and failure handling. |
| [`tests/env.test.ts`](../server/tests/env.test.ts) | Checks the certificate, TLS options and migration port restrictions. |
| [`tests/database.test.ts`](../server/tests/database.test.ts) | Exercises constraints, duplicate submissions, edits and ownership against an isolated PostgreSQL database only. |

The private `server/.env` file holds local database credentials, the session secret and optional Gemini key. Keep it out of Git.

## Shared tooling

| File | Responsibility |
| --- | --- |
| [package.json](../package.json) | Defines npm workspaces and root development, database, verification and production commands. |
| [package-lock.json](../package-lock.json) | Pins the dependency tree for reproducible installs. |
| [eslint.config.js](../eslint.config.js) | Sets lint rules for both workspaces. |
| [vitest.config.ts](../vitest.config.ts) | Discovers tests only under the two test directories and configures JSX for component tests. |

Run `npm run test:client` for React, `npm run test:server` for Express and business logic, or `npm test` for both. The database suite is optional and must never run against the hosted demo.
