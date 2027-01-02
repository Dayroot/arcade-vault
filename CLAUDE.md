# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Arcade Vault: online gaming platform where users play and compete for points. The UI text, specs and code comments are in Spanish.

Playable games: `asteroides`, `tetris`, `arkanoid`, `snake`. The catalog only keeps games that are implemented.

## Commands

```bash
npm run dev       # start dev server (Turbopack)
npm run build     # production build
npm run start     # run production build
npm run lint      # eslint
npx tsc --noEmit  # type check
npm run test:e2e  # Playwright: builds and serves on port 3100, desktop + mobile viewports

npx playwright test snake --project=desktop     # one spec file, one viewport
npx playwright test home --update-snapshots     # regenerate home screenshots
```

- Playwright is the only test runner; there are no unit tests.
- Screenshot baselines are local and git-ignored. Look at the new image before accepting it.
- E2E tests must never write to the database: intercept the `scores` insert, as `tests/e2e/player.spec.ts` does.

## Environment

Copy `.env.example` to `.env.local`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `RESEND_API_KEY`, `CONTACT_TO_EMAIL`.

## Next.js version warning

This repo uses Next.js 16.4.2 (`app/` router) — **not** the Next.js in your training data. Before writing Next.js code, read the relevant guide under `node_modules/next/dist/docs/` (`01-app/`, `02-pages/`, `03-architecture/`, `04-community/`). Heed deprecation notices. See `AGENTS.md` for the enforced version of this rule.

Notable config in `next.config.ts`:

- `experimental.agentFeedback`, `cacheComponents`, `partialPrefetching` are enabled — check the docs above for what these change about rendering/caching semantics before assuming standard Next.js behavior.
- With `cacheComponents`, a route you leave is hidden, not unmounted, and its effects re-run on return. Effects must clean up everything they start.
- CSS is processed via `@tailwindcss/turbopack` loader (Tailwind v4, no `tailwind.config.js`).

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript (strict mode)
- Tailwind CSS v4 (Turbopack loader, no separate config file)
- Supabase (`@supabase/ssr`, `@supabase/supabase-js`) for the catalog and scores
- Resend for the contact form, called with `fetch` (no SDK)
- Path alias `@/*` → repo root (`tsconfig.json`)

## Architecture

### Routes

| Route              | Content                                              |
| ------------------ | ---------------------------------------------------- |
| `/`                | Home: recent scores and top of the last 24 h         |
| `/games`           | Library with search and category filters, see "references/implemented-games.md" for more details |
| `/games/list`      | Catalog as a table                                   |
| `/games/[id]`      | Game details and its leaderboard                     |
| `/games/[id]/play` | Player                                               |
| `/hall-of-fame`    | Global and per-game rankings                         |
| `/about`           | About page and contact form (`app/about/actions.ts`) |
| `/login`           | Mock login                                           |

### Data

- All server reads live in `lib/queries.ts`. They use `cookies()`, so call them inside `<Suspense>`. Errors throw and `app/error.tsx` catches them.
- `lib/supabase/server.ts` is for server code and `lib/supabase/client.ts` for the browser. `lib/data.ts` holds shared types and formatters, not data.
- Schema is in `supabase/migrations/`: tables `games` and `scores`, plus the views `games_with_stats`, `game_leaderboard`, `global_leaderboard` and `top_today`. RLS allows public reads and inserts into `scores` for playable games only; the app cannot update or delete scores.
- `.mcp.json` connects the Supabase MCP to the **remote** project. Migrations applied there are live at once. Save the same SQL in `supabase/migrations/` with the version the remote returns.
- Login is not real authentication: `lib/useSessionUser.ts` stores the player name in `localStorage`. Supabase Auth is not in use.

### Games

- Each engine is a canvas module in `lib/games/<name>.ts`, without React. `lib/games/index.ts` registers engines by `games.id` in `ENGINES` and defines the `GameEngine` contract.
- `components/GameCanvas.tsx` creates and destroys the engine. `components/GamePlayer.tsx` owns pause, restart, mute, level select and saving the score.
- The registry name and the file name can differ (`asteroides` → `asteroids.ts`).
- Engine rules (800×600 canvas, `dt` movement, cleanup, HUD on the canvas) are in the `add-game` skill.
- The implemeted games has reference in "references/implemented-games.md", see for more details.

### Read-only and reference folders

`references/` holds the design templates, original games and source assets. Do not edit it.

Exceptions, each maintained by an agent:

- `references/game-suggestions-to-do.md`: suggested games (`game-planner`).
- `references/game-with-themes.md`: games that have skins (`skin-designer`).

## Workflow: Spec Driven Design

Write or update a spec in `specs/NN-slug.md` before implementing a feature. States: `Draft` → `Approved` → `Implemented`. Do not write code without an approved spec. `specs/.spec-config.yml` makes `/spec-impl` create the `spec-NN-slug` branch automatically.

`/spec` and `/spec-impl` come from https://github.com/Klerith/fernando-skills (pinned in `skills-lock.json`):

```bash
npx skills@latest add Klerith/fernando-skills
```

## Skills

- `/frontend-design`: usa siempre /frontend-design para diseñar la interfaz del usuario.
- `/spec`: write a spec. Only the user can invoke it.
- `/spec-impl <NN-spec-name>`: implement an approved spec. Only the user can invoke it.
- `/add-game [game or reference folder]`: add a game end to end (spec, engine, cover, Supabase row, e2e tests). Use it for every new game, not for fixing an existing one.

## Agents

- `game-planner`: helps decide which game to add next. Use it for ideas, comparisons, and to accept or discard suggestions; then implement with `/add-game`. It tracks suggestions in `references/game-suggestions-to-do.md` and keeps its memory in `.claude/agent-memory/game-planner/`. Both are versioned.
- `game-jam`: give it a theme; it designs one game and writes 2 or 3 draft specs, one per variant, in `specs/game-jam/<game-id>/`. It never implements. Variants are alternatives that share the same `games.id`, so implement only one, passing the path: `/spec-impl game-jam/<game-id>/NN-<game-id>-<variant>`.
- `skin-designer`: give it one implemented game; it checks that players can choose a skin (`neon`, `retro` and `clasico` at least) and implements whatever is missing. It implements directly, without a spec: it is the exception to the spec rule above. It records the game in `references/game-with-themes.md`. It does not commit.

## Hooks

`.claude/hooks/format.sh` runs after every Write or Edit: Prettier and ESLint on JS/TS files, Prettier only on Markdown. Fix whatever it reports. It skips files changed through Bash.
