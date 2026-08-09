# Steam Buddy

Don't know what to play? Let Steam Buddy choose from the games you already own.

Steam Buddy is a Next.js modular monolith that imports your Steam library, asks a short questionnaire, and returns deterministic, explainable recommendations.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS + shadcn/ui
- PostgreSQL (Supabase) + Drizzle ORM
- Zod, TanStack Query, Vitest, Playwright
- pnpm
- Vercel (hosting) + GitHub Actions (CI)

## Local setup

1. Copy environment variables:

```bash
cp .env.example .env.local
```

2. Fill in:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Supabase Postgres connection string (pooled URI for serverless) |
| `AUTH_SECRET` | Random secret (16+ chars) for session hardening |
| `APP_URL` | Public app URL, e.g. `http://localhost:3000` |
| `STEAM_API_KEY` | [Steam Web API key](https://steamcommunity.com/dev/apikey) |
| `IGDB_CLIENT_ID` / `IGDB_CLIENT_SECRET` | [Twitch/IGDB credentials](https://api.igdb.com) |

3. Install and migrate:

```bash
pnpm install
pnpm db:migrate
pnpm dev
```

## Scripts

| Script | Description |
| --- | --- |
| `pnpm dev` | Start local dev server |
| `pnpm build` | Production build |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | TypeScript (`tsc --noEmit`) |
| `pnpm test` | Vitest unit tests |
| `pnpm check` | Lint + typecheck + unit tests (same as GitHub CI) |
| `pnpm test:e2e` | Playwright end-to-end tests |
| `pnpm db:generate` | Generate Drizzle migrations from schema |
| `pnpm db:migrate` | Apply migrations |

## Development workflow

1. Create a branch from `main`:

```bash
git checkout -b feat/short-description
```

2. Make changes, run checks locally:

```bash
pnpm check
```

3. Open a pull request into `main`. CI runs automatically on every PR:
   - ESLint
   - TypeScript
   - Vitest

4. After review/merge, Vercel deploys `main` to production. Every PR also gets a Vercel Preview URL when the project is linked.

### Branch naming

Prefer prefixes: `feat/`, `fix/`, `chore/`, `docs/`.

## Deploy on Vercel

### One-time connect

1. Import the GitHub repo in [Vercel](https://vercel.com/new).
2. Framework: **Next.js** (auto-detected). Install/build commands come from `vercel.json`.
3. Add environment variables (Production + Preview):

| Variable | Notes |
| --- | --- |
| `DATABASE_URL` | Supabase **pooled** connection string |
| `AUTH_SECRET` | Strong random secret (different from local is fine) |
| `APP_URL` | Your Vercel URL, e.g. `https://steam-buddy.vercel.app` (no trailing slash) |
| `STEAM_API_KEY` | Same Steam Web API key; domain must match `APP_URL` |
| `IGDB_CLIENT_ID` | Twitch/IGDB client id |
| `IGDB_CLIENT_SECRET` | Twitch/IGDB client secret |

4. Run database migrations against Supabase **before** (or right after) the first deploy:

```bash
# With DATABASE_URL pointing at production Supabase
pnpm db:migrate
```

5. Redeploy once `APP_URL` matches the final production domain.

### Steam OpenID

Steam is not a native Supabase Auth provider. Steam Buddy uses custom Steam OpenID 2.0, a local `users` row keyed by Steam ID, and an httpOnly session cookie.

For production sign-in to work:

- `APP_URL` must be the live HTTPS origin
- Your Steam API key realm / allowed domain should match that host

### Preview deployments

Vercel creates a preview for each PR. Set Preview env vars in the Vercel project (same keys as Production). Point Preview `APP_URL` at the preview host only if you need Steam login on previews; otherwise questionnaire/UI checks are usually enough.

## Architecture

```
app/                 Routes and API handlers
components/          UI
db/                  Drizzle schema + migrations
lib/auth/            Steam OpenID + sessions
lib/steam/           Steam library import
lib/igdb/            IGDB metadata + cache
lib/recommendations/ Deterministic scoring engine
.github/workflows/   CI quality gates
```

External API calls stay in `lib/steam` and `lib/igdb`. The recommendation engine only consumes normalized application models.

## MVP scope

Included: Steam auth, library import, IGDB metadata cache, questionnaire, rule-based recommendations, save/dismiss/play actions, library browser, backlog health, personality.

Not included yet: subscriptions, AI recommendations, Epic/GOG, social features, analytics.
