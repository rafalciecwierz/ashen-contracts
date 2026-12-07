# Ashen Contracts — project context

> Rule: keep this file SHORT. Details (game design, roadmap, architecture decisions) live in /docs — Claude Code reads them on demand. Don't duplicate content here, just point to it.

## What this project is

A browser-based idle/RPG game set in a dark-fantasy world. The player picks a location on a map and goes on instant adventures there, paid with energy that regenerates over time; later a stronghold (training that takes real time, through the job queue) and contracts (special missions) unlock. Full design: `docs/GAME_DESIGN.md`.

Purpose: a portfolio project to demonstrate full-stack engineering (frontend-first) for job applications — not a commercial product. Priority: clean, explainable architecture over feature count. I need to be able to justify every technical decision in an interview.

## Tech stack

- Frontend: Next.js 16 (App Router) + TypeScript + Tailwind v4, next-intl, Zod; shared components in Storybook (`packages/ui`, built on Radix UI)
- Backend: NestJS 12 + Prisma 7 + PostgreSQL
- Testing: Vitest everywhere: API unit tests, API integration tests via supertest, web unit and component tests in `apps/web` (jsdom + React Testing Library), and Storybook interaction tests in `packages/ui` (browser mode, Playwright); Playwright Test for browser e2e tests of the whole system in `apps/e2e` (`docs/DECISIONS.md` #015)
- Tooling: pnpm workspaces, TypeScript 6 (one version via the pnpm catalog), ESLint 9 + Prettier, commitlint, GitHub Actions CI (`ci.yml`, which also publishes Storybook to Chromatic when a `CHROMATIC_PROJECT_TOKEN` repo secret is set; and `pr-title.yml` for PR titles; plus an AI review that only comments on PRs, `claude-review.yml`, which needs an `ANTHROPIC_API_KEY` or `CLAUDE_CODE_OAUTH_TOKEN` repo secret)
- Agent MCP servers (`.mcp.json`, approved per user on first use): Next.js DevTools (runtime errors, routes and logs of a running `pnpm dev`) and Playwright (headless browser for checking UI changes; needs `pnpm dlx @playwright/mcp@0.0.83 install-browser chrome-for-testing` once)
- Local infra: `docker-compose.yml` runs PostgreSQL and Redis
- Planned, not installed yet: BullMQ on Redis (timed actions, v0.4), Socket.io (real-time)
- Structure: `apps/web`, `apps/api`, `apps/e2e`, `packages/ui`, `packages/shared`

## Code conventions

- All resource/time calculations happen server-side. Never trust client-sent timestamps or resource values.
- Any action with a real-world duration (stronghold training) goes through the job queue (BullMQ), not `setInterval`/naive polling.
- Write tests for: resource regeneration math, queue/job behavior, action validation (enough resources? valid state?).
- Import generated/external code (Prisma client, etc.) with explicit relative paths (`../generated/prisma/client` — the Prisma client is generated into `apps/api/src/generated/prisma`), never bare `src/...` specifiers. `apps/api` has no `baseUrl` (deprecated in TypeScript 6), so those no longer compile; they used to work under `nest start` but not in Vitest.
- **`apps/api` is full TypeScript strict**, `strictPropertyInitialization` included (`docs/DECISIONS.md` #023). A class field needs an initializer or a constructor assignment.
- **Request validation:** rules are Zod schemas in `packages/shared/src/schemas/` (with their `z.infer` input types), written once for the web app's forms and the API. Request bodies are `z.strictObject` (an undeclared field is a 400) and carry no messages. The API attaches a schema to the parameter, `@Body({ schema: registerSchema }) dto: RegisterInput`; the global `StandardSchemaValidationPipe` (an `APP_PIPE` in `AppModule`, so integration tests get it too) validates it and passes the parsed value on. A parameter without a schema is not validated. Forms define the schema plus a translation key per field with `defineForm()` (the route's `.schema.ts`), and `parseForm()` validates with it in both the browser and the Server Action. No `class-validator`. See `docs/DECISIONS.md` #022.
- **Errors (apps/api):** throw an `HttpException` with `{ code, message }`, the code typed as `ApiErrorCode` (`packages/shared`); add a new code to `API_ERROR_CODES` there and its message to `apps/web/messages/en.json`. The global `ApiExceptionFilter` guarantees the `{ code, message, details? }` body for everything else. See `docs/ARCHITECTURE.md` "Error responses".
- **Environment variables (apps/api):** read them through `ConfigService<Env, true>` (`config.get('X', { infer: true })`), never `process.env`. Each one is declared in `src/config/env.schema.ts` (Zod, validated at startup) and documented in `apps/api/.env.example`. Integration tests get dummy values from `vitest.config.integration.mts`.
- **NestJS 12 is ESM-only; `apps/api` stays CommonJS** and loads it through Node's `require(esm)`. API tests run on Vitest (`pnpm --filter api test`), not Jest. Spec files import test APIs explicitly (`import { describe, it, expect, vi } from 'vitest'`; no globals). Don't add an SWC plugin, because Vite's transformer already emits decorator metadata. See `docs/DECISIONS.md` #006.
- **Where components live (apps/web):** generic, app-agnostic UI → `packages/ui`. Components used by a single route live next to it in a private `_components/` folder (e.g. `src/app/play/_components/`). A component used by two or more routes moves to `src/components/` (create it with the first such component). Start local; promote only when a second use appears.
- **Where code lives (apps/web):** all code is in `src/`, configuration stays at the workspace root. Routes in `src/app/` (App Router), non-route modules next to it (`src/config`, `src/forms`, `src/http`, `src/i18n`, `src/routes`). `@/*` maps to `src/*`. Mutations are Server Actions in a `'use server'` `.actions.ts` file next to their route, not Route Handlers (`docs/DECISIONS.md` #024); they validate with `parseForm()`, call the API through `postToApi()`, and return a `FormState` (field errors, an `ErrorCode`: the API's code, or `GENERIC` for one `postToApi()` doesn't know; values to show again, never passwords) or `redirect()`. Forms bind them with `useFormAction()` (`src/forms/`), with uncontrolled inputs (`name`, `defaultValue`). Treat their `FormData` as untrusted; server code reads environment variables through `getServerEnv()` (`src/config/serverEnv.ts`, a Zod schema checked at server startup by `src/instrumentation.ts`), not `process.env`; declare each new one there and in `apps/web/.env.example`.
- **Server/client split (apps/web):** `src/http/server/` holds what must never reach the browser (secrets, the session cookie, backend paths, `getCurrentUser`, `postToApi`); each file there starts with `import 'server-only'`, so importing it from a `'use client'` component fails the build. Import it through its barrel (`@/http/server`); files inside the folder import each other by relative path, not through its `index.ts`. Client components never import it: they call Server Actions.
- **Design tokens:** style only with the tokens in `packages/ui/src/styles/theme.css` (`bg-surface`, `text-ink`, `text-small`, `shadow-panel`; `docs/DECISIONS.md` #025). Tailwind's default colours, type sizes, radii and shadows are cleared, so `text-sm` or `bg-zinc-900` generate nothing. A new token goes into `theme.css`, and a new type size or shadow name also into `cn()` (`packages/ui/src/utils/cn.ts`).
- **File naming (apps/web, packages/ui):** camelCase file names. Suffix by role: `.component.tsx` (React components), `.schema.ts` (Zod schemas), `.types.ts` (type declarations), `.actions.ts` (Server Actions). Non-component modules are plain camelCase (`getCurrentUser.ts`, `routeHelpers.ts`). Stories: `.stories.tsx` next to the component. Web tests: `.spec.ts`/`.spec.tsx` next to the file, shared test helpers in `apps/web/test/` (e.g. `renderWithIntl`, `formData`).
- **File naming (apps/api):** camelCase plus the Nest role suffix: `.module.ts`, `.controller.ts`, `.service.ts`, `.dto.ts`, `.guard.ts`, `.decorator.ts`, `.filter.ts`, `.types.ts` (types internal to a module, e.g. Prisma payload types; types the web app also uses go to `packages/shared`), `.utils.ts` (a module's pure helper functions: calculations, mapping rows to responses); unit tests `.spec.ts` next to the file, integration tests `test/*.integration-spec.ts`.
- **Keep docs in sync:** when a change alters architecture or conventions, update the relevant `docs/` file (feature spec, ADR in `DECISIONS.md`, `ARCHITECTURE.md`, this file) in the same commit. AI agents trust this file more than the code, so drift here produces wrong code.

## Commit messages

[Conventional Commits](https://www.conventionalcommits.org/): `type(scope): subject`, header ≤ 100 characters. The scope and a `[TASK-ID]` suffix are optional. Enforced by commitlint (`commitlint.config.mjs`), both in a local `commit-msg` hook and in CI.

PRs are squash-merged, so the PR title becomes the commit header on `main` (GitHub turns a branch name like `refactor/shared-01` into a title that fails). Write it like a commit message; CI lints it with the ` (#123)` suffix GitHub appends, which counts towards the 100 characters (`pr-title.yml`).

- Types: `feat` and `fix` map to the CHANGELOG's Added and Fixed sections, `refactor` and `perf` to Changed. `docs`, `test`, `chore`, `ci`, `build`, `style` and `revert` usually don't need a CHANGELOG entry.
- Scope (optional): the workspace, i.e. `api`, `web`, `ui` or `shared`. Leave it out for repo-wide changes.
- Subject: imperative, lowercase, no trailing period ("add logout endpoint", not "Added logout endpoint.").
- `[TASK-ID]` suffix (optional, not enforced): only when the commit implements a task from `docs/REFACTOR.md` (e.g. `[REPO-07]`).
- Example: `fix(api): switch to @prisma/adapter-pg [API-09]`

## Common commands

- `docker compose up -d` — start PostgreSQL and Redis (first setup: see README "Getting started")
- `pnpm install` — install all workspace dependencies (also builds `packages/shared`, generates the Prisma client and installs the commit hook)
- `pnpm dev` — run web + api locally, and rebuild `packages/shared` on change
- `pnpm build:shared` — rebuild `packages/shared` into `dist/` (the apps load the build, not its source; `test`, `lint` and `typecheck` run this first)
- `pnpm test` — unit tests in every workspace (UI story tests need `pnpm --filter @ashen-contracts/ui exec playwright install chromium` once)
- `pnpm --filter api test:integration` — API integration tests (need Postgres from `docker compose up -d`)
- `pnpm test:e2e` — Playwright e2e tests: builds both apps and runs them on ports 3100/3101 against an `ashen_contracts_e2e` database (needs `docker compose up -d`, and `pnpm --filter e2e exec playwright install chromium` once; `pnpm test:e2e:ui` to watch them step by step, `pnpm test:e2e:report` for the last report)
- `pnpm typecheck` — `tsc --noEmit` in every workspace
- `pnpm lint` — ESLint in every workspace (`pnpm --filter <name> lint:fix` to auto-fix)
- `pnpm format` / `pnpm format:check` — Prettier for the whole repo (config at the root)
- `pnpm --filter api migrate` — create/apply migrations in development (`migrate:deploy` for deployments)
- `pnpm --filter ui storybook` — run Storybook for the component library

## Where to find more context

- Full game design & mechanics: `docs/GAME_DESIGN.md`
- Visual direction and the style guide for UI (principles, tokens, existing components, a checklist for a new one): `docs/DESIGN.md`; prototypes in `docs/design/`. Adding or changing a component in `packages/ui`: the `ui-component` skill
- Version roadmap (what we're building now vs later): `docs/ROADMAP.md`
- Architecture decisions and reasoning: `docs/DECISIONS.md`
- Feature specs, one per feature, each with a `Status` (planned | in progress | done) and "Deviations from spec": `docs/features/`
- System overview, deployment, local development: `docs/ARCHITECTURE.md`
- Refactor/cleanup backlog with task IDs and per-task notes: `docs/REFACTOR.md`
- Agent skills (repeatable procedures: `implement-feature`, `refactor-task`, `adr`, `tdd`, `diagnosing-bugs`, `grilling`, `frontend-design`, `location-art`, `ui-component`; user-only: `/release`, and `/grill-me` as a shortcut to `grilling`): `.claude/skills/`

## Current status (keep this updated)

- Current version in progress: v0.1
- Last completed: auth (register, login, logout, `GET /auth/me`, global JWT guard, BFF with httpOnly cookie); refactor backlog sections CRIT and REPO (`docs/REFACTOR.md`)
- Next step: rest of the refactor backlog (AI, DOC, API, WEB, UI), then v0.1 character creation (`docs/features/02-character-creation.md`)
