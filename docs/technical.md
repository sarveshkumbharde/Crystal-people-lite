# Crystal People Lite
Monthly performance check-ins for one manager and 20 fictional employees.

## Application and request flow
React Router serves the manager roster and employee timeline. Vite proxies /api in development. In production, Express serves both the API and the built React app. Tailwind styles the interface. Recharts plots the latest six available scores with a text equivalent.

## Identity and access
Express verifies a selected demo UUID against PostgreSQL and signs a four-hour HttpOnly cookie. Each protected request resolves the user and role again. Writes require the configured origin. Employee history uses the session ID and edits use the manager ID in the query. Public role selection is suitable only for synthetic data.

## Data model and integrity
User stores a UUID, unique login, display name and role. Review references both users and stores three scores, feedback and timestamps. A unique employee and month pair prevents duplicate saves. PostgreSQL checks month starts, score bounds and comment length. RLS restricts direct access. Prisma handles every application query.

## Review lifecycle
Zod validates inputs against the current month in Kolkata. The server stores a UTC month start independently of submission time. Concurrent creates yield one save and one HTTP 409. A manager can load the existing row and edit it. The client refreshes the roster and computes filtered views without changing team counts.

## AI and evidence
Express sends fictional notes and scores to Gemini on request. A manager can edit or discard a rewrite. Employee coaching cites stored months and suggests a 30-day plan. TypeScript computes averages, point changes and missing months. The server checks structured output and caches coaching by user, model, prompt version and source hash.

## Design limits
One process keeps rate limits and a five-minute cache in memory. Multiple replicas would need shared state. Missing credentials or provider failures leave manual reviews usable. Human review remains necessary because valid JSON cannot guarantee faithful interpretation or privacy.
