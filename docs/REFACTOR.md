# Refactor backlog — Ashen Contracts

A list of improvements found in the project review on 2026-10-12. Every task has a stable ID (e.g. `CRIT-01`). Use that ID in conversation and in commit messages (`fix(ui): normalize component paths [CRIT-01]`).

## How this file is used

- Tasks are done **one at a time, one commit per task**. Large tasks may take several commits, and each one references the ID.
- When a task is finished, change its `Status` line to `✅ DONE (YYYY-MM-DD)` and add a short `**Notes:**` line. The note says what was done and anything that differs from the plan. The status update goes into the same commit as the change. A commit cannot contain its own hash, so find the commit with `git log --grep=<ID>`.
- Never delete tasks. If a task becomes irrelevant, mark it `🚫 DROPPED` and give the reason.
- New tasks go at the end of their section with the next free number. IDs are never reused.

Status legend: ⬜ TODO · 🔶 IN PROGRESS · ✅ DONE · 🚫 DROPPED

## Recommended order

1. **Critical:** CRIT-01 → CRIT-05
2. **Safety net:** REPO-01 (CI), REPO-02 (docker-compose), REPO-03
3. **Docs and AI context in sync:** AI-01, DOC-01, DOC-02, AI-02
4. **API hardening:** API-01 → API-14
5. **Frontend:** WEB-01 → WEB-14, UI-01 → UI-07
6. Everything else
7. **Design system:** DS-01, DS-02, DS-06 (proposal rounds), DS-07 (location art), DS-03, DS-04, DS-05, then continue with the v0.1 roadmap (game layout, character creation)

---

## CRIT — Breaks the build or the app outside the local machine

### CRIT-01 — Fix file/directory casing in `packages/ui`

**Status:** ✅ DONE (2026-10-12)

**Notes:** The working tree and all imports were already camelCase; only the git index held PascalCase paths. Committed the pending `'use client'`/`sideEffects` change separately first, then renamed all 6 component dirs and their 12 files in the index via temporary names (`git mv`). Verified on a fresh clone on a case-sensitive APFS volume: before the fix, `tsc` in `apps/web` fails because `@ashen-contracts/ui` imports don't resolve; after the fix, `tsc` passes and `next build` succeeds.

**Problem:** The git index stores `packages/ui/src/Modal/Modal.component.tsx` (PascalCase), but on disk the directories are lowercase (`modal/`), and `src/index.ts` imports `./modal/modal.component`. macOS has a case-insensitive filesystem (`core.ignorecase=true`), so this works locally. A Linux checkout (CI, Vercel, a recruiter's clone) breaks `apps/web`'s build.

**Fix:** Commit the pending `'use client'` and `sideEffects` changes first. Then pick one convention: camelCase per CLAUDE.md (`modal/modal.component.tsx`, `userMenu/userMenu.component.tsx`). Rename each path through a temporary name (`git mv Modal tmp && git mv tmp modal`) so git records the rename. Do the same for `*.stories.tsx`.

**Done when:** `git ls-files packages/ui/src` matches the import paths exactly, and the build passes on a case-sensitive filesystem. CI (REPO-01) will guard this from then on.

### CRIT-02 — Fix the API build output path (`start:prod` is broken)

**Status:** ✅ DONE (2026-10-12)

**Notes:** `include: ["src"]` alone was not enough, because `src` imported the Prisma client from `apps/api/generated/`, outside `src`. Changes:

- Prisma now generates the client into `src/generated/prisma`, as in Prisma's NestJS guide. Updated the import, `.gitignore`, the ESLint ignore and Jest coverage exclusion, and the path example in CLAUDE.md.
- `tsconfig.build.json` now sets `include: ["src"]` and `rootDir: "./src"`, so a future import from outside `src` fails the build loudly.
- Found and fixed a second bug in `tsconfig.build.json`: `incremental: false`. With `rootDir` set, the `.tsbuildinfo` file landed outside `dist/`, and because `nest-cli` wipes `dist/`, every second `nest build` produced an empty `dist/`.

Verified: two consecutive builds both produce `dist/main.js`, and `start:prod` boots and serves `GET /` and `POST /auth/login` (DB round-trip). Jest and `tsc` pass. The one remaining lint error (`login.dto.ts` missing a final newline) predates this task and is left for REPO-04.

**Problem:** `nest build` emits `dist/src/main.js` because `prisma7.config.ts` and `generated/` are inside the compilation root. `start:prod` runs `node dist/main`, which does not exist.

**Fix:** Restrict `tsconfig.build.json` to `"include": ["src"]`, or set `rootDir`. Make sure the generated Prisma client is still reachable at runtime, because it is imported via `../../generated/prisma/client`. Delete stale `dist/` before verifying.

**Done when:** `pnpm --filter api build && pnpm --filter api start:prod` boots the API.

### CRIT-03 — Align NestJS major versions

**Status:** ✅ DONE (2026-10-12)

**Notes:** All `@nestjs/*` packages are now 12.x. Versions published on the day of the upgrade (core/common/platform-express/testing 12.1.3, jwt 12.0.3, schematics 12.0.7) fell inside pnpm's `minimumReleaseAge` supply-chain window, so pnpm added them to `minimumReleaseAgeExclude`. To avoid weakening that policy, the upgrade uses the latest versions outside the window instead (12.1.2, 12.0.2, 12.0.6), with no exclusions. Gotcha: `@nestjs/core` and `@nestjs/platform-express` declare each other as peers. pnpm resolved that cycle to the newest version regardless of the policy until both were briefly pinned exactly; once the lockfile held 12.1.2, the ranges went back to `^`. Also upgraded `@types/express` to 5 (Nest 12 runs on Express 5) and `@types/node` to 24.

NestJS 12 is entirely ESM-only, including `@nestjs/testing`, so the old per-module mocks could no longer work at all. The app stays CommonJS and loads ESM at runtime through Node's `require(esm)`, with no flags. API tests moved from Jest to Vitest (5.0.2, the same version `packages/ui` uses):

- explicit `vitest` imports in specs, and `jest.fn` replaced by `vi.fn`;
- `vitest.config.mts` and `vitest.config.integration.mts`; `test/jest-e2e.json` removed;
- the backend "e2e" tests (NestJS template naming) were renamed to what they are, API integration tests: `test:e2e` became `test:integration`, and `*.e2e-spec.ts` became `*.integration-spec.ts`. "e2e" is now reserved for browser tests (WEB-11);
- `jest`, `ts-jest` and `@types/jest` removed.

A first iteration kept Jest 30 with `--experimental-vm-modules`. It was dropped in favour of Vitest to avoid an "experimental" flag in the test script; ADR #006 lists it as a rejected alternative. An SWC plugin, which the NestJS docs recommend for Vitest, turned out to be unnecessary: Vite 8's Oxc transformer emits decorator metadata (`design:paramtypes` verified in a throwaway test).

Node engines are now `^22.22.3 || >=24.15` (the strictest of the NestJS 12 CLI tooling, Vitest and the runtime), and `.nvmrc` is set to 24.

The ESM workaround mocks were removed from the auth specs. ADR #004 is marked superseded by the new ADR #006, which records the root cause and the alternatives. CLAUDE.md (convention and tech stack), README and ARCHITECTURE now say Vitest instead of Jest.

Verified:

- `pnpm test` passes (10/10, no mocks, no flags); `test:cov` excludes the generated client; `tsc` and `nest build` pass; `pnpm install --frozen-lockfile` passes pnpm's supply-chain check.
- `start:prod` serves `/`, the auth endpoints (validation and guard behave as before) and Swagger at `/api`.

Out of scope:

- `test:integration` still fails on the bare `'src/prisma/prisma.module'` import, and after that on a missing `DATABASE_URL` because the integration run does not load `.env`. Both predate the task and are covered by API-10.
- Remaining peer warnings, none from `@nestjs/*`, are tracked as REPO-08 and UI-07.

**Problem:** `@nestjs/core` and `@nestjs/common` are 10.4.x, while `@nestjs/jwt`, `@nestjs/config` and `@nestjs/swagger` are 12.x. `swagger@12` requires core/common `^12` as peers. `jwt@12` and `swagger@12` are `"type": "module"` packages, which is the real root cause of the Jest ESM failures described in ADR #004.

**Fix:** Upgrade all `@nestjs/*` packages, plus `@nestjs/cli`, `schematics` and `testing`, to the same major version (12.x). Then check whether the `jest.mock(..., factory)` workarounds are still needed. If not, remove them and the matching rule in CLAUDE.md. Rewrite ADR #004, or add a superseding ADR, so it states the real cause.

**Done when:** `pnpm install` reports no peer-dependency warnings for `@nestjs/*`, the tests pass, the app boots, and ADR #004 and CLAUDE.md match the new reality.

### CRIT-04 — Add the missing `passwordRequired` translation key

**Status:** ✅ DONE (2026-10-12)

**Notes:** Added `validation.passwordRequired` ("Enter your password."). Also did the optional part, so this class of bug now fails at compile time:

- `src/i18n/appConfig.types.ts` types next-intl's `AppConfig.Messages` against `en.json`, so every `t('...')` call is checked.
- Zod errors are translation keys stored as plain strings, which typed `t()` cannot check. Schemas now build them with `validationKey('...')` from `src/i18n/validationKey.ts`, which only accepts keys of the `validation` namespace. Field error types use `ValidationMessageKey`.

Verified:

- With the key temporarily removed, `tsc` fails on `validationKey('passwordRequired')`, and in the browser (headless Chrome via Playwright) the form shows the raw `validation.passwordRequired` and logs `MISSING_MESSAGE`.
- With the key, `tsc` and ESLint pass, and an empty password shows "Enter your password." with no console errors.

**Problem:** `apps/web/app/login/login.schema.ts` uses the error key `passwordRequired`, which does not exist in `messages/en.json`. Submitting an empty password shows a raw key or throws a next-intl error.

**Fix:** Add `validation.passwordRequired`. Optionally make the translation keys type-checked against `en.json` (next-intl `AppConfig` / `Messages` typing) so this class of bug fails at compile time.

**Done when:** Submitting an empty password on `/login` shows a proper message.

### CRIT-05 — Add the `migrate` script and verify the Prisma config file name

**Status:** ✅ DONE (2026-10-12)

**Notes:** Renamed `prisma7.config.ts` to `prisma.config.ts` (`git mv`), so every Prisma CLI command finds it without `--config`. Added `migrate` (`prisma migrate dev`), `migrate:deploy` (`prisma migrate deploy`) and `prisma:generate` (`prisma generate`) to `apps/api/package.json`. Verified against a throwaway `postgres:17-alpine` container with `DATABASE_URL` overridden (the `dotenv/config` import does not override variables already set): `pnpm --filter api migrate` applies `init_player` and creates `players`; on a recreated empty database, `migrate:deploy` applies it too; `prisma:generate` writes the client to `src/generated/prisma`. The CLI prints `Loaded Prisma config from prisma.config.ts`.

**Problem:** CLAUDE.md documents `pnpm --filter api migrate`, but `apps/api/package.json` has no such script. The Prisma config is named `prisma7.config.ts`, while the CLI looks for `prisma.config.ts` by default.

**Fix:** Rename to `prisma.config.ts`, or pass `--config` explicitly. Add `migrate` (`prisma migrate dev`), `migrate:deploy` and `prisma:generate` scripts.

**Done when:** `pnpm --filter api migrate` works on a fresh database.

---

## REPO — Monorepo and tooling

### REPO-01 — Continuous integration (GitHub Actions)

**Status:** ✅ DONE (2026-10-13). First run on `main` (commit `474b2af`) passed: https://github.com/rafalciecwierz/ashen-contracts/actions/runs/38449561953

**Notes:** `.github/workflows/ci.yml` runs one `verify` job on `ubuntu-latest` on push to `main` and on PRs. It uses `actions/checkout@v7`, `pnpm/action-setup@v6` (pnpm version from `packageManager`) and `actions/setup-node@v7` (Node from `.nvmrc`, pnpm store cached). It cancels superseded runs and has read-only `contents` permissions. Steps:

- `pnpm install --frozen-lockfile`;
- generate code: the Prisma client (`prisma:generate`) and the Next.js route types (`next typegen`);
- lint: API and web;
- typecheck: `tsc --noEmit` in API, web and UI;
- test: API unit tests and the Storybook interaction tests in `packages/ui`, which need headless Chromium (`playwright install --with-deps --only-shell chromium`);
- build: API, web and Storybook.

The workflow calls per-workspace commands directly instead of root scripts, because the root scripts skip `packages/*` and there is no `typecheck` script yet. REPO-05 can replace these steps with root scripts.

A fresh clone found two failures that a working copy hides:

- `apps/web` `tsc` fails with `Cannot find name 'LayoutProps'`. Next.js declares that global type in the gitignored `.next/types`, which only exists after `next dev`/`next build`. CI now runs `next typegen` first.
- API lint failed on the missing final newline in `login.dto.ts` (noted in CRIT-02). Fixed here, because CI cannot be green without it. The API `lint` script runs `eslint --fix`, which in CI would silently repair errors and pass, so CI calls it with `--no-fix`. REPO-04 should split it into `lint` and `lint:fix`.

Verified on a fresh clone with no `DATABASE_URL` or `API_URL` set: every step passes (API 10/10 tests, UI 14/14 story tests). The YAML parses; actionlint was not available locally. The README has a CI badge.

Not in CI yet: `test:integration` (broken, API-10), lint for `packages/ui` (no ESLint config there; REPO-04), and caching the Playwright browser download.

**Problem:** There is no CI. Bugs like CRIT-01 and CRIT-02 only show up on someone else's machine.

**Fix:** Add a workflow on `ubuntu-latest` that runs `pnpm install --frozen-lockfile`, lint, typecheck, unit tests and the build for all workspaces, with the pnpm store cached. Use Node from `.nvmrc` (≥ 24.9 is required since CRIT-03). Run it on push to `main` and on PRs.

**Done when:** CI is green on `main`, and README shows a CI badge.

### REPO-02 — `docker-compose.yml` for Postgres and Redis

**Status:** ✅ DONE (2026-10-13)

**Notes:** `docker-compose.yml` was already committed with API-09 (`cf9aaf3`). It defines:

- `postgres:17-alpine` and `redis:8-alpine`, each with a health check and a named volume;
- ports bound to `127.0.0.1` only, so the hard-coded dev credentials are not reachable from the network;
- Redis with AOF persistence, so queued jobs survive a restart (ADR #001), and `maxmemory-policy noeviction`, as BullMQ requires.

This commit adds:

- `apps/api/.env.example`: `DATABASE_URL` now matches the compose database.
- `prisma generate` in the API `postinstall`. A fresh clone showed that `migrate dev` in Prisma 7 no longer generates the client, so `pnpm dev` failed on the missing `src/generated/prisma`. CI no longer needs its own generate step, so that step was removed from the workflow.
- README "Getting started" (compose, `.env` copy, migrate) and the ARCHITECTURE "Local development" section.

Verified on a fresh clone with empty volumes: `docker compose up -d`, then `pnpm install`, `cp .env.example .env`, `pnpm --filter api migrate` and `pnpm dev` all work. Through the web app, `/login` returns 200, and register and login go through the Next.js route handlers to the API and Postgres; login sets the session cookie. Redis reports `noeviction`.

The web app still needs `API_URL`, which was set by hand for the test. Documenting it is REPO-03. Besides the `.env` copy, the "Done when" command sequence therefore needs that one extra variable until REPO-03 lands.

**Problem:** README and ARCHITECTURE promise a one-command local setup, but it is only planned. Redis is needed soon for BullMQ.

**Fix:** Add a compose file with Postgres and Redis (named volumes, health checks), and set the matching `DATABASE_URL` in `.env.example`. Update the README "Getting started" section.

**Done when:** A fresh clone runs end-to-end with `docker compose up -d && pnpm install && pnpm --filter api migrate && pnpm dev`.

### REPO-03 — `.env.example` for `apps/web` and env documentation

**Status:** ✅ DONE (2026-10-13)

**Notes:** `git grep process.env` (excluding generated code) finds 7 variables. All of them are now in an `.env.example` file, each with a comment and a working local default:

- `apps/api/.env.example`: `DATABASE_URL`, `PORT`, `JWT_SECRET` (with an `openssl rand -base64 32` hint), `CORS_ORIGIN`, and `NODE_ENV=development`. Its comment notes that `nest start` does not set `NODE_ENV`, so a deployment must set `NODE_ENV=production`, or Swagger stays exposed.
- New `apps/web/.env.example`: `API_URL`, meant to be copied to `.env.local`. `NODE_ENV` is documented in a comment only, because Next.js sets it itself and warns about non-standard values set in env files.
- `apps/web/.gitignore` keeps ignoring `.env*` but adds `!.env.example` (confirmed with `git check-ignore`). The root and API ignore rules never matched `.env.example`.
- README "Getting started" copies both example files.

Verified on a fresh clone with no variables set in the shell, only the copied example files: migrate, then `pnpm dev`. Through the web app, register and login work, Swagger is served at `/api`, and the API returns `Access-Control-Allow-Origin: http://localhost:3000`. This also closes the `API_URL` gap left open in REPO-02.

**Problem:** `apps/web` needs `API_URL`, but nothing documents it. The API's `.env.example` does not list `CORS_ORIGIN` or `NODE_ENV`.

**Fix:** Add `apps/web/.env.example` and complete `apps/api/.env.example`. Root `.gitignore` must not ignore `.env.example`; `apps/web/.gitignore` currently has `.env*`.

**Done when:** Every env variable read in the code appears in an `.env.example` file.

### REPO-04 — Unified formatting and linting

**Status:** ✅ DONE (2026-10-13)

**Notes (part 1, tooling):**

- **Prettier:** one root config. The API's `.prettierrc` (`singleQuote`, `trailingComma: all`) moved to the root, so its style becomes the repo style. `prettier` is a root devDependency. `.prettierignore` excludes the lockfile, the generated Prisma client, SQL migrations and the vendored agent skills; `.gitignore` is respected too. Root scripts are `format` (`prettier . --write`) and `format:check`, the latter instead of the `pnpm format --check` named in "Done when".
- **API:** moved from ESLint 8 (`.eslintrc.js`) to an ESLint 9 flat config (`eslint.config.mjs`), based on the NestJS starter: `@eslint/js` + `typescript-eslint` `recommendedTypeChecked` (type-aware rules, as before via `parserOptions.project`) + `eslint-config-prettier`. Dropped `eslint-plugin-prettier`: Prettier runs on its own, not as a lint rule. The `lint` script no longer has `--fix`, so `lint:fix` was added and CI no longer needs `--no-fix`. The type-aware rules found three issues, all fixed: a floating `bootstrap()` promise (now `void`), an unnecessary `!` on `DATABASE_URL` (`strictNullChecks` is off), and an `any` server in the integration spec (now `INestApplication<Server>`).
- **Web:** added `eslint-config-prettier` to the existing flat config.
- **UI:** new flat config: `typescript-eslint` `recommended`, `react-hooks`, `storybook` and `eslint-config-prettier`, plus `lint` and `lint:fix` scripts. It covers 19 files, including `.storybook/`, which needs an explicit un-ignore. No findings.
- Root `lint` is now `pnpm --recursive lint`, so it includes `packages/ui`. That part overlaps REPO-05. CI runs `pnpm lint`.
- Stayed on ESLint 9, as the task says, although 10.12 is current and pnpm flags 9 as deprecated. Tried 10: `eslint-config-next@16.3.5` pulls in `eslint-plugin-react@7.37.5`, which crashes on ESLint 10 (`detectReactVersion`). Revisit when `eslint-config-next` supports 10.

Verified: `pnpm lint` passes in all 3 workspaces. `tsc` in all 3, API tests and the API and web builds pass.

**Notes (part 2, formatting commit):** `pnpm format` reformatted 66 files and nothing else. In Markdown it changed notation only, not content: `*emphasis*` became `_emphasis_`, tables are aligned, `[X]` became `[x]`, and headings get blank lines after them. One manual touch-up: Prettier split the Redis `command` array in `docker-compose.yml` across 8 lines, so it is now a plain string (`docker compose config` resolves it to the same argv). CI gained a `pnpm format:check` step. `.prettierignore` now also lists `apps/web/next-env.d.ts`: Next.js regenerates it on `build`/`typegen`, and Prettier reads only the root `.gitignore`, not `apps/web/.gitignore`, so CI would have failed right after `next typegen`.

Verified: `format:check` and `lint` pass; `tsc` in all 3 workspaces, API tests (10/10), UI story tests (14/14), and the API and web builds pass. Follow-up for the user: add this commit's hash to `.git-blame-ignore-revs`, so `git blame` skips it.

**Problem:** The API uses ESLint 8 with the legacy `.eslintrc.js`, while web uses ESLint 9 flat config. There is no shared Prettier config, and quote style is mixed across files.

**Fix:** Add a root Prettier config, migrate the API to an ESLint 9 flat config, add a `format` script at the root, and format the codebase in one dedicated commit.

**Done when:** `pnpm lint` and `pnpm format --check` pass across all workspaces.

### REPO-05 — Root scripts and the TypeScript version

**Status:** ✅ DONE (2026-10-13)

**Notes:**

- **Root scripts:** `build`, `test`, `lint` and `typecheck` are `pnpm --recursive <script>`, so each one runs in every workspace that defines that script (`dev` still targets the apps only). New per-workspace scripts:
  - `typecheck`: `tsc --noEmit` in api, ui and shared, and `next typegen && tsc --noEmit` in web (route types such as `LayoutProps` are generated and gitignored);
  - `test`: `vitest run` in ui (Storybook interaction tests; they need Playwright's Chromium once).
- **`packages/shared`:** got a `tsconfig.json` (strict) and a `typescript` devDependency, so it is now type-checked on its own, not only through the apps that import it.
- **TypeScript:** one version, 5.9.3, from a pnpm catalog (`catalog:` in `pnpm-workspace.yaml`, referenced as `"typescript": "catalog:"` in all 5 package.json files). Before, the root pinned 5.1.3, which `packages/ui` silently used through hoisting, while api and web resolved 5.9.3. The latest TypeScript is 7.0.2, but `typescript-eslint` supports only `<6.1`. Moving to TypeScript 6 remains REPO-08's decision.
- **CI:** now calls `pnpm lint`, `format:check`, `typecheck`, `test` and `build` (plus `build-storybook`). The separate `next typegen` step was dropped, because web's `typecheck` script runs it.

Verified: all five root scripts pass, both in the working copy and on a fresh clone with the change applied. That covers API tests 10/10, UI tests 14/14, and `tsc` in 4 workspaces.

**Problem:** Root `test`, `lint` and `build` only target `apps/*`, so `packages/ui` is skipped. There is no `typecheck` script. Root `typescript` is pinned to `5.1.3`, but `@nestjs/swagger@12` needs at least 5.5.

**Fix:** Include `packages/*` where relevant, add `typecheck` (`tsc --noEmit` per workspace), and align the TypeScript version across workspaces.

**Done when:** `pnpm typecheck` and `pnpm test` cover every workspace.

### REPO-06 — Add a LICENSE

**Status:** ✅ DONE (2026-10-13)

**Notes:** Chose MIT: the most common license for portfolio code, short, and it lets anyone read and reuse the code as long as the copyright notice stays. Added `LICENSE` (standard MIT text, `Copyright (c) 2026 Rafał Ciećwierz`). Set `"license": "MIT"` in all 5 package.json files: the API previously said `UNLICENSED`, the others had no field. Added a "License" section to the README.

**Fix:** Add a `LICENSE` file (e.g. MIT) and set `license` in the package.json files.

### REPO-07 — Adopt Conventional Commits

**Status:** ✅ DONE (2026-10-13)

**Notes:** CLAUDE.md now has a "Commit messages" section: `type(scope): subject [TASK-ID]`, a header of at most 100 characters, how types map to the Keep a Changelog sections, workspace scopes, and an example. It is enforced in two places:

- **Locally:** `@commitlint/cli` with `@commitlint/config-conventional` (`commitlint.config.mjs`) runs in a `commit-msg` hook. The hook comes from `simple-git-hooks` and is installed by the root `prepare` script on `pnpm install`. The package's own postinstall is declined in `allowBuilds`, because pnpm blocks dependency build scripts by default and `prepare` does the same job. `SKIP_SIMPLE_GIT_HOOKS=1` skips the hook in an emergency.
- **CI:** a "Lint commit messages" step, with `fetch-depth: 0`, checks only the commits a push or PR adds. For a new branch or a force-push, where the previous tip is unknown, it checks the latest commit. The SHAs are passed through `env`, not interpolated into the script.

Old history is not rewritten. 35 of the 64 commits predate the convention (`add: ...`, `update: ...`).

Verified: the hook accepts `chore: add MIT license [REPO-06]` and `fix(api): ... [API-09]`, and rejects `add: logout functionality` (type-enum), `Fix: Something` (type-case, subject-case) and a 107-character header. The CI range logic was simulated locally for a known previous tip, an unknown one (`--last`) and a range containing an old `add:` commit, which fails. The REPO-05 commit (102 characters) would fail the new rule, but it is already pushed, so CI never checks it again.

**Problem:** The current `add: ...` messages don't map to Keep a Changelog sections.

**Fix:** Document the convention (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`, `test:` plus a `[TASK-ID]` suffix) in CLAUDE.md. Optionally add commitlint.

### REPO-08 — Resolve remaining peer warnings from the NestJS CLI

**Status:** ✅ DONE (2026-10-13)

**Notes:**

- **webpack:** nothing in the project used it. `ts-loader`, a NestJS starter leftover only needed for the webpack builder (the build uses `tsc`), pulled it in. Removed `ts-loader` together with three other unused starter devDependencies: `ts-node`, `tsconfig-paths` (the Nest CLI ships its own) and `source-map-support`. The lockfile still held the CLI's optional peers (`webpack`, `ts-loader`, `webpack-node-externals`, `tsconfig-paths-webpack-plugin`) from the old resolution, and neither `pnpm dedupe` nor `pnpm update` dropped them. Removing and re-adding `@nestjs/cli` did. An isolated install of `@nestjs/cli` confirmed that pnpm does not install those optional peers on its own.
- **TypeScript 6:** moved the whole repo to **6.0.3** through the catalog (`~6.0.3`). It satisfies `@nestjs/schematics` (`>=6`), stays inside `typescript-eslint`'s supported range (`<6.1`), and is the stepping stone to TypeScript 7 (7.0.2 is out, but `typescript-eslint` does not support it yet). The only breakage was `baseUrl`, deprecated in 6.0 (error TS5101). Instead of `ignoreDeprecations`, removed `baseUrl` from `apps/api/tsconfig.json` and fixed the one import that relied on it (`'src/prisma/prisma.module'` in `auth.module.ts`, an API-10 item). CLAUDE.md's import rule was updated to match.

Verified: `pnpm peers check` reports nothing for `apps/api`. The two remaining issues come from `@storybook/addon-vitest` (vitest 5 vs `^3 || ^4`) and are UI-07's. On TS 6: `typecheck`, `lint` (no unsupported-TS warning), `format:check`, `test` and `build` pass, `nest g service --dry-run` works, the built API boots and serves `GET /` against the compose Postgres, and `test:integration` passes.

**Problem:** Found during CRIT-03. `@nestjs/schematics@12` wants `typescript >=6.0.0`, while 5.9 is installed. `@nestjs/cli@12` wants `webpack ^5.105.4`, while 5.97 is installed through a transitive dependency. Both are dev-time tooling (`nest generate`, and webpack is unused because the build uses `tsc`), so nothing is broken today.

**Fix:** Decide on TypeScript 6 for `apps/api` (or the whole repo, together with REPO-05). Check where the old webpack comes from and whether it can be deduplicated or dropped.

**Done when:** `pnpm peers check` reports no issues for `apps/api`.

---

## AI — AI tooling setup

### AI-01 — Sync CLAUDE.md with the actual codebase

**Status:** ✅ DONE (2026-10-14)

**Notes:** Of the listed problems, the `migrate` command (CRIT-05), the file naming (CRIT-01) and Jest (CRIT-03) were already fixed by earlier tasks. Changes in this task:

- Fixed the `_components/` example path (`app/play/_components/`, not `src/app/...`). Stated that `src/components/` does not exist yet and is created with the first shared component. Documented where code lives in `apps/web` (`app/` for routes and BFF handlers, `src/` for modules, imported as `@/src/...`).
- Tech stack: now lists only what is installed, with major versions (Next.js 16, NestJS 12, Prisma 7, TypeScript 6, Tailwind v4, next-intl, Zod, Radix UI), the tooling, and the local infra. Redis/BullMQ, Socket.io and Cypress are listed as planned, because none of them is installed. Testing now describes the three Vitest setups.
- Replaced the `[Add naming conventions...]` placeholder with the actual API naming (camelCase plus the Nest role suffix, `.spec.ts`, `test/*.integration-spec.ts`), checked against every file in `apps/api/src`. Web naming now also covers `packages/ui` and stories.
- Added the rule from this task: update the relevant `docs/` file in the same commit when architecture or conventions change.
- Commands: added `docker compose up -d`, noted what `pnpm install` also does, and documented `migrate:deploy`. "Where to find more context" now also points to `ARCHITECTURE.md` and `REFACTOR.md`.
- "Current status": filled in, as a list so the lines don't run together.

Verified with a script: every path in backticks exists, except the planned `src/components/`, which the text marks as such. Every command exists (`pnpm --filter ui` resolves `@ashen-contracts/ui`), and all of them ran during the earlier tasks. `apps/web/CLAUDE.md` / `AGENTS.md` are generated by Next.js and were left alone.

**Problem:** CLAUDE.md is out of date in several places:

- It says `src/app/play/_components/`, but the code has `app/play/_components/`.
- The naming convention does not match the files in git (see CRIT-01).
- It lists a `migrate` command that does not exist.
- "Current status" still has `[update me]` placeholders.
- It says Jest is used for unit tests, but `packages/ui` uses Vitest.

AI agents trust CLAUDE.md more than the code, so drift here produces wrong code.

**Fix:** Correct every statement. Add a rule: _"When a change alters architecture or conventions, update the relevant `docs/` file (spec, ADR, CLAUDE.md) in the same commit."_ Point to `docs/REFACTOR.md`.

**Done when:** Every path and command in CLAUDE.md exists and works.

### AI-02 — Project `.claude/settings.json` with hooks and permissions

**Status:** ✅ DONE (2026-10-14)

**Notes:** Added a committed `.claude/settings.json` (with `$schema` for editor validation) and `.claude/hooks/formatEditedFile.mjs`:

- **Hook:** `PostToolUse` on `Edit|Write` runs the script, which reads the edited path from the hook's stdin JSON. It runs Prettier (`--ignore-unknown`, so `.prettierignore` applies), then `eslint --fix` from the nearest workspace that has an `eslint.config.mjs`. It skips files outside the repo and in `node_modules`, and it never blocks: leftover lint errors are for `pnpm lint` and CI. The script is in Node instead of a `jq` one-liner, so it needs no extra tool and stays readable. It takes about 2.6 s per API file, because the type-aware lint dominates.
- **Deny:** `Read(**/.env)`, `.env.local`, `.env.*.local`, `.env.development`, `.env.production`, `.env.test`. Each name is listed explicitly, because a broad `.env*` deny would also block `.env.example`, and deny rules beat allow rules.
- **Allow:** `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, and `git status` / `git diff` / `git log` (the last one added as another read-only command).

Verified:

- Pipe test: a file with double quotes, bad indentation and `let` came back with single quotes, fixed indentation and `const`.
- Live: an Edit that wrote `return "Hello World!"` with wrong indentation was reformatted immediately (empty `git diff`).
- The Read tool on a dummy `.env.test` (fake content, deleted afterwards) was refused with "denied by your permission settings".
- `jq` and Prettier accept the JSON.

Limitation: `Read(...)` deny rules govern Claude's file tools. A shell command such as `cat .env` was also refused in the test session, but it is unclear whether this rule or the session's permission mode refused it. For a hard guarantee, enable the Bash sandbox, which applies `Read` deny rules to shell commands too. That is a user-level choice, not part of this repo.

**Fix:** Add a committed `.claude/settings.json` with:

- a `PostToolUse` hook that runs Prettier and ESLint `--fix` on edited files;
- `deny` rules for reading `.env*` files;
- an allowlist for safe commands (`pnpm test`, `pnpm lint`, `pnpm typecheck`, `git status`, `git diff`).

**Done when:** Edits made by Claude come out formatted, and `.env` contents cannot be read by the agent.

### AI-03 — Project skills or slash commands for repeated workflows

**Status:** ✅ DONE (2026-10-14), partly: `implement-feature` and `release` are deferred to AI-08 and AI-09.

**Notes:** A hybrid of our own skills for project-specific procedures and a few well-made third-party ones for general techniques. All of them are files in `.claude/skills/`, so they are versioned and reviewed like code.

- **Own:**
  - `refactor-task <ID>`: the process used for this backlog (one task, verify, preferably on a fresh clone, notes in the paragraph format, no commit, Conventional Commits message). It replaces what had lived only in the agent's private memory, which was deleted to keep a single source of truth.
  - `adr`: appends to `DECISIONS.md` in its format, never rewrites, and supersedes by a new entry. When to offer an ADR at all follows three criteria adapted from mattpocock/skills (hard to reverse, surprising, a real trade-off).
- **Third-party** from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT), pinned at `49dd158`: `grill-me` + `grilling` (round-based interview over a decision tree; `grill-me` is user-only), `tdd` (agree on seams first, vertical slices, no tautological tests, mock only at system boundaries) and `diagnosing-bugs` (build a red-capable loop before forming hypotheses). Each folder has the verbatim `LICENSE` (the MIT condition) and a `NOTICE.md` with the source commit and the changes. The changes: references to `GLOSSARY.md`/ADR files now point to `docs/features/` and `DECISIONS.md`, and references to skills not installed here (`codebase-design`, `code-review`) were removed. These folders are in `.prettierignore`, so they stay byte-identical to upstream apart from the documented edits.
- **Not taken:**
  - `domain-modeling` / `grill-with-docs`: they write ADRs as separate `docs/adr/0001-*.md` files in a minimal format, and the model can trigger them on its own, so they would fork the ADR log.
  - The issue-tracker workflow (`setup`, `to-tickets`, `triage`, `implement-spec`): this repo uses `docs/features` and REFACTOR.md instead.
  - Installing through the plugin (it auto-updates prompts without review) or `npx skills add` (it may write copies for several agents, which is the clutter AI-04 removes).
- CLAUDE.md "Where to find more context" lists the skills.

Verified: every SKILL.md has valid frontmatter whose `name` matches its folder. The diff against upstream shows only the documented edits (`grilling` is byte-identical). `pnpm format:check` passes.

**Fix:** Add these to `.claude/skills/`:

- `implement-feature`: reads a `docs/features/*.md` spec, implements it, and ticks off its "Tests to write" list;
- `adr`: appends a DECISIONS.md entry in the defined format;
- `release`: moves CHANGELOG `[Unreleased]` to a version, ticks ROADMAP, and creates the git tag;
- `refactor-task <ID>`: does a task from this file and updates its status.

### AI-04 — Trim the Prisma agent skills

**Status:** ✅ DONE (2026-10-15)

**Notes:** All Prisma skills were removed instead of trimmed, and nothing syncs skills any more. The problem statement was wrong about the mechanism: `prisma skills sync` is not a command in the installed Prisma CLI (7.10.0 prints `Unknown command "skills"`), and `|| exit 0` hid that failure on every install. The skills on disk came from a one-off `npx skills add prisma/skills` on 2026-09-23 (that tool's lockfile is `skills-lock.json`), went into five agent folders (`.agents`, `.claude`, `.cursor`, `.devin`, `.windsurf`), were gitignored, and were never updated. A fresh clone got none of them. Changes:

- `postinstall` is now just `prisma generate`, and `apps/api/skills-lock.json` is removed.
- The agent folders' entries were removed from `apps/api/.gitignore` and `.prettierignore`, so a future stray install shows up in `git status`. The local copies were deleted.
- Deviation from the task: vendoring the "relevant" skills was tried first. `prisma-cli`, `prisma-client-api` and `prisma-upgrade-v7` were copied verbatim from prisma/skills `be16a87` into `apps/api/.claude/skills/`, without `prisma-postgres`, which covers the hosted Prisma Postgres product, not PostgreSQL. That approach was dropped after review: the agent already knows the Client API, the v7 migration is finished, the project uses one model with simple queries, and the copies would go stale with every Prisma release. The project-specific Prisma 7 knowledge is in CLAUDE.md and ADR #008.
- New ADR #014 records the policy: only reviewed, committed skills for the project's own procedures, and no vendor reference skills.

Verified with the vendored variant on a fresh clone: `pnpm install --frozen-lockfile` passes, and `postinstall` generates the Prisma client and creates no agent folders. The final variant only removes those files on top of that, so the same holds; `pnpm format:check` passes.

**Problem:** The `postinstall` hook (`prisma skills sync`) installs 9 skills into 4 agent directories. Several are irrelevant (`prisma-mongodb-upgrade`, `prisma-compute`, `prisma-driver-adapter-implementation`) and only add noise to the context.

**Fix:** Keep only the relevant skills (CLI, client API, Postgres, upgrade-v7), and decide whether `postinstall` should still sync skills.

### AI-05 — MCP configuration (`.mcp.json`)

**Status:** ✅ DONE (2026-10-15)

**Notes:** A project `.mcp.json` with two servers. Claude Code asks each user to approve project servers on first use. They are deliberately not pre-approved in `.claude/settings.json`, so a fresh clone never starts third-party processes on its own.

- **`next-devtools`** (`next-devtools-mcp@0.4.0`): discovers a running Next.js 16 dev server and proxies its built-in `/_next/mcp` endpoint (`get_errors`, `get_logs`, `get_page_metadata`, routes). Its anonymous telemetry is switched off in the server's `env` (`NEXT_TELEMETRY_DISABLED=1`), so nobody's machine reports usage without being asked. Since 0.4.0 its `nextjs_docs` tool only points to the docs Next.js bundles in `node_modules/next/dist/docs/`, and `browser_eval` only points to Vercel's `agent-browser` CLI, which is not installed because the Playwright server covers that.
- **`playwright`** (`@playwright/mcp@0.0.83`): a headless, isolated (in-memory profile) Chromium. Screenshots, snapshots and console logs go to `.playwright-mcp/`, which is gitignored.
- Both run through `pnpm --silent dlx` with exact versions, more than two weeks old, instead of `npx …@latest` as the vendors suggest. Changes to the agent's tooling are then reviewed like dependency bumps (ADR #014). `pnpm` is the repo's package manager anyway, and `npx` failed on the author's machine (root-owned files in `~/.npm`). `--silent` keeps pnpm's output off stdout, which the stdio protocol uses.
- Prisma MCP was not added, for the same reason as the skills in AI-04: the CLI covers it.
- Deviation from ADR #015's "one Playwright version": the MCP server bundles its own Playwright (1.64 alpha) and browser revision. It is agent tooling run by `dlx`, not a project dependency, so the catalog cannot cover it. It needs a one-time `pnpm dlx @playwright/mcp@0.0.83 install-browser chrome-for-testing`, now in CLAUDE.md. Gotcha: that install deleted the Storybook tests' `chromium_headless_shell-1243`, because Playwright removes revisions it believes are unused. Re-running `pnpm --filter @ashen-contracts/ui exec playwright install --only-shell chromium` restored it, and after that both revisions stay side by side.
- CLAUDE.md "Tech stack" lists the servers. The `refactor-task` skill's verification step mentions them for UI changes.

Verified with a stdio probe that starts each server exactly as `.mcp.json` defines it, completes the MCP handshake and calls a tool. Against a running `pnpm dev`, `nextjs_index` found the server on port 3000, and `get_errors` returned a hydration mismatch on `/`. Its diff showed only `bis_skin_checked` attributes, injected by a browser extension, not an app bug: the Playwright server's clean browser loaded `/login` and `/register` with no console errors and produced a correct screenshot. `pnpm --filter @ashen-contracts/ui test` passes (14/14) after the browser restore, and `pnpm format:check` passes. Found along the way: the page title is still "Create Next App", already covered by WEB-07.

**Fix:** Add a project `.mcp.json` with the Next.js DevTools MCP (Next 16) and the Playwright MCP, so the agent can inspect runtime errors and verify the UI. Prisma MCP is optional.

### AI-06 — AI code review in CI

**Status:** ✅ DONE (2026-10-15)

**Notes:** A separate workflow, `.github/workflows/claude-review.yml`, so the review never blocks or slows the `ci.yml` gate. Decisions:

- **Trigger:** `pull_request` `opened`, `reopened` and `ready_for_review`. Drafts are skipped. `synchronize` is left out, so each PR gets one review and the cost stays predictable; closing and reopening the PR asks for another. PRs from forks are skipped, because they get no secrets and the action refuses authors without write access anyway.
- **Credentials:** the step reads both `ANTHROPIC_API_KEY` (billed per token) and `CLAUDE_CODE_OAUTH_TOKEN` (`claude setup-token`, uses a Claude subscription). The action accepts whichever one is set, so the choice is made by creating a secret, not by editing the workflow. Without either secret, the job prints a notice and skips the review instead of failing, so forks and fresh clones stay green. With the OAuth token, the action cannot classify buffered inline comments (that needs the API key) and posts them all.
- **GitHub access:** the workflow's own `GITHUB_TOKEN` with `contents: read` and `pull-requests: write`, instead of installing the Claude GitHub App, which asks for write access to contents and issues too. Comments appear as `github-actions[bot]`.
- **Tools:** `Read`, `Glob`, `Grep`, `gh pr view/diff/comment` and the inline-comment MCP tool only. No Edit, Write or arbitrary Bash, and `--max-turns 40` with a 15-minute timeout caps a runaway run. The action restores `.claude/` and `CLAUDE.md` from the base branch, so a PR cannot rewrite its own review instructions.
- **Prompt:** CLAUDE.md is the standard, with ADRs, ARCHITECTURE and the feature specs as context. It asks for bugs, security (including client-trusted resource or time values), convention and ADR violations, and tests CLAUDE.md requires, most severe first. Anything CI already checks, praise and nitpicks are excluded.
- **Pinning:** `anthropics/claude-code-action` is pinned to the commit of v1.0.238 (2026-09-30), the newest release at least two weeks old, as in AI-05. A commit SHA rather than a tag, because this third-party action receives a secret and a token that can write to PRs. GitHub's own actions stay on major tags, as in `ci.yml`.
- The model is left at the action's default, so the workflow does not name a model ID that goes stale.

Verified with actionlint 1.7.7 (both workflows pass, including the use of `secrets` in job-level `env`) and `pnpm format:check`. The inputs, the `GITHUB_TOKEN` override, the either-secret check and the inline-comment tool were checked against the action's `action.yml` and source at the pinned commit. Not verified: a real run. That needs a repository secret and a PR, which the user does (see the CLAUDE.md "Tech stack" line). The README section on how AI is used in the project is AI-07.

**Depends on:** REPO-01

**Fix:** Add `anthropics/claude-code-action` for PR reviews, guided by CLAUDE.md conventions.

### AI-07 — README section: "How I use AI in this project"

**Status:** ✅ DONE (2026-10-16)

**Notes:** A new README section, placed after "Tech stack & why" and written for a recruiter or interviewer. It covers every point from the task: specs in `docs/features` (including "Tests to write"), CLAUDE.md and the ADRs as shared context with the same-commit sync rule, the `.claude/settings.json` hook and permission rules (ADR 013), the skills with mattpocock attribution (ADR 014), and the MCP servers (AI-05), which the task predates. "What is reviewed by hand" became a "What stays with me" list: commits, decisions, and CI plus the comment-only AI review (AI-06) as the gate. Every file and link in the section was checked to exist, and each statement was checked against the setup files and ADRs. The README's existing claims (e.g. Cypress in the tech stack table) were left alone, because fixing them belongs to DOC-02.

**Fix:** Explain the setup openly: spec-driven development via `docs/features`, ADRs as shared context, CLAUDE.md, hooks and skills, and what is reviewed by hand. This is a deliberate portfolio differentiator.

### AI-08 — `implement-feature` skill

**Status:** ✅ DONE (2026-10-16)

**Notes:** Written ahead of the planned "right before character creation", at the user's request. `.claude/skills/implement-feature/SKILL.md` follows the four steps above, with two decisions from the user:

- **One commit per stage, on a feature branch** (`feat/<spec-name>`, created by the skill if on `main`): first the spec with its open decisions settled (`docs:`), then each slice. The skill stops after each stage and waits for the user to commit. Slices default to API, then web, and the plan may split a large side further.
- **Open decisions are found in the spec text** (specs have no dedicated section: "suggest", "sketch", "finalize when", content missing from GAME_DESIGN, conflicts with an ADR), settled through `grilling`, and written back into the spec, so it describes what is built.

CHANGELOG, ROADMAP and the CLAUDE.md status go into the last slice's commit, per the docs-in-sync rule. Listed in CLAUDE.md and the README's AI section. Deviation from "Done when": the user decided the task is writing the skill, not trying it out. The skill gets its first real run, and the adjustments that brings, with character creation, once the rest of the backlog is done.

**Depends on:** AI-03

**Fix:** A skill that implements a `docs/features/*.md` spec in stages, not autonomously:

1. Read the spec, GAME_DESIGN, DECISIONS and ARCHITECTURE.
2. Present a plan and resolve the spec's open decisions with the user (via `grilling`).
3. Implement in vertical slices (API, then web) with tests from "Tests to write" (via `tdd`).
4. Update CHANGELOG `[Unreleased]`, ROADMAP and, if warranted, an ADR. Never commit.

Write it right before character creation and refine it on that first feature.

**Done when:** Character creation was built with it, and the skill was adjusted with what that revealed.

### AI-09 — `release` skill

**Status:** ✅ DONE (2026-10-16)

**Notes:** `.claude/skills/release/SKILL.md`, user-only (`disable-model-invocation: true`), invoked as `/release 0.1.0`. Three steps: check, prepare, hand over. Decisions:

- **Checks before any edit:** semver higher than the newest tag, a clean `main` that matches `origin/main`, every item of the ROADMAP version ticked (ROADMAP requires complete vertical slices; patch releases skip this), a non-empty `[Unreleased]`, and lint, format, typecheck, tests and build passing. CI status is confirmed by the user, because `gh` isn't installed here.
- **CHANGELOG:** entries move to `## [x.y.z] - date`, empty sections are dropped, and Keep a Changelog link references (`[Unreleased]` compare, the version's release or compare link) are added. ROADMAP gets the ✅ marker and a "Log" line, and CLAUDE.md "Current status" is updated, all in one `chore: release vX.Y.Z` commit.
- **`package.json` versions are not bumped.** Every workspace is private and never published, and they already disagree (root and web 0.1.0, api 0.0.1, packages 0.0.0). The tag and CHANGELOG are the version record.
- **Printed commands:** an annotated tag (`git tag -a`), and `git push origin vX.Y.Z` instead of the task's `git push --tags`, which would push every local tag. A note covers a protected `main` (tag the merge commit).

Listed in CLAUDE.md and the README's AI section. Deviation from "Done when": as with AI-08, the user decided the task is writing the skill; its first run is the v0.1.0 release. The commented-out `[0.1.0]` template in CHANGELOG.md, which lists planned features rather than shipped ones, was left alone: the skill builds the section from `[Unreleased]`, so the template can go once v0.1.0 is cut.

**Fix:** A user-only skill (`disable-model-invocation: true`) that moves CHANGELOG `[Unreleased]` to a version, ticks ROADMAP, and prints the `git tag` / `git push --tags` commands for the user to run. It never tags or pushes itself.

**Done when:** v0.1.0 was released with it.

---

## DOC — Documentation drift

### DOC-01 — Update `docs/features/01-auth.md` to match the implemented auth

**Status:** ✅ DONE (2026-10-15)

**Notes:** Rewrote the spec against the code, keeping its structure. The "Token storage — open decision" section became "Session: BFF and httpOnly cookie", marked as resolved by ADR #005: the three route handlers (`register`, `login`, `logout`), `getCurrentUser()` for Server Components, the cookie flags, and the server-only `API_URL` (no `NEXT_PUBLIC_` variant). The spec also had drifted beyond what the task named, so these were brought in line too: the 7-day expiry is now decided, not a placeholder; `POST /auth/register` returns `{ id, email }` and issues no token; register redirects to `/login?registered=true`, and login to a safe `?redirect=` target or `/play`, not `/`; `/play` is protected and logout exists; the endpoints list the error `code`s; `Input` is built. The "Tests to write" list now marks which tests exist and points the missing ones to API-11, WEB-10 and WEB-11, and the edge cases point to API-07 (login timing) and API-08 (validation errors have no `code`). A `Status` field and a "Deviations from spec" section are left for DOC-03. The ADR #005 text and the comments in `src/http/endpoints.ts` say `src/app/api/**`, while the route handlers live in `app/api/`; the spec uses the real path, and WEB-01 (moving `app/` into `src/app/`) makes the others correct, so they were left alone. Verified by reading every file the spec describes (API auth module, DTOs, guard, BFF route handlers, `src/http`, pages, shared types, `.env.example`), a repo-wide search for `localStorage` and `NEXT_PUBLIC_API_URL` (only ADR #005 mentions them now, as history), and `pnpm format:check`.

**Problem:** The spec still describes localStorage, a Bearer token sent from the client, and `NEXT_PUBLIC_API_URL`. All of that was rejected in ADR #005.

**Fix:** Describe the BFF, the httpOnly cookie and `API_URL` as implemented, and mark the "open decision" as resolved, linking to ADR #005.

### DOC-02 — Fix small inconsistencies across docs

**Status:** ✅ DONE (2026-10-16)

**Notes:** All four points, with two deviations:

- CHANGELOG: the BFF path is now `apps/web/app/api/auth/**`, and the JWT Guard bullet is a top-level item with `@Public()` in code formatting.
- ROADMAP: "Navbar" was only half done. The navbar on `/play` (logo, user menu with logout) exists, but no public page has one with login/register links. The item was split into those two, and only the first is ticked.
- Cypress → Playwright in README (tech stack table), CLAUDE.md ("Planned": Playwright e2e in `apps/e2e`) and ARCHITECTURE (Testing, marked as planned, auth flow first).
- `errors.ts`: the reference to a non-existent ADR was replaced with the actual reason (the package ships raw `.ts` with no build step). No ADR was written, because SHARED-01 plans runtime code in `packages/shared` (shared constants or Zod schemas), which would reverse the decision soon. A note for that was added to SHARED-01.

Verified: `git grep -i cypress` now finds Cypress only in the lockfile (a Storybook peer dependency), the ADR that rejected it, and this file. `pnpm format:check`, `pnpm lint` and `pnpm typecheck` pass.

**Fix:**

- CHANGELOG: change `src/app/api/auth/**` to the real path, and fix the formatting of the `-JWT Guard` bullet.
- ROADMAP: tick "Navbar" (it is already committed).
- ARCHITECTURE, README and CLAUDE.md: replace Cypress with Playwright as the e2e tool (decided in DECISIONS.md #015).
- `packages/shared/src/types/errors.ts`: remove or fix the reference to a non-existent "type-only shared" ADR, or write that ADR.

### DOC-03 — Status field in feature specs

**Status:** ✅ DONE (2026-10-17)

**Notes:** Every spec in `docs/features/` now has a `**Status:**` line under its title (the same bold-field style as this file) and a "Deviations from spec" section at the end. `01-auth.md` is `done`; the other four are `planned`, with "None yet" as their deviations. The auth deviations are measured against the spec as first written (before DOC-01): `localStorage` replaced by the BFF and httpOnly cookie (ADR #005), register returning `{ id, email }` instead of a JWT, and the login redirect going to `/play` instead of `/`. Auth is marked `done` even though some of its tests are missing, because the ROADMAP ticks it and the missing tests already have tasks; a "Known gaps" bullet points to API-07, API-08, API-11, WEB-10 and WEB-11 so the status doesn't overclaim. Beyond the task text: the `implement-feature` skill now sets the status (`in progress` once the spec's decisions are committed, `done` in the last slice) and requires a deviation line whenever a slice changes the spec, because otherwise nothing keeps the field current. README ("Specs before code") and CLAUDE.md ("Where to find more context", which also said `docs/features/` only held the feature currently being built) mention the field. Verified with `pnpm format:check` and by reading the auth deviations against the DOC-01 diff (`git show 7d77571`).

**Fix:** Add `Status: planned | in progress | done` and "Deviations from spec" to each `docs/features/*.md`.

---

## API — Backend (NestJS)

### API-01 — Enable strict TypeScript

**Status:** ✅ DONE (2026-10-17)

**Notes:** `apps/api/tsconfig.json` now sets `"strict": true` with `"strictPropertyInitialization": false`. The explicit opt-outs were removed rather than flipped: `strictNullChecks`, `noImplicitAny` and `strictBindCallApply` (all part of `strict`), and `forceConsistentCasingInFileNames: false` (a NestJS starter leftover; the TypeScript default is `true`, which guards the kind of casing bug fixed in CRIT-01). `noFallthroughCasesInSwitch` is not part of `strict` and was left as it was. Deviation from the task text ("fix the resulting errors"): full strict produced only four errors, all `strictPropertyInitialization` on the fields of `LoginDto` and `RegisterDto`. The first fix, the definite-assignment `!` on every DTO field, was dropped in review: in Nest the DTOs are the only classes with uninitialized fields, so the check would only ever add `!`s. That check is off instead, matching what `nest new --strict` generates since NestJS 12. DTO fields stay plain, and the reasoning, including the research into both options, is in `docs/DECISIONS.md` #016, with a convention line in CLAUDE.md. The tsconfig has no `include`, so `tsc --noEmit` also type-checks the unit and integration specs. Strict mode found no real bug in the current code. Its value is `strictNullChecks` for the code still to come. Verified: `pnpm --filter api typecheck`, `lint`, `test` (10 unit tests) and `build` pass, and so does `pnpm format:check`. The integration tests were not run, because the change only affects types. The ESLint config still has `@typescript-eslint/no-explicit-any` off, which leaves a loophole in `noImplicitAny`. Tightening lint rules is not part of this task.

**Problem:** `apps/api/tsconfig.json` sets `strictNullChecks: false` and `noImplicitAny: false`.

**Fix:** Set `"strict": true` and fix the resulting errors.

**Done when:** `tsc --noEmit` passes in strict mode.

### API-02 — Harden the global `ValidationPipe`

**Status:** ✅ DONE (2026-10-17)

**Notes:** The pipe moved from `app.useGlobalPipes()` in `main.ts` to an `APP_PIPE` provider in `AppModule`, with `whitelist`, `forbidNonWhitelisted` and `transform` as the task says. It uses `useValue` because the options are fixed and the pipe needs no injected dependencies. A new `test/auth.integration-spec.ts` checks that `POST /auth/register` and `POST /auth/login` return 400 for a body without `email`, without `password`, or with an unknown field. These requests never reach `AuthService`, so the tests need no database. Red check: with the old `app.module.ts` and `main.ts`, all six tests fail with 500 instead of 400. That is the review finding itself: the request reached the service with `undefined` fields. Before enabling `forbidNonWhitelisted`, the web app's payloads were checked: the BFF passes the body through, and the forms send only `email` and `password` (`confirmPassword` stays in the browser), so the web app is unaffected. Verified: `pnpm --filter api typecheck`, `lint`, `test`, `test:integration` (7 tests) and `build` pass, and so does `pnpm format:check`. The built API was also run against the compose Postgres: register 201, login returns a token, wrong password 401 with its `code`, missing `email` 400, extra field 400, `GET /auth/me` without a token 401. `transform: true` therefore doesn't break the controllers. The run left one `api02-…@example.com` player in the local dev database. Docs: the auth spec (edge cases, tests, where the pipe lives), the CLAUDE.md convention line, and a CHANGELOG entry. ADR #016 says the pipe must stay global, and an `APP_PIPE` is global, so the ADR is unchanged. Left for other tasks: validation errors still have no `code` (API-08), and `test:integration` still isn't in CI (REPO-01, API-10).

**Problem (added 2026-10-17, found in the API-01 review):** the pipe is registered only in `main.ts` (`app.useGlobalPipes(...)`), so an app built from `AppModule` in tests (`createNestApplication()` in `test/app.integration-spec.ts`) has no validation: a body without `email` reaches the service as `undefined`. Since API-01 (`docs/DECISIONS.md` #016), the validation is the only guarantee that DTO fields are set, so tests must run with it.

**Fix:** Register the pipe as an `APP_PIPE` provider in `AppModule` instead of in `main.ts`, so every app built from the module (production and tests) gets it. A shared `configureApp(app)` was considered, but every test would have to remember to call it. Use `new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`. Add integration tests confirming that unknown fields are rejected and that a register/login body without `email` or `password` returns 400.

### API-03 — Validated configuration via `@nestjs/config`

**Status:** ✅ DONE (2026-10-17)

**Notes:** `ConfigModule.forRoot({ isGlobal: true, validate: validateEnv })` in `AppModule`. The schema is in `src/config/env.schema.ts`, exports an `Env` type, and is read through `ConfigService<Env, true>` with `{ infer: true }`. Choices the task left open:

- **Zod over Joi:** the web app already uses Zod 4 (the same 4.6.5 is now an API dependency, one copy in the lockfile), so the repo keeps one validation library.
- **`NODE_ENV` is required, with no default:** a default of `development` would make a deployment that forgets it fail open again.
- **`JWT_SECRET` needs at least 32 characters** (256 bits, the HS256 key size).
- **`PORT` and `CORS_ORIGIN` keep their old defaults** (3001, `http://localhost:3000`).
- **Error output:** `validateEnv` throws `z.prettifyError` output, which names each invalid variable and never prints its value.

`JwtModule.registerAsync` and `PrismaService` take their values from `ConfigService`. `main.ts` no longer imports `dotenv/config` (`dotenv` stays, because `prisma.config.ts` uses it) and reads nothing from `process.env`. Swagger moved to `src/setupSwagger.ts`, which serves `/api` only when `NODE_ENV === 'development'`. It takes `NODE_ENV` as a parameter, so a test can call it the way `main.ts` does. The `.env.example` comments explain the validation, the required `NODE_ENV` and the secret length. CLAUDE.md has a convention line (read env through `ConfigService`, declare it in the schema), and the CHANGELOG has an entry.

Tests:

- `env.schema.spec.ts`: valid env with defaults, `PORT` coercion, each required variable missing, a `prod` typo, a short secret.
- `test/swagger.integration-spec.ts`: `/api` returns 200 in `development` and 404 in `production` and `test`. Red check: with the old rule (anything but `production`), the `test` case fails.
- `vitest.config.integration.mts` now sets dummy env values for the integration run (they override `apps/api/.env`).
- `prisma.service.spec.ts` gets a `ConfigService` with a dummy `DATABASE_URL`. Its rewrite stays with API-10.

Verified:

- `pnpm --filter api typecheck`, `lint`, `test` (17), `test:integration` (10) and `build` pass, and so does `pnpm format:check`.
- The built API, started outside `apps/api` so no `.env` is loaded, exits with a clear error for a missing `JWT_SECRET`, `NODE_ENV=prod`, and a missing `NODE_ENV`.
- With a valid env against the compose Postgres, `production` serves no `/api` (404) and `development` does (200). In both, register, login and `GET /auth/me` work, so the JWT secret and the database URL come through `ConfigService`, and CORS keeps its default origin.
- Breaking for existing local setups: a `.env` without a valid `NODE_ENV` (or with a secret shorter than 32 characters) now stops the API. The owner's own `.env` failed on `NODE_ENV` and has to be updated from `.env.example`.

**Problem:** `@nestjs/config` is installed but unused. `JWT_SECRET` is read from `process.env` at import time with no validation. A missing secret only fails at the first login.

**Problem (added 2026-10-13, found in REPO-03):** Swagger is fail-open. `main.ts` enables it whenever `NODE_ENV !== 'production'`, so a missing or mistyped value (e.g. `prod`) exposes the API docs in production. `nest start` does not set `NODE_ENV`.

**Fix:** Use `ConfigModule.forRoot({ isGlobal: true, validate })` with a Zod or Joi schema covering `DATABASE_URL`, `JWT_SECRET`, `PORT` and `CORS_ORIGIN`. Switch to `JwtModule.registerAsync` using `ConfigService`, and remove `import 'dotenv/config'` from `main.ts`. Also:

- add `NODE_ENV` to the schema as an enum (`development | production | test`), so a typo stops the app at startup;
- make Swagger fail-closed: enable it only when `NODE_ENV === 'development'`, never just because the value is not `production`;
- update the `NODE_ENV` comment in `apps/api/.env.example`.

**Done when:** The app refuses to start with a clear error when a required variable is missing or `NODE_ENV` is invalid, and a test confirms that `/api` (Swagger) returns 404 unless `NODE_ENV=development`.

### API-04 — Handle the duplicate-email race in `register`

**Status:** ✅ DONE (2026-10-17)

**Notes:** `register` catches `Prisma.PrismaClientKnownRequestError` with code `P2002` on `create` and throws the same 409 `EMAIL_ALREADY_REGISTERED` as the existing check, built by one `emailAlreadyRegistered()` helper. Any other error is rethrown. The `findUnique` check stays as a fast path, because it skips the bcrypt hash for an email that is already taken; a comment says the unique index is the real guard. Not checking `meta.target`: `email` is the only unique column a `create` can collide on (`id` is a generated UUID). Two unit tests: a `P2002` from `create` gives `ConflictException` with the right `code` (red check: it fails on the old service), and any other error is rethrown unchanged.

Reproduced and verified against the compose Postgres with the built API, firing 10 rounds of two concurrent registrations for the same email. Before: every round returned 201 and 500, with 20 `P2002` lines in the log (the bcrypt hash between the check and the insert makes the window wide). After: every round returned 201 and 409, with no `P2002` in the log. `pnpm --filter api typecheck`, `lint`, `test` (19), `test:integration` (10) and `build` pass, and so does `pnpm format:check`. The auth spec's edge case and the CHANGELOG mention the concurrent case.

Also in this change, a follow-up to API-03 that the owner asked for: the `JWT_SECRET` placeholder in `apps/api/.env.example` was shortened to 30 characters (committed separately), so a copied `.env` fails validation until a real secret is set. The README "Getting started" block now has an `openssl rand -base64 32` step, and the `.env.example` header and comment say the placeholder is too short on purpose. Verified: a `.env` copied from the example stops the API with "Too small: expected string to have >=32 characters → at JWT_SECRET", and with a generated secret the API starts.

**Problem:** The `findUnique` → `create` sequence is not atomic. Two concurrent requests produce a Prisma `P2002` error, which surfaces as a 500 instead of a 409.

**Fix:** Catch `P2002` on `create` and map it to `ConflictException` with `EMAIL_ALREADY_REGISTERED`. Add a unit test for it.

### API-05 — Normalize email addresses

**Status:** ✅ DONE (2026-10-18)

**Notes:** A `@NormalizeEmail()` property decorator (`src/auth/decorators/normalizeEmail.decorator.ts`, a `class-transformer` `@Transform`) trims and lowercases `email` in `RegisterDto` and `LoginDto`. It runs before `@IsEmail()`, because the global `ValidationPipe` (`transform: true`) transforms the body before validating it, so `' Test@X.com '` is accepted and reaches `AuthService` as `test@x.com`. A non-string is passed through unchanged for `@IsEmail()` to reject. One shared decorator instead of two inline `@Transform`s, so register and login cannot drift apart. Lowercasing the whole address, local part included: RFC 5321 allows a case-sensitive local part, but no mainstream provider uses one, and two accounts that differ only in case are the bug this task fixes. Not done: a Postgres `citext` column or a case-insensitive unique index. Normalizing at the boundary keeps one canonical value in the database, so the existing unique index already covers it; nothing writes emails outside these DTOs yet.

Tests: a unit spec runs both DTOs through `plainToInstance` + `validate` (normalized value is valid; a number still fails `@IsEmail()`). A new `test/emailNormalization.integration-spec.ts` boots `AppModule` with an in-memory `PrismaService` whose lookups are exact, like the unique index: register `' Test@X.com '` stores `test@x.com`, login with `test@x.com` after registering `Test@X.com` returns a token, and registering `TEST@x.com` after `test@x.com` is a 409. Red check: with the old DTOs all three integration tests fail. Also checked against the compose Postgres with the built API: register `' …@Example.COM '` 201 with a lowercase email, register the lowercase form 409, login with `…@EXAMPLE.com` returns a token (left one `api05-…@example.com` player in the local dev database). The dev database had no stored emails that are not already trimmed and lowercase (0 of 34), so no data migration is needed. `pnpm --filter api typecheck`, `lint`, `test` (23), `test:integration` (13) and `build` pass (rerun after the `@HttpCode` change), and so does `pnpm format:check`. Auth spec (edge case, tests) and CHANGELOG updated.

Also in this change, at the owner's request: `POST /auth/login` returned 201 (Nest's default for `POST`) although it creates nothing. It now has `@HttpCode(200)`, and the integration login test asserts 200. The BFF (`apps/web/app/api/auth/login/route.ts`) checks only `res.ok`, so the web app is unaffected. The auth spec and CHANGELOG mention the status.

**Fix:** Trim and lowercase the email in the DTOs (`@Transform`) for both register and login. Test that `Test@X.com` and `test@x.com` resolve to the same account.

### API-06 — Rate limiting on auth endpoints

**Status:** ✅ DONE (2026-10-18)

**Notes:** `@nestjs/throttler` 6.7.1 (supports NestJS 12), with an `AuthThrottlerGuard` on `POST /auth/login` and `/auth/register` only, not global. Deviation from the task text, agreed with the owner: a plain per-IP limit would not work, because the browser never calls the API, so behind the BFF every player has the BFF's IP and would share one bucket. Design and rejected alternatives are in `docs/DECISIONS.md` #017. In short:

- Two named throttlers. `ip`: login 5 per minute, register 3 per hour. `email`: login 10 per 15 minutes per email, normalized like the DTO (the guard runs before the `ValidationPipe`, so `normalizeEmail` is now exported from `normalizeEmail.decorator.ts`). Limits are constants in `src/auth/throttling/authThrottling.ts`.
- The BFF route handlers for login and register send `X-Client-IP` (first entry of the `X-Forwarded-For` that Vercel sets) and `X-BFF-Secret` (`apps/web/src/http/bffHeaders.ts`). `resolveClientIp` (`src/auth/throttling/clientIp.ts`) trusts `X-Client-IP` only when it is a valid IP and the secret matches (`timingSafeEqual` over SHA-256 digests, so the length isn't leaked either); otherwise it uses `req.ip`. IPv6 is grouped by /64 (the throttler's default `normalizeIp`).
- New env vars: `BFF_SECRET` (both apps, at least 32 characters in the API's Zod schema; the API's `.env.example` placeholder is too short on purpose, like `JWT_SECRET`) and `TRUST_PROXY_HOPS` (API, default 0, set 1 behind the Railway/Render proxy; `main.ts` passes it to Express `trust proxy`). The integration config has a dummy `BFF_SECRET`.
- A 429 has `{ code: 'TOO_MANY_REQUESTS', message }` (new `AuthErrorCode`) and a standard `Retry-After` header; the library's `Retry-After-<name>` and `X-RateLimit-*` headers are off. The web app translates the code (`messages/en.json`), so both forms show it inline.
- Counters are in memory, fine for one API instance; move them to Redis with BullMQ in v0.4.

Tests: `clientIp.spec.ts` (secret right, missing, wrong of equal or other length, empty; missing or invalid `X-Client-IP`; IPv6 /64), `env.schema.spec.ts` for the two new variables, and `test/authThrottling.integration-spec.ts` through `AppModule` with an in-memory `PrismaService` (moved from the API-05 spec into `test/fakePrisma.ts`): the 6th login and the 4th registration give 429 with a code and `Retry-After`; a made-up `X-Client-IP` with no secret or a wrong one does not bypass the limit; two players behind the BFF are counted separately; the 11th login for one email from 11 IPs (case variants included) gives 429; logins don't count against the register limit; with `trust proxy` 1 a forged left part of `X-Forwarded-For` doesn't help. Red checks: dropping the secret check fails the two forged-header tests, and `trust proxy` `true` fails the proxy test. `auth.controller.spec.ts` overrides the new guard. By hand, with the built API, `next build` + `next start` and the compose Postgres: the 6th login through the BFF gives 429 and the login form shows "Too many attempts…", a player with another `X-Forwarded-For` is not blocked, direct calls with a made-up `X-Client-IP` share the localhost bucket, and `Retry-After: 60` is set. `pnpm typecheck`, `lint`, `test` (API 34), `test:integration` (21), `build` and `format:check` pass.

Found on the way: locally `next start` passes a client-sent `X-Forwarded-For` through, so the forwarded IP is only as trustworthy as the proxy in front of Next.js (Vercel overwrites it; noted in #017). A developer's own `.env` files need `BFF_SECRET` in both apps after this change. After code review, #017's consequences now also say that the per-email limit lets anyone lock an account out indefinitely by repeating 10 wrong logins every 15 minutes, and that successful logins count too; accepted (a fix was planned as API-13, later dropped). Left for other tasks: closing the API to requests without the secret (API-12, later dropped), validating `API_URL` as `https://` outside development (WEB-12), an optional limiter in the BFF (WEB-13, later dropped), and `BFF_SECRET` in the e2e servers' env (noted in WEB-11).

**Fix:** Add `@nestjs/throttler` with a strict limit on `POST /auth/login` and `/auth/register`.

### API-07 — Avoid user enumeration via login timing

**Status:** ✅ DONE (2026-10-18)

**Notes:** `AuthService.login` now always runs one `bcrypt.compare`: against the player's hash, or against `DUMMY_PASSWORD_HASH` when the email has no account, and then throws the same `INVALID_CREDENTIALS` for both cases (one `invalidCredentials()` helper, like `emailAlreadyRegistered()`). The dummy hash is not a hard-coded string: it is hashed once when the module loads, from a random UUID, with the same `BCRYPT_ROUNDS` constant that `register` now uses. So its cost always matches real hashes (a hard-coded `$2b$10$…` would silently drift if the rounds change), and no password can match it. Cost: one synchronous hash (about 70 ms) at startup. Caveat for later: hashes stored with an older cost after a rounds change would make those accounts' logins faster or slower than the dummy; rehash on login if the cost ever changes.

Tests: `auth.service.spec.ts` wraps the real `bcrypt.compare` in a spy (`vi.mock` with `importOriginal`), and checks that a login for an unknown email calls it once with the given password and a hash with the same `$2b$10$` prefix as a real one, and that an unknown email and a wrong password get identical error bodies. Red check: with the old service the bcrypt test fails. Measured with the built API against the compose Postgres, 20 logins each (spread over client IPs and accounts through the BFF headers so API-06's limits don't interfere): before, an unknown email took 3.8 ms on average and a wrong password 72.4 ms; after, 71.7 ms and 70.7 ms. `pnpm --filter api typecheck`, `lint`, `test` (36), `test:integration` (21) and `build` pass, and so does `pnpm format:check`. The auth spec (edge case, tests, known gaps) and CHANGELOG are updated.

Not in scope: register still says 409 `EMAIL_ALREADY_REGISTERED` for a taken email, which reveals the account as directly as the old timing did. That is inherent to register without email verification (answering "check your inbox" for both cases needs an email flow), and API-06's per-IP register limit (3 per hour) keeps it slow.

**Problem:** When the email does not exist, the response returns immediately without running bcrypt. The timing difference reveals whether an account exists.

**Fix:** Run `bcrypt.compare` against a constant dummy hash when the player is not found.

### API-08 — Consistent error contract: dedicated codes and a global exception filter

**Status:** ✅ DONE (2026-10-19)

**Notes:** `AuthErrorCode` is renamed `ApiErrorCode` (`packages/shared/src/types/errors.ts`), which also exports `ApiErrorResponse` (`{ code, message, details? }`) and `ValidationErrorDetail`. New codes: `UNAUTHORIZED`, `SESSION_EXPIRED`, `VALIDATION_FAILED`, `INTERNAL_ERROR`, plus `BAD_REQUEST` and `NOT_FOUND`, which the task didn't name: the filter needs a code for errors thrown without one, and Nest's own 404 for an unknown route and body-parser's 400 for malformed JSON are the ones the API produces today. The mapping from status (`codeForStatus`) gives only those statuses a code (401, 404, 429, other 4xx `BAD_REQUEST`, 5xx `INTERNAL_ERROR`); the client still has the exact status, so no code per status until something needs one.

- **Filter:** `ApiExceptionFilter` (`src/common/errors/apiException.filter.ts`, `@Catch()` everything), an `APP_FILTER` provider in `AppModule` for the same reason as the `APP_PIPE` (integration tests get it). An `HttpException` with a string `code` keeps its code, message and `details`; one without gets a code from its status and drops Nest's `statusCode`/`error` fields. An "http-errors" error (Express middleware, e.g. the JSON body parser) keeps its status, and its message only when `expose` is set. Anything else is a 500 `INTERNAL_ERROR` with the fixed message "Internal server error" and is logged with its stack; 4xx are not logged. After code review, a 5xx `HttpException` also loses its message and `details` (it keeps a thrower-supplied code, a literal from the union that can't carry data), because `new InternalServerErrorException(err.message)` would otherwise send the cause to the client. It replies through `HttpAdapterHost`, not Express directly, and ends the response if headers were already sent.
- **Validation:** the `ValidationPipe` gets `exceptionFactory: validationException` (`src/common/errors/validationException.ts`): 400 `VALIDATION_FAILED`, message "Validation failed", and `details` with one entry per violated rule, `{ field, constraint, message }`, nested fields as a dotted path. A flat list with the class-validator constraint name, rather than Nest's array of English sentences in `message`, so a client can match a rule (`minLength`) without parsing text. The filter stays generic: the factory throws an ordinary `HttpException` with a code.
- **Guard and service:** `JwtAuthGuard` returns `UNAUTHORIZED` for a missing, malformed or forged token and `SESSION_EXPIRED` for a `TokenExpiredError`; `AuthService.me` for a deleted account is `UNAUTHORIZED`. `INVALID_CREDENTIALS` now means only a wrong email or password at login. The BFF's `getCurrentUser` checks only the 401 status, so it is unaffected.
- **Web:** `ApiError.code` is typed `ApiErrorCode`, and `messages/en.json` has a message for every new code. Because next-intl types keys against `en.json` and the forms call `tErrors(err.code ?? 'GENERIC')`, a code without a message is now a compile error (red check: deleting `SESSION_EXPIRED` from `en.json` fails `tsc` in both forms).

Tests: `apiException.filter.spec.ts` (code kept, details kept, code from status for 400/401/404, http-errors exposed and not exposed, unexpected error: 500 without internals and logged, 4xx not logged, headers already sent) and `validationException.spec.ts` (one detail per constraint, dotted nested path). `test/auth.integration-spec.ts` now asserts `VALIDATION_FAILED` and the details. New `test/errorContract.integration-spec.ts` through `AppModule` with the in-memory `PrismaService`: `GET /auth/me` without a token, with a malformed one, with an expired one (`SESSION_EXPIRED`) and for a deleted account; an unknown route; malformed JSON; a Prisma failure giving a 500 that doesn't leak the error. Red check: without the `APP_FILTER` and the `exceptionFactory`, 9 of 28 integration tests fail (the guard tests pass, because the guard already threw with a code). By hand, with the built API against the compose Postgres: duplicate register 409, missing password and extra field 400 with two details, malformed JSON 400 `BAD_REQUEST`, wrong password 401 `INVALID_CREDENTIALS`, `/auth/me` with no, a malformed and an expired token, unknown route 404, and with Postgres stopped a login gave 500 `INTERNAL_ERROR` while the log showed the Prisma error (left one `api08-…@example.com` player in the local dev database). `pnpm typecheck`, `lint`, `format:check`, API `test` (48), `test:integration` (28) and `build` pass.

Docs: ADR #018 (the contract and its rejected alternatives), an "Error responses" section in `docs/ARCHITECTURE.md`, the auth spec (error shape, edge cases, tests, known gaps), a CLAUDE.md convention line and the `.filter.ts` suffix, and a CHANGELOG entry. Left for other tasks: the GENERIC fallback for a code the web app doesn't know at runtime (WEB-09), the 502 from the BFF when the API is unreachable (WEB-02), the `/health` body (API-10, see its note), and the guard's unit tests, now with the expired case (API-11).

**Problem:** `JwtAuthGuard` returns `INVALID_CREDENTIALS` for missing or expired tokens. `ValidationPipe` errors and unexpected 500s have no `code` field.

**Fix:**

- Add codes such as `UNAUTHORIZED`, `SESSION_EXPIRED`, `VALIDATION_FAILED` and `INTERNAL_ERROR` to `packages/shared`, perhaps renaming `AuthErrorCode` to `ApiErrorCode`.
- Add a global `ExceptionFilter` that guarantees the `{ code, message, details? }` shape on every error response.
- Update `apps/web` translations to cover the new codes.

### API-09 — Prisma adapter and lifecycle

**Status:** ✅ DONE (2026-10-13)

**Notes:** Done ahead of order because it blocked REPO-02: with `@prisma/adapter-ppg`, the API could not reach the docker-compose Postgres. Migrations worked, because the Prisma CLI uses its own TCP connection, but every query at runtime failed with `ECONNREFUSED 127.0.0.1:443`, since that adapter talks to Prisma Postgres over HTTPS. Changes:

- replaced `@prisma/adapter-ppg` with `@prisma/adapter-pg@^7.10.0` (node-postgres over plain TCP), which works with any Postgres;
- `PrismaService` implements `OnModuleDestroy` → `$disconnect()`;
- `main.ts` calls `app.enableShutdownHooks()`.

Verified on the built `dist/main.js`:

- local compose Postgres: `register` and `login` work;
- the existing Prisma Postgres URL from `apps/api/.env` (TCP on `db.prisma.io:5432`): `login` for an unknown user returns `INVALID_CREDENTIALS`, so the DB round-trip works;
- on SIGTERM the app shuts down cleanly. Postgres goes from 1 to 0 open connections (`pg_stat_activity`), and the exit code is 143, because Nest re-raises the signal after its shutdown hooks run.

Lint, `tsc` and unit tests (10/10) pass. The `pnpm add` reported peer warnings, all of them existing ones from REPO-08 and UI-07.

**Problem:** `@prisma/adapter-ppg` targets Prisma Postgres. Railway, Render and local docker Postgres need `@prisma/adapter-pg`. The client is also never disconnected.

**Fix:** Switch to `@prisma/adapter-pg`, implement `OnModuleDestroy` → `$disconnect()`, and call `app.enableShutdownHooks()`.

### API-10 — Cleanup and health check

**Status:** ✅ DONE (2026-10-19)

**Notes:** The Hello World `AppController`, `AppService` and their spec are gone. `GET /` is now a 404 `NOT_FOUND`. In their place is `GET /health` in a new `HealthModule` (`src/health/`): `@nestjs/terminus` 12.1.0 (peer range `^11 || ^12`) with `PrismaHealthIndicator.pingCheck('database', prisma)`, marked `@Public()`. The Prisma indicator tries the Mongo `$runCommandRaw` first and falls back to `SELECT 1` on the error a SQL client throws. That fallback works with Prisma 7 and `@prisma/adapter-pg`; this was checked against the compose Postgres, not assumed. The stale "to be added when..." comment in `jwtAuth.guard.ts` now points at `@CurrentUser()`. `prisma.service.spec.ts` ("should be defined") is removed, not replaced: it only proved that DI can construct the class, and the `/health` integration test now runs the real `PrismaService` against a database. `apps/api/mocked_prisma/` no longer existed, so there was nothing to delete.

- **The 503 body (API-08 note):** decided to keep the error contract. An unhealthy `/health` is a 503 with `{ code: 'INTERNAL_ERROR', message: 'Internal server error' }`, and the filter needs no change, because since API-08 every 5xx loses its message and details. The reason: terminus's body for a failed check carries the cause, and by hand its message was the Prisma error (``Invalid `prisma.$queryRawUnsafe()` invocation``), on a public endpoint. The hosting platform's health check and uptime monitors only read the status. Which check failed is in the server log twice: terminus logs `Health Check has failed! {"database":{…,"status":"down"}}`, and the filter logs the exception with its response. Rejected: passing terminus's body through, which breaks #018 and leaks the cause, and a new `SERVICE_UNAVAILABLE` code, which nothing branches on (ADR #018: a code is added when a client needs it). The 200 body is terminus's `{ status: 'ok', info, error, details }`, because a success isn't an error and doesn't need the contract.
- **CI, agreed with the owner (REPO-01 deferred it here):** `ci.yml` has a `postgres:17-alpine` service container with the same credentials as `docker-compose.yml`, which the dummy `DATABASE_URL` in `vitest.config.integration.mts` already points at, and an "API integration tests" step after the unit tests. No migrations run: `SELECT 1` needs no schema, and the other integration tests use the in-memory `PrismaService`.

Tests: `test/app.integration-spec.ts` is replaced by `test/health.integration-spec.ts`: 200 with `database: up` against the real database, and 503 with the generic body when the `PrismaService` raw-query methods reject. Red check: with Postgres stopped, the first test fails and the other 28 pass. Verified on a fresh clone with the diff applied: `pnpm install --frozen-lockfile`, then API `lint`, `typecheck`, `test` (48; two trivial specs removed), `test:integration` (29, against the compose Postgres, the same image as the CI service) and `build`. By hand with the built API: `/health` 200, `/` 404, and after stopping Postgres `/health` 503 with the generic body and the log lines above. CI itself was not run, because it only runs on a push or PR; the first PR run is the real check for the service container. Docs: ARCHITECTURE (integration tests need Postgres; health check path in the deployment table), a CLAUDE.md command line, and CHANGELOG.

**Fix:**

- ~~In `auth.module.ts`, replace the bare `'src/prisma/prisma.module'` import with a relative one, per CLAUDE.md.~~ Done in REPO-08, which removed `baseUrl`. Since then `pnpm --filter api test:integration` passes (1/1) even without `DATABASE_URL`, because `GET /` never queries the DB. The `.env` note below still matters once `/health` checks the DB.
- Remove the stale comment in `jwtAuth.guard.ts` ("to be added when...").
- Replace the Hello World `AppController`, `AppService` and their spec with `GET /health` (`@nestjs/terminus`, DB check, `@Public()`).
- Rewrite the integration test (`test/app.integration-spec.ts`) against `/health`. Note: the integration run does not load `.env` (only `main.ts` imports `dotenv/config`), so `PrismaService` gets no `DATABASE_URL`. Either load env in `vitest.config.integration.mts` (`setupFiles: ['dotenv/config']`) or rely on API-03's `ConfigModule`. Found during CRIT-03. (Update from API-03: the integration run now gets dummy env values from `vitest.config.integration.mts`. Postgres must be running for a `/health` DB check, and the dummy `DATABASE_URL` points at the compose database.)
- Delete the empty `apps/api/mocked_prisma/` directory.
- Replace or remove the `prisma.service.spec.ts` "should be defined" test.

**Note (from API-08):** the global `ApiExceptionFilter` rewrites every error body to `{ code, message, details? }`. Terminus answers an unhealthy check with a 503 `ServiceUnavailableException` whose body is `{ status, info, error, details }`, so through the filter it becomes `{ code: 'INTERNAL_ERROR', message: 'Internal server error' }` and loses which check failed. Decide whether `/health` keeps the terminus body (e.g. the filter passes it through) or gets a `SERVICE_UNAVAILABLE` code.

### API-11 — Unit tests for `JwtAuthGuard`

**Status:** ✅ DONE (2026-10-19)

**Notes:** New `src/auth/guards/jwtAuth.guard.spec.ts`, 12 tests, covering the four cases and asserting the API-08 codes. The guard is built with a real `JwtService` (test secret) and a real `Reflector`, not mocks, so the tests sign real tokens and read the metadata of the real `@Public()` decorator on test classes. Only the `ExecutionContext` is a small fake (`getHandler`, `getClass`, `switchToHttp`). Mocking `verifyAsync` would only have tested that the guard maps the errors we told the mock to throw, not that `jsonwebtoken` throws a `TokenExpiredError` for an expired token. The cases: `@Public()` on the handler and on the controller lets a request through without calling `verifyAsync`, and a token sent to a public route anyway is not checked; no header, another scheme (`Basic`), `Bearer` with no token, a token with no scheme and an empty header are `UNAUTHORIZED` "Missing token"; a token that isn't a JWT and one signed with another secret are `UNAUTHORIZED` "Invalid token"; an expired one is `SESSION_EXPIRED`; a valid one resolves `true` and sets `request.user` to its payload.

Red checks, four mutations of the guard, each run against the spec and then reverted: dropping the `@Public()` check fails 3 tests, dropping the `TokenExpiredError` branch 1, not setting `request.user` 1, and accepting any scheme 3. `pnpm --filter api typecheck`, `lint`, `test` (60) and `pnpm format:check` pass. The auth spec's test list and known gaps are updated.

Found on the way, not changed: the guard accepts only `Bearer` with that exact case, while RFC 9110 makes auth schemes case-insensitive (`bearer x` is valid). The BFF always sends `Bearer`, so nothing breaks, and the spec doesn't fix the behaviour either way.

**Fix:** Cover four cases:

- a `@Public()` route bypasses the guard;
- a missing header returns 401;
- a malformed or non-Bearer header returns 401;
- an invalid or expired token returns 401, and a valid token sets `request.user`.

**Note (from API-08):** the codes differ now: a missing or invalid token is `UNAUTHORIZED`, an expired one `SESSION_EXPIRED`. `test/errorContract.integration-spec.ts` covers them through HTTP; the unit tests should assert them too.

### API-12 — Reject API requests that don't come from the BFF

**Status:** 🚫 DROPPED (2026-10-19)

**Notes:** Dropped after discussing it with the owner; the reasoning is in `docs/DECISIONS.md` #019. A gate built on the shared secret would be defence in depth, not the security boundary: protected routes already need a JWT, and the public ones (login, register, `/health`) are rate limited per caller IP. It would add a key to rotate, exceptions for `/health` and Swagger, and a header for every curl call and test. It also conflicts with the planned browser WebSocket connection to the API, which the owner wants to keep. For a portfolio project on free hosting with no custom domain, the attacks it stops (scanners, an endpoint marked `@Public()` by mistake) don't justify that cost. The short-lived socket token issued through the BFF is still needed, but to authenticate the socket (the browser can't read the httpOnly cookie), so it belongs to the Socket.io feature, not to this task. While discussing this, the hosting plan turned out to be unchecked against current free tiers; recorded as #020 and in `docs/ARCHITECTURE.md` (Deployment).

**Problem:** The API is publicly reachable on Railway/Render. Since API-06 the BFF proves itself with `X-BFF-Secret`, but the API only uses that to trust the forwarded player IP; anyone can still call every endpoint directly.

**Fix:** Decide (ADR) whether the API rejects every request without a matching secret, e.g. with a global guard. Send the secret from all BFF calls (logout, `getCurrentUser`), not only login and register. Resolve the conflict with the planned browser WebSocket connection to the API (ARCHITECTURE), e.g. a short-lived socket token issued through the BFF. Keep Swagger usable in development.

### API-13 — Stop the per-email login limit from locking owners out

**Status:** 🚫 DROPPED (2026-10-20)

**Notes:** Dropped after discussing it with the owner, by the same measure as API-12 (`docs/DECISIONS.md` #019): for a portfolio project with no data worth protecting beyond a player's own account, the fix costs more than the risk. The attack gains nothing but annoyance: it never gets into the account, and it has to be repeated every 15 minutes from several IPs against one chosen email. The fix would add a signed device token with its own key to rotate in env (the cost that sank API-12), a second httpOnly cookie that the BFF stores and forwards, a hand-written failed-attempt counter in `AuthService` because `@nestjs/throttler` can't count only failures, and a new ADR, more work than API-12 would have been. Nothing in #019 or #020 blocks it technically (the token would only travel BFF → API), and Render's spin-down (#020) doesn't help, since resetting the in-memory counters needs 15 idle minutes that an attack never leaves. The lockout stays the accepted risk in #017, whose consequences now point here instead of promising a fix. Revisit if the game gets real players, or a player reports being locked out. A non-malicious case found on the way: a shared demo account with a password (one option in GAME-03) would hit the limit by itself, because successful logins count too; noted in GAME-03.

**Problem:** API-06's `email` throttler (10 logins per 15 minutes) is keyed only on the email in the request body, so it cannot tell the owner from an attacker. Ten requests with a player's email and any password, spread over IPs to stay under the per-IP limit, make every login for that email return 429 for 15 minutes, the correct password included. Repeating it every 15 minutes locks the account out indefinitely. Successful logins also count towards the 10. Accepted for now in `docs/DECISIONS.md` #017; found in code review.

**Fix:** Device cookies, as OWASP describes for lockout without denial of service:

- After a successful login the API also returns a signed device token (email and a random device id, signed with a key from `ConfigService`, valid e.g. 90 days). The BFF stores it in an httpOnly cookie and sends it with later login requests.
- A login with a valid device token for that email skips the per-email limit; the per-IP limit still applies. Without one, the per-email limit applies as now.
- Count only failed attempts for the per-email limit: `@nestjs/throttler` has no option for that, so it needs a counter in `AuthService.login` on `INVALID_CREDENTIALS`, not a throttler.
- Record the decision in a new ADR (it changes #017's consequences). A new device during an attack can still be locked out; CAPTCHA or an email link would fix that, but need new infrastructure and are out of scope.

### API-14 — Turn on `strictPropertyInitialization` in `apps/api`

**Status:** ✅ DONE (2026-10-22)

**Notes:** Removed `"strictPropertyInitialization": false` and its comment (which still named the old `ValidationPipe`) from `apps/api/tsconfig.json`; `tsconfig.build.json` extends it, so the build gets the same setting. `tsc` reported nothing to fix: services take dependencies through constructor parameters and no other class has fields. New ADR #023 supersedes #016, which got a `Status: Superseded by #023` line. Also updated the strict-mode bullet in CLAUDE.md, the unreleased CHANGELOG line about strict mode, and a comment in `test/auth.integration-spec.ts` that pointed to #016 for the global pipe (now #022). Verified with `pnpm typecheck`, `lint`, `test` and `format:check`, and with a throwaway `class Probe { value: string }` in `src/`, which failed with TS2564 and was deleted.

**Problem:** `docs/DECISIONS.md` #016 turned the flag off because DTO classes have fields that only the `ValidationPipe` fills. Since SHARED-01 (#022) there are no DTO classes: request bodies are Zod schemas, typed with `z.infer`. The flag is off with nothing left that needs it, so a class field that is never initialized compiles silently.

**Fix:** Remove `"strictPropertyInitialization": false` and its comment from `apps/api/tsconfig.json`, fix whatever `tsc` reports, and record it as a new ADR that supersedes #016 (#016 gets a `Superseded by` line). Update the strict-mode bullet in CLAUDE.md.

**Done when:** `apps/api/tsconfig.json` has full `strict` with no exceptions, and `pnpm typecheck` passes.

### API-15 — Move the auth integration tests to the real test database

**Status:** ⬜ TODO

**Problem:** Since `docs/DECISIONS.md` #027, character creation's integration tests run against a real `ashen_contracts_test` database, while the auth suites (`auth`, `authThrottling`, `emailNormalization`, `errorContract`) still replace `PrismaService` with `test/fakePrisma.ts`. Two styles side by side, and the fake checks its own copy of the unique email index rather than the schema's.

**Fix:** Switch the auth suites to the real database and the shared cleanup from #027, and delete `test/fakePrisma.ts`. The `errorContract` test that makes Prisma fail (a 500 that doesn't leak the error) keeps a stub for that one call.

**Done when:** no integration test imports `fakePrisma.ts`, and `pnpm --filter api test:integration` passes.

### API-16 — Find the intermittent API integration test failures

**Status:** ⬜ TODO

**Problem:** While building the character API (2026-12-07), `pnpm --filter api test:integration` failed twice in about 20 runs, each time one auth test: "ignores X-Client-IP with a wrong BFF secret" (`authThrottling`) and "rejects unknown fields" (`auth`). Both failures came in the first run after other heavy work; ten runs in a row, and a run with the Vitest cache cleared, all passed. The error message wasn't captured. The same week the suites started running one file at a time against a shared test database (#027), so that change is a suspect, though neither failing test touches the database.

**Fix:** Reproduce it (e.g. loop the suite under CPU load and keep the output of a failing run), find the cause with the `diagnosing-bugs` skill, and fix it rather than adding retries.

**Done when:** the cause is known and fixed, and 50 runs in a row pass.

## SHARED — `packages/shared`

### SHARED-01 — Single source of truth for validation rules

**Status:** ✅ DONE (2026-10-20)

**Notes:** Done in two commits, both with ADRs; the target (shared Zod schemas), not the minimum (shared constants), after explaining both to the owner.

- **Build step** (#021): `packages/shared` compiles with `tsc` to ES modules in `dist/`, which both apps import. The API runs `node dist/main` and Node won't run TypeScript from a dependency, so runtime code needs JavaScript; the CommonJS API loads it through `require(esm)`. `postinstall` builds it on a fresh install, `pnpm dev` watches it, and the root `test`, `lint` and `typecheck` rebuild it first, because `pnpm install` with an unchanged lockfile skips `postinstall`. Relative imports in the package end in `.js` (explained in #021).
- **Schemas** (#022): `packages/shared/src/schemas/auth.schema.ts` holds `emailSchema` (trim and lowercase, then the email check), `registerSchema`, `loginSchema`, `PASSWORD_MIN_LENGTH` and the input types, with Vitest tests in the package. The API uses NestJS 12's built-in Standard Schema support: `@Body({ schema })` and a global `StandardSchemaValidationPipe` with the existing `exceptionFactory` rewritten for Zod issues. `nestjs-zod`, which the task named, declares peers only up to NestJS 11, and Nest 12 does the same natively, Swagger included (`.meta({ example })` replaces `@ApiProperty`). The DTOs, `@NormalizeEmail()` and `class-validator`/`class-transformer` are gone; the per-email throttler parses the email with `emailSchema`. The web app's forms parse with the shared schemas and a per-field error map of translation keys (`validationKeysByField` in `src/i18n/validationKey.ts`); register adds `confirmPassword` with `.extend()`. `passwordTooShort` in `en.json` now takes `{min}` from `PASSWORD_MIN_LENGTH`, so the last copy of the number is gone too. Zod has one version through the pnpm catalog.
- **Deviations:** `details[].constraint` in validation errors (#018) is now a Zod issue code, and an error about the whole body has `field: ''`. Login now rejects an empty password with 400 before checking credentials (it was 401), because `loginSchema` requires a non-empty one, as the login form always did. The DOC-02 note about `import type` in `api.ts` was already resolved.
- **Verified:** `pnpm lint`, `typecheck`, `format:check`, `test` (shared 15, API 59, UI 14) and `build`; API integration tests against the docker-compose Postgres (32, with new cases for a short register password, an empty login password and Swagger documenting the register body from the schema); in the browser through `pnpm dev`: invalid register input shows the three translated messages (with 8 from the constant), then register, an empty-password login error and a login through the BFF to `/play`, with no console errors.
- **Left for other tasks:** turning on `strictPropertyInitialization`, now that no DTO classes need it off (new API-14). `next-intl` doesn't check at compile time that `{min}` is passed when the key is a union (`ValidationMessageKey`), so a form that shows `passwordTooShort` without it fails to format the message at runtime; WEB-05 (shared form logic) is the place to handle message values once. The web app still doesn't read `details` from the API (WEB-09 is about codes only).

**Problem:** The frontend validates with Zod and the backend with class-validator. Rules such as the minimum password length of 8 are duplicated by hand.

**Fix:** The minimum is to export shared constants (`PASSWORD_MIN_LENGTH`) from `packages/shared` and use them on both sides. The target is shared Zod schemas used by web and by the API (via `nestjs-zod`). Record the choice in an ADR.

**Note (from DOC-02):** `packages/shared` is type-only today: it ships raw `.ts` with no build step, and the comment in `src/types/errors.ts` says so. Shared constants or Zod schemas are runtime code, so this task has to give the package a build (or make both apps compile it) and update that comment. Also, `apps/web/src/http/api.ts` imports `AuthErrorCode` without `import type`, which only works because the bundler drops type-only imports.

---

## WEB — Frontend (Next.js)

### WEB-01 — Move `app/` into `src/app/`

**Status:** ✅ DONE (2026-10-22)

**Notes:** `git mv app src/app` (git sees renames, so history follows), `@/*` now maps to `./src/*`, and the 27 `@/src/...` imports became `@/...`. The `@source` path in `globals.css` needed one more `../`, since the file is a level deeper; no other relative import leaves `app/`, and next-intl finds `src/i18n/request.ts` on its own. Deviation: the task's "CLAUDE.md already assumes `src/app/`" was out of date, since CLAUDE.md documented the old layout. The reason left is consistency: all code in `src/`, configuration at the workspace root, and an alias that can't reach `package.json` or `next.config.ts`. Updated the paths in CLAUDE.md (where code lives, now with the `src/`-only rule), ARCHITECTURE, `docs/features/01-auth.md`, the `implement-feature` skill, the web README and the unreleased CHANGELOG entry about the BFF; older ADRs keep the paths they were written with. Verified with `pnpm typecheck`, `lint`, `test`, `format:check` and `pnpm --filter web build` (all routes listed, and `max-h-[85vh]`, used only by the Modal in `packages/ui`, is in the built CSS, so `@source` resolves), and with `next dev`: `/`, `/login` and `/register` return 200, `/play` redirects to `/login?redirect=%2Fplay`.

**Problem:** `apps/web` mixes a root `app/` with `src/`, which produces imports like `@/src/http`. CLAUDE.md already assumes `src/app/`.

**Fix:** Move `app/` to `src/app/`, change the alias to `"@/*": ["./src/*"]`, update imports, and update the `@source` path in `globals.css` if needed.

**Done when:** No import contains `@/src/`, and dev and build both work.

### WEB-02 — Robust BFF route handlers

**Status:** ✅ DONE (2026-10-22)

**Notes:** `src/http/proxyToApi.ts` forwards a route handler's request (method, body, `bffHeaders`) to `API_URL` + path and passes the API's status and JSON body through; an optional `onSuccess` replaces the success response, which login uses to set the cookie. Register and login are now one call each.

- **Body parsing:** the body is forwarded as text, not parsed. A BFF that parses only to re-serialize can't add anything, and the API already answers invalid JSON with 400 `BAD_REQUEST` in the standard body (#018), so there's one place that decides what a bad body is.
- **Failures:** a network error (or a body cut off mid-read) and a response that isn't JSON both return 502 `{ code: 'INTERNAL_ERROR', message }`, as the task says, and log the cause with `console.error` (for the non-JSON case, the status and the first 200 characters). 502 Bad Gateway is the status for "the upstream server failed", which is what happened; the form shows the translated `INTERNAL_ERROR` message.
- **`API_URL`:** `src/config/serverEnv.ts` validates it with Zod (`z.url()`), once, on first use, and caches the result; `getCurrentUser` reads it from there too. Validating at import time would break `next build` in CI, which imports the route handlers without the variable set. Startup validation, the `https://` rule for production and `BFF_SECRET` are left to WEB-12, which extends this module.
- **Not done:** no timeout on the call to the API. On Render's free plan (#020) a cold start takes tens of seconds, so picking a timeout is a decision of its own; noted for WEB-12's deployment context. The success body isn't validated either (login trusts `accessToken` to be a string), as nowhere else in the web app validates API responses.
- **Verified:** `pnpm typecheck`, `lint`, `test`, `format:check`, `build`. Against the running API (docker-compose Postgres, dummy secrets) through `next dev`: register 201, duplicate 409 `EMAIL_ALREADY_REGISTERED`, login 200 with the httpOnly cookie, wrong password 401, invalid JSON 400 `BAD_REQUEST`, empty body 400 `VALIDATION_FAILED` with details; API stopped: 502 "could not be reached"; a plain HTTP server answering HTML on the API's port: 502 "invalid response", both logged; `API_URL=not-a-url`: the handler throws `Invalid environment ... API_URL` instead of fetching `undefined/auth/login`. In the browser (Playwright), logging in with the API down shows "Something went wrong on our side. Please try again later." under the form.

**Problem:** In `api/auth/login` and `api/auth/register`, invalid JSON in the request body, an unreachable backend, or a non-JSON backend response all end in an unhandled 500. `API_URL` is never validated, which yields requests to `"undefined/auth/login"`. The two handlers duplicate each other.

**Fix:** Extract a `proxyToApi()` helper. It should handle body parsing, network errors (return 502 with `{ code: 'INTERNAL_ERROR' }`) and non-JSON responses. Validate `API_URL` once in a server-only env module.

**Depends on:** API-08 (error codes) is nice to have first.

### WEB-03 — Enforce server-only modules and deduplicate `getCurrentUser`

**Status:** ✅ DONE (2026-10-22)

**Notes:** Added the `server-only` package (Next.js handles the import itself, but documents installing it, and tools outside Next.js, such as Vitest in WEB-10, need it to resolve) and `import 'server-only'` to `session.ts`, `getCurrentUser.ts`, `bffHeaders.ts`, `proxyToApi.ts`, `config/serverEnv.ts` and the `ApiEndpoints` module.

- **Deviation, a needed split:** `ApiEndpoints` and `InternalApiRoutes` shared `src/http/endpoints.ts`, and the `@/http` barrel re-exported both, while client components (the forms, `PlayNavbar`) import `InternalApiRoutes` and `apiPost` from it. Marking that file server-only would have broken them, so it became `apiEndpoints.ts` (server-only, renamed with `git mv`) and `internalApiRoutes.ts`.
- **Extension agreed with the owner:** with only client modules left in the barrel, the rule "server modules are imported by path" lived only in a comment. `src/http/` is now split into `server/` (`apiEndpoints`, `bffHeaders`, `getCurrentUser`, `proxyToApi`, `session`, each with `import 'server-only'`) and `client/` (`api`, `internalApiRoutes`), each with an `index.ts`; the old `src/http/index.ts` is gone. Imports read `@/http/server` or `@/http/client`, so a server import in a `'use client'` file shows in review, and the build still fails on it (the barrel re-exports `server-only` modules). Files inside a folder import each other by relative path, not through their own barrel, to avoid cycles. Recorded as a convention in CLAUDE.md.
- **`cache()`:** `getCurrentUser` is `cache(async () => ...)`. Next.js 16 already memoizes a `GET` `fetch` with the same URL and options within a render pass, so the API call was not duplicated even before. `cache()` still earns its place: it covers the whole function (cookie read, the 401-to-`null` mapping), and it keeps working if the `fetch` changes, e.g. an `AbortSignal` for a timeout (WEB-12) opts the `fetch` out of memoization. Today only one component per request calls it (`/play` layout or `/login` page).
- **Verified:** `pnpm typecheck`, `lint`, `test`, `format:check`, `build`. Temporarily importing `ApiEndpoints` in `loginForm.component.tsx` failed `next build` (repeated after the split, through the `@/http/server` barrel) with "You're importing a module that depends on `server-only`" and the import trace. With a temporary log in `getCurrentUser` and a second call from the `/play` page, a logged-in `/play` request (API on the docker-compose Postgres, dummy secrets) ran the function once with `cache()` and twice without it; the page rendered the player's email. The temporary code is reverted.

**Fix:** Add `import 'server-only'` to `session.ts`, `getCurrentUser.ts` and the `ApiEndpoints` module. Since WEB-02, also `src/config/serverEnv.ts`, `src/http/proxyToApi.ts` and `bffHeaders.ts`. Wrap `getCurrentUser` in React `cache()` so it runs once per request.

### WEB-04 — Server/client split for `/register`

**Status:** ✅ DONE (2026-10-23)

**Notes:** The old client page became `register/_components/registerForm.component.tsx` (`git mv`, so history follows), exporting `RegisterForm`; only its two relative imports and the function name changed. The new `register/page.tsx` is an async Server Component that calls `getCurrentUser()` and redirects a logged-in player to `/play`, the same check `/login` and the `/play` layout use.

- **Redirect target:** always `/play`. Unlike `/login`, nothing links to `/register` with `?redirect=`, so there is no target to honour; the login step after registration still handles one.
- **No `Suspense`:** the register form doesn't call `useSearchParams()`, so it needs no boundary, unlike `LoginForm`.
- **Side effects:** reading the cookie makes `/register` dynamic (ƒ in the build output) instead of prerendered. A visitor without a cookie costs no API call (`getCurrentUser` returns `null` before fetching); with a cookie it is one `GET /auth/me`, and if the API is down that throws to the error page, as `/login` already does.
- **Left for other tasks:** the duplicated form logic (WEB-05, after WEB-06); the "Create Next App" page title (WEB-07).
- **Verified:** `pnpm typecheck`, `lint`, `format:check` and `pnpm --filter web build`. Against the built API (docker-compose Postgres, dummy secrets) through `next dev`: `/register` without a cookie returns 200 with the form; after registering and logging in through the BFF, it returns 307 to `/play`; with a garbage session cookie (the API answers 401) it returns 200 with the form. In the browser (Playwright): mismatched passwords show "Passwords do not match.", a valid submit goes to `/login?registered=true`, logging in goes to `/play`, opening `/register` then lands on `/play`, and the console shows no errors.

**Problem:** `/register` is a full client page and does not redirect logged-in users, unlike `/login`.

**Fix:** Turn `page.tsx` into a Server Component that redirects when a session exists. Move the form into `register/_components/registerForm.component.tsx`.

### WEB-05 — Remove duplicated form logic

**Status:** ✅ DONE (2026-11-07)

**Notes:** A small form module in `src/forms/` instead of either option in the task text, because both assume validation only in the browser, and since WEB-06 the forms are Server Actions that also post without JavaScript.

- **`parseForm(form, formData)`** (`parseForm.ts`) is the old `validate()` once: it reads the form's fields from a `FormData` as strings, parses with the schema and a per-field error map, and keeps the first translation key per field. It runs in the browser and in the action. The fields it reads are the keys of the form's message map, so a hidden `redirect` field doesn't trip the shared `z.strictObject` schema. `defineForm(schema, messageKeys)` pairs a schema with its keys (`loginForm`, `registerForm` in the routes' `.schema.ts`) and replaces `validationKeysByField`.
- **`useFormAction(action, form)`** (`useFormAction.ts`) wraps `useActionState`: `onSubmit` runs `parseForm` and cancels an invalid submit, and the hook returns `formAction`, `isPending` (the name React's docs give the third value of `useActionState`), `values`, `fieldError(field)` (translated) and `error` (the API's code, translated). Errors from a cancelled submit replace the action's state, which fixes the stale server error that WEB-06 noted.
- **Actions validate too** (the first open question from WEB-06): `login` and `register` run `parseForm` before calling the API and return field errors, so a browser without JavaScript gets per-field messages and the `confirmPassword` check instead of `VALIDATION_FAILED`, and an invalid form costs no API call. The API still validates. `register` sends only `email` and `password`.
- **Values shown again** (the second question): the action state is `FormState<T>` (`form.types.ts`: `values`, `fieldErrors`, `error`), and both actions return the email, not the passwords, which would otherwise end up in the HTML. The inputs are uncontrolled (`name`, `defaultValue={values.email}`), so the per-field `useState` is gone. Behaviour change: with JavaScript, the password fields are now empty after a server error too, because React resets an action's form; keeping them would mean controlled inputs again, and an empty password after "Incorrect email or password." is the common pattern.
- **Message values once** (from SHARED-01): `validationMessageValues` in `src/i18n/validationKey.ts` holds the values of messages with placeholders (`passwordTooShort: { min: PASSWORD_MIN_LENGTH }`), and `fieldError` always passes them, so no form can show the message without `{min}`.
- **Not done:** no tests for `parseForm` or the hook, since `apps/web` has no test runner yet. Setting one up is WEB-10, so the AI review's request for tests (PR #27) went there, with the cases it named, and WEB-10 is the next task. No new ADR: the helper is small and easy to replace, and the real decision (Server Actions) is #024. #022 and #024 got an `Update` line instead, since #022 named the removed `validationKeysByField` and #024 said that without JavaScript only the API validates.
- **Docs:** CLAUDE.md (request validation, where code lives), `docs/features/01-auth.md` (states, API calls).
- **Verified:** `pnpm typecheck`, `lint`, `test`, `format:check`, `build`. Against the built API (docker-compose Postgres, dummy secrets) with Playwright, in `next dev`: a short password and a mismatched confirmation show both messages with no action request; a duplicate email shows the server error, keeps the email and empties the password; a client error after that replaces the server error; register, a wrong password and login with `?redirect=/play` work. On `next start` with JavaScript off: the register action itself returns "Password must be at least 8 characters." and "Passwords do not match." with the email kept, then registering, a wrong password (email kept) and login to `/play` work. The dev server's action log shows the `FormData` as `{}`, so no password is logged.

**Problem:** The login and register forms repeat the same code for state, `validate()` with Zod issue mapping, and submit/loading/error handling.

**Fix:** Either use `react-hook-form` with `zodResolver`, or write a small shared `useZodForm` hook. Do this after WEB-06, because Server Actions change the approach.

**Note (from WEB-06):** the forms now use Server Actions with `useActionState` (`docs/DECISIONS.md` #024): the loading and server-error state is gone, and what is still duplicated is the field state, `validate()` with its Zod issue mapping, and the error display. Two things to decide here: whether the actions validate with the same schemas and return field errors (so a form without JavaScript gets the form-only rules, like `confirmPassword`, and per-field messages instead of `VALIDATION_FAILED`), and whether the action returns the submitted values, since without JavaScript the fields come back empty after an error. A stale server error also stays visible when client validation then fails.

### WEB-06 — Decide between Server Actions and Route Handlers (ADR)

**Status:** ✅ DONE (2026-11-06)

**Notes:** Server Actions won; the decision and the rejected options are `docs/DECISIONS.md` #024, and #005 is marked as partly superseded (the BFF and the cookie stay).

- **Code:** `login`, `register` and `logout` are Server Actions in `login.actions.ts`, `register.actions.ts` and `play.actions.ts`, next to their routes (a new `.actions.ts` suffix, in CLAUDE.md). The forms bind them with `useActionState` and keep their client-side `validate()`, which now runs in `onSubmit` and calls `preventDefault()` on invalid input; `pending` and the returned `{ error }` replace the hand-written loading and server-error state. `LoginForm` sends the `?redirect=` target in a hidden field, and the action checks it again with `getSafeRedirect`, since a Server Action's `FormData` is client input. `logout` redirects with `RedirectType.replace`, as `router.replace` did.
- **BFF helper:** `proxyToApi.ts` became `postToApi.ts` (`git mv`): the same `bffHeaders`, logging and `INTERNAL_ERROR` for an unreachable API or a body that isn't JSON, but it takes a body and returns `{ ok, data | error }`, since an action returns state, not a response. `bffHeaders()` reads `X-Forwarded-For` through `headers()` from `next/headers` instead of a `NextRequest`. The three Route Handlers, `apiPost`, `ApiError`, `InternalApiRoutes` and the whole `src/http/client/` folder are deleted.
- **Found on the way:** the old login route was open to login CSRF. A `text/plain` cross-site post (`Origin: https://evil.example`, body `{"email":…,"password":"abc=defgh"}`, which a plain HTML form can produce) got 200 and the session cookie. Server Actions reject it (Origin check), so the switch closes it; recorded in #024.
- **Docs:** #024, ARCHITECTURE (frontend, BFF requests, error responses), `docs/features/01-auth.md` (session section, states, API calls, a deviation), CLAUDE.md (where code lives, server/client split, file naming), the `implement-feature` skill's web slice, and `apps/web/.env.example` comments.
- **Left for other tasks:** the forms' duplicated state, validation and error display is still WEB-05, now on top of `useActionState`; without JavaScript only the API validates, and the fields come back empty after an error, both for WEB-05 to decide. Logout failure handling stays in WEB-08 (the `router.refresh()` part is covered: the action's redirect re-renders the server tree). The runtime check of unknown error codes (WEB-09) now belongs in `postToApi`. No timeout on the API call yet (WEB-12).
- **Verified:** `pnpm typecheck`, `lint`, `test`, `format:check`, `build`. Against the built API (docker-compose Postgres, dummy secrets) in `next dev` with Playwright: invalid input shows the field errors and sends no action request; a duplicate email shows "This email is already registered." and keeps the field values; registering lands on `/login?registered=true`; a wrong password shows "Incorrect email or password."; logging in from `/login?redirect=/play` lands on `/play` with the httpOnly cookie; logout clears it and Back doesn't return to `/play`; the API's rate limit shows "Too many attempts…". No console errors. On `next start` with JavaScript turned off: register, a wrong password (translated error rendered by the server) and login with the redirect all work. Replaying the captured login action with curl: `Origin: https://evil.example` returns 500 ("Invalid Server Actions request" in the log) and no cookie, the app's own origin returns 303 with the cookie, and `redirect=//evil.example` or `https://evil.example` still lands on `/play`. The old `/api/auth/login` returns 404.

**Fix:** Compare the current Route Handler BFF with Server Actions plus `useActionState`. With Server Actions, the action sets the cookie, the client-side `apiPost` is no longer needed, and forms work without JS. Write an ADR (next free number) with the decision, and implement it if Server Actions win.

### WEB-07 — Remove create-next-app leftovers and fix the fonts

**Status:** ✅ DONE (2026-11-10)

**Notes:** Changes:

- **Metadata:** `layout.tsx` uses `generateMetadata()` with a new `meta` namespace in `en.json` (title, description), not a hardcoded object, so copy stays in one place like the rest of the UI. The title is a template (`%s · Ashen Contracts`) for pages that set their own later.
- **Landing page:** `page.tsx` is a server component with a title, a tagline and two links, to `/register` ("Start your adventure", replacing the Polish string) and `/login`, all from a new `home` namespace. The links are styled `next/link`s with the `Button` variants' classes, because `Button` renders a `<button>` and a link inside a button is invalid HTML; a link variant of `Button` belongs to UI-02.
- **Fonts:** Cinzel and Inter load through `next/font/google` as CSS variables (`--font-cinzel`, `--font-inter`) on `<html>`. `next/font` registers the families under generated names, so the `theme.css` tokens (`'Cinzel', serif`) can't match them by name; `globals.css` overrides `--font-heading` and `--font-body` in a `@theme inline` block to point at the variables. `theme.css` stays app-agnostic: Storybook loading the same fonts is UI-05. Geist and Geist Mono are gone; `font-mono` falls back to Tailwind's default stack.
- **`globals.css`:** removed the template's light/dark `--background`/`--foreground`, their `@theme` mapping and the `body { font-family: Arial }` rule. The body now gets `bg-bg text-ink font-body`, so every page is on the dark theme and Inter by default.
- **Beyond the task text, other template leftovers:** deleted the five unused SVGs in `public/` (`file`, `globe`, `next`, `vercel`, `window`; nothing referenced them) and replaced the create-next-app `apps/web/README.md` with a pointer to the root README, ARCHITECTURE and CLAUDE.md. Kept `favicon.ico` (still the Next.js default) because there is no project icon yet.

Verified with `pnpm lint`, `pnpm typecheck`, `pnpm --filter web build` and `pnpm format:check`. The built CSS has `.font-heading{font-family:var(--font-cinzel), serif}` and `.font-body{font-family:var(--font-inter), …}`. In the running app (Playwright), `/` has the new `<title>` and meta description, the heading computes to `Cinzel, "Cinzel Fallback", serif` and the text to Inter, `document.fonts` reports both loaded, and the console has no warnings.

**Fix:**

- `layout.tsx` metadata still says "Create Next App"; set a real title and description.
- `app/page.tsx` has a hardcoded Polish string ("Rozpocznij swoja przygode!"); move it to `en.json` and build a minimal landing page.
- Fonts: load Cinzel and Inter via `next/font` to match the `theme.css` tokens. Remove Geist and the `body { font-family: Arial }` override.
- `globals.css`: remove the template's light/dark `--background`/`--foreground` variables that conflict with the design tokens.

### WEB-08 — PlayNavbar fixes

**Status:** ✅ DONE (2026-11-10)

**Notes:** Changes in `playNavbar.component.tsx`:

- **Duplicate name:** removed the plain "Unnamed Hero" text. The name stays in `UserMenu`, where it is the avatar's label and initial and the menu's heading.
- **Logout failures:** the menu item now calls `logout()` inside `startTransition` (`useTransition`), as the Next.js docs recommend for calling a Server Action from an event handler, not `void logout()`. In Next.js 16 the action's promise **rejects even on success**: `redirect()` comes back as a redirect error (`server-action-reducer.js`). So the `catch` calls `unstable_rethrow(error)` first, which lets Next.js finish the redirect, and treats anything else (the fetch failed, the server answered 500) as a failed logout: it logs the error and shows "Couldn't log out. Check your connection and try again." (`nav.logoutFailed`) as a `role="alert"` next to the menu. The player stays on `/play`, which is right, because the cookie may still be set. A second click while a logout is pending does nothing.
- **`router.refresh()`:** not needed, as WEB-06 noted: the action's `redirect()` re-renders the server tree.
- **Not done:** no automated test, because `apps/web` has no test runner yet (WEB-10). The cases are the ones verified below. The logout item still can't be disabled while pending, because `UserMenuItem` has no `disabled` field. The guard in `onLogout` covers that, and UI-01 already changes `UserMenuItem`. Without JavaScript the menu doesn't open at all (Radix), so logout needs JavaScript. That is unchanged.
- **Verified:** `pnpm typecheck`, `lint` and `format:check`. Against the running `pnpm dev` with docker-compose Postgres, using Playwright: on `/play`, the banner has the avatar and no separate name text. With the action's POST aborted (`internetdisconnected`), logout shows the alert and stays on `/play`. The console has only the forced `Failed to fetch`. After removing the block, logout lands on `/login`, the session cookie is gone, Back doesn't return to `/play`, and no console error is logged, so the rethrown redirect is handled.

**Fix:** Remove the duplicate "Unnamed Hero" (it appears both as text and in UserMenu). Handle logout failures, and call `router.refresh()` after logout so server components re-evaluate.

**Note (from WEB-06):** logout is now a Server Action (`src/app/play/play.actions.ts`) whose `redirect()` re-renders the server tree, so `router.refresh()` is no longer needed. Failure handling is still open: `onSelect: () => void logout()` ignores a failed call (e.g. the network is down).

### WEB-09 — Type-safe error code translation

**Status:** ✅ DONE (2026-11-11)

**Notes:** The runtime half, done at the point where API responses enter the web app (`postToApi`), so every type after it is true at runtime:

- **Shared:** `ApiErrorCode` is now derived from a runtime list, `API_ERROR_CODES` (`as const`), with an `isApiErrorCode()` guard (`packages/shared/src/types/errors.ts`). This reverses the earlier "type-only union, nothing needs the codes at runtime" comment: the check needs them. It costs nine strings in the bundle, and only the server (`postToApi`) uses them. New `errors.spec.ts` covers every listed code and rejects an unknown code, a lowercase one, `''`, `undefined`, `null`, a number and an object.
- **Mapping function:** `toErrorCode(code: unknown): ErrorCode` in `apps/web/src/i18n/errorCode.ts`, where `ErrorCode = ApiErrorCode | 'GENERIC'`. `GENERIC` was already in `en.json`, but nothing used it. `FormState.error` is now an `ErrorCode`. The compile-time half still holds: next-intl types `tErrors(error)`, so a code without a message fails `tsc`. Red check: deleting `GENERIC` from `en.json` fails `useFormAction.ts`.
- **`postToApi`:** on an error response it reads `code` from the body (any JSON, not only an object) and returns `toErrorCode(code)`. An unknown or missing code is logged with the status and the first 200 characters of the body. **Deviation:** the failure is now `{ code }` only, not the whole `ApiErrorResponse`. The actions only ever read `code`, the English `message` is for developers (it goes to the log for an unknown code), and passing an unchecked `message`/`details` along would bring back the unchecked cast this task removes. If a form later needs `details` (per-field `VALIDATION_FAILED`), it should be parsed there. `INTERNAL_ERROR` from an unreachable API lost its two English messages for the same reason. They were never shown, and the log keeps the cause.
- **Not done:** the success body (`data as TData`) is still unchecked. Parsing it with the shared schemas is a separate change, so it is noted under WEB-10. No unit test for `postToApi` or `toErrorCode`, because `apps/web` has no test runner yet (WEB-10).
- **Docs:** CLAUDE.md (errors, where code lives), ARCHITECTURE "Error responses", an `Update` line on `docs/DECISIONS.md` #018.
- **Verified:** `pnpm typecheck`, `lint`, `format:check`, shared `test` (31) and API `test` (59). In the running app (`pnpm dev`, docker-compose Postgres, Playwright): a duplicate register shows "This email is already registered.". Then, with the API's code temporarily changed to `EMAIL_TAKEN_V2` (reverted), the same register showed "Something went wrong. Please try again." and kept the email. The dev server log had `BFF: …/auth/register answered 409 with an unknown error code: {"code":"EMAIL_TAKEN_V2",…}`. This left two `web09-…@example.com` players in the local dev database.

**Problem:** `ApiError.code` is typed as `AuthErrorCode`. `tErrors(err.code)` breaks on any code missing from `en.json`.

**Fix:** Add a mapping function with a `GENERIC` fallback for unknown codes, typed against the shared code union. Align with API-08.

**Note (from API-08):** `ApiError.code` is now `ApiErrorCode`, and `en.json` has every code, so the compile-time half is done: a code without a message fails `tsc`. What is left is the runtime half: `apiPost` takes `data.code` from the response unchecked (since WEB-06 that is `postToApi` in `src/http/server/postToApi.ts`, and the actions return the code to the forms), so a code the web app doesn't know (an API deployed ahead of the web app) still reaches `tErrors`.

### WEB-10 — Unit and component testing setup for `apps/web`

**Status:** ✅ DONE (2026-11-12)

**Notes:** Vitest in `apps/web`, with the cases from the notes below, and a security fix the tests turned up:

- **Setup:** `vitest`, `jsdom`, `@testing-library/react`, `/user-event`, `/jest-dom` and `/dom` (a peer of `/react`) as dev dependencies; `test` (`vitest run`, so the root `pnpm test` and CI run it) and `test:watch` scripts. `vitest.config.mts` uses `resolve.tsconfigPaths` for `@/*` and needs no React plugin (Vite's Oxc transform handles the JSX). `test/setup.ts` adds the jest-dom matchers, mocks `server-only` (only Next.js resolves it to a no-op; elsewhere it throws) and calls `cleanup()` after each test, which Testing Library only does by itself when test globals are on. Helpers in `test/`: `formData()` and `renderWithIntl()` (the forms under `NextIntlClientProvider` with `en.json`). Specs sit next to the file as `.spec.ts(x)`, like `apps/api` and `packages/shared`.
- **Deviation, jsdom instead of browser mode:** "consistent with `packages/ui`" is kept for the runner, not the environment. The UI story tests need a real browser for layout and Radix; these tests check logic and DOM text, mock `next/navigation` and the actions module, and run in ~2 s without Playwright. Whatever needs a real browser and server is WEB-11.
- **Tests (87):** `routeHelpers` (`buildPath`; `getSafeRedirect` with protocol-relative, backslash, tab/newline, absolute, `javascript:`/`data:` and relative targets), `parseForm` (every case from the WEB-05 note), the `loginForm`/`registerForm` definitions, `toErrorCode` (every API code, plus unknown ones), `postToApi` with `fetch` stubbed (the WEB-09 note's cases, plus which ones log), the `login`/`register` actions with `@/http/server` and `redirect()` mocked (an invalid form never reaches the API, `register` drops `confirmPassword`, no password in the returned state, cookie set and redirect only to a safe target), and both forms (inline errors block the action, the action's error and email shown again, `GENERIC`, client errors hide a stale server error, pending button, `?registered`, the hidden `redirect` field). `useFormAction` is covered through the forms rather than with a stub action: that is how it is used, and a separate test would repeat the same cases. "Redirect on success" is asserted on the actions, since the forms themselves never redirect.
- **Security fix, agreed with the owner:** `getSafeRedirect` accepted `/\t/evil.com` and `/\n/evil.com` (`%09`/`%0A` in `?redirect=`). A browser strips tabs and newlines while parsing a URL, so either one becomes `//evil.com`: an open redirect after login. It now parses the target with `new URL()` against a placeholder origin, rejects anything that leaves it, and returns the parsed path (control characters gone). The new cases failed against the old code. Not reproduced end to end in a browser. The AI review of PR #31 then found that this normalization opened a new hole: parsing resolves dot segments, so `/.//evil.com` (also `/a/..//evil.com`, `/%2e//evil.com`, `/./\evil.com`) stays on the placeholder origin but comes back as the path `//evil.com`, protocol-relative once returned. The old code returned the string unchanged, which a browser resolves to a path on the same host, so this was a regression of the first fix. A result that starts with `//` is now rejected; those cases are in `routeHelpers.spec.ts` and `login.actions.spec.ts`, and they failed against the first fix.
- **Found, not fixed:** the email inputs are `type="email"` in a form without `noValidate`, so for most malformed emails (`nope`) the browser blocks the submit with its own untranslated tooltip before `onSubmit` runs, and `invalidEmail` only shows for an address the browser accepts but Zod doesn't (`a@b`). The tests use `a@b` for that reason. Whether to add `noValidate` is a UX call for a later task. The success body of `postToApi` (`data as TData`, WEB-09 note) is still unchecked.
- **Docs:** CLAUDE.md (tech stack, test file naming), ARCHITECTURE "Testing", and the "Tests to write" list in `docs/features/01-auth.md`.
- **Verified:** `pnpm test` (shared 31, API 59, UI 14, web 87), `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm --filter web build`, and a fresh clone with the diff applied (`pnpm install --frozen-lockfile`, then the web `test` and `typecheck`).

**Fix:**

- Add Vitest (consistent with `packages/ui`) with React Testing Library, and a `test` script.
- Cover `routeHelpers` (especially the `getSafeRedirect` attack cases), the Zod schemas, and both forms: inline errors, server error rendering, and redirect on success.

**Note (from WEB-05):** `src/forms/parseForm.ts` is a pure function (a `FormData` in, data or field errors out) and the first thing to cover: since WEB-05 it is the validation gate of the `login` and `register` actions, and the AI review of PR #27 asked for its tests. Cases that could break silently: a field outside the form's message keys (the hidden `redirect`) must not trip the strict shared schema; a message the schema sets itself (the `passwordsDoNotMatch` refine) must win over the field's key; a non-string entry (a `File`) must become `''`; only the first error per field is kept. Then the actions, with `postToApi` mocked (an invalid form never reaches it, `register` doesn't send `confirmPassword`, passwords never come back in `values`). `useFormAction` can be tested with a stub action. Planned as the next task after WEB-05, ahead of WEB-07 to WEB-09.

**Note (from WEB-09):** cover `toErrorCode` (`src/i18n/errorCode.ts`) and `postToApi`'s error path with `fetch` mocked: a known code passes through, an unknown or missing code and a non-object JSON body give `GENERIC`, a body that isn't JSON or a rejected `fetch` give `INTERNAL_ERROR`. `postToApi` still casts the success body (`data as TData`); parsing it with a schema is a candidate follow-up.

**Note (from WEB-06):** the forms call Server Actions (`*.actions.ts`) through `useActionState`. The actions are plain async functions, testable with `next/headers` and `postToApi` mocked (`redirect()` throws, so assert on that); the forms can be tested with the action mocked.

### WEB-11 — E2E tests with Playwright

**Status:** ✅ DONE (2026-11-12)

**Notes:** `apps/e2e` as planned (`@playwright/test`, config, tsconfig, ESLint with `eslint-plugin-playwright`, which catches a missing `await` on an assertion; scripts `test:e2e`, `test:e2e:ui`, `test:e2e:report`, `lint`, `lint:fix`, `typecheck`), root `test:e2e`, `test:e2e:ui` and `test:e2e:report` (the report command Playwright prints, `pnpm exec playwright show-report`, fails from the repo root, where Playwright isn't installed), the three tests in `tests/auth.spec.ts`, an `e2e` job in `ci.yml`, and output folders in `.gitignore`. Deviations, each found by running it:

- **No global setup:** Playwright starts its `webServer`s before global setup (`createGlobalSetupTasks` runs the plugin setup first), so the API would connect to a database that doesn't exist yet. The API's server command runs `prisma migrate deploy` first instead; it creates `ashen_contracts_e2e` when it is missing (checked against a dropped database), so no script is needed.
- **`dist-e2e/` instead of `nest build`:** `nest build` empties `apps/api/dist/`, which `nest start --watch` in a running `pnpm dev` runs from; the first run restarted the developer's API. The e2e API is compiled with `tsc -p tsconfig.build.json --outDir dist-e2e` (what `nest build` runs here: the tsc compiler, no assets) and started with `node dist-e2e/main.js`, the same as `start:prod`. `dist-e2e/` is in `.gitignore`, the API's ESLint ignores and an `exclude` in its `tsconfig.json` (which has no `include`). `next build` doesn't collide: `next dev` keeps its output in `.next/dev`.
- **Servers started with `exec`, not through pnpm:** Playwright stops a server by killing the shell's process group, and pnpm 12 runs its child in a group of its own, so `pnpm start` left the servers running and Playwright waited for them forever (the first local run hung after the tests). Each `webServer` sets `cwd` to its app, runs the build steps through pnpm and `exec`s the server binary.
- **A unique IP per test:** the API allows 3 registrations an hour per IP (#017), and the three tests register four times, more with retries or repeated runs against a reused server. A fixture (`tests/fixtures.ts`) gives each test its own `X-Forwarded-For` address next to its unique email, and the BFF forwards it as `X-Client-IP` with the shared secret, which is how a real player's IP reaches the API. That relies on `next start` passing the header through (Vercel overwrites it; noted in #017). Rejected: a switch that turns the limits off, since it would put a test-only setting in production config and the tests would no longer run the real one.
- **One Playwright version:** the catalog pins `~1.63.0`, not `^1.63.0`. With a caret, the new workspace resolved 1.65.0 next to the UI package's 1.63.0; a minor version brings a new browser build, so it should be bumped on purpose. The lockfile holds only 1.63.0.
- **Smaller choices:** the API runs with `NODE_ENV=production` (as deployed; no Swagger), and every variable either server reads is set in the config, so a developer's `.env` files can't leak in. The CI job installs `--only-shell chromium`, like `verify`, since the tests run headless. Reporters: `html` locally, `github` + `html` in CI. Traces: `on-first-retry` in CI as planned, but `retain-on-failure` locally, where there are no retries and `on-first-retry` would never record one; plus a screenshot of every failed test.

Docs: an `Update` line in ADR #015 (the three deviations above that change the design), ARCHITECTURE "Testing" (how to run and debug), README "Getting started" and project structure, CLAUDE.md (tech stack, structure, commands), and the test list in `docs/features/01-auth.md`, whose known gaps are now closed.

Verified locally with `docker compose up -d`: `pnpm test:e2e` from a cold start (e2e database dropped, no servers running) passes 3/3 and leaves no server running; a rerun against reused servers passes in ~2 s; a running `pnpm dev` on 3000/3001 kept serving, its API process untouched. With `CI=1` and a deliberately broken heading assertion, the test failed after two retries, `playwright-report/` was written and `test-results/…-retry1/trace.zip` held the trace (assertion restored afterwards). A fresh clone with the diff applied passes `pnpm install --frozen-lockfile`, the e2e `lint` and `typecheck`, and `CI=1 pnpm test:e2e` (3/3). `pnpm lint`, `pnpm format:check`, `pnpm typecheck` and `pnpm test` pass. **Not verified:** the `e2e` job on GitHub Actions; it runs on the first push.

**Depends on:** REPO-02 (done). Decisions are in `docs/DECISIONS.md` #015; this is the setup plan.

**Fix:**

- **Workspace:** create `apps/e2e` (`package.json` with `@playwright/test`, `playwright.config.ts`, `tsconfig.json`, ESLint config, `tests/`). Scripts: `test:e2e`, `lint`, `typecheck`; no `test`, `dev` or `build`, so the recursive root scripts skip it. Root `test:e2e` runs `pnpm --filter e2e test:e2e`.
- **One Playwright version:** add `playwright` and `@playwright/test` to the pnpm catalog and switch `packages/ui` to `catalog:` too.
- **Database:** global setup creates `ashen_contracts_e2e` in the docker-compose PostgreSQL if missing, then runs `prisma migrate deploy` (via `pnpm --filter api`) against it.
- **Servers:** `webServer` entries build and start the API (`nest build` + `start:prod`) and the web app (`next build` + `next start`) on dedicated ports (proposal: API 3101, web 3100), passing `DATABASE_URL`, `JWT_SECRET` (dummy), `BFF_SECRET` (the same dummy to both servers, since API-06), `PORT`, `CORS_ORIGIN` and `API_URL` through `env`. `dotenv` does not override variables that are already set, so a developer's `.env` cannot leak in. `reuseExistingServer: !process.env.CI`. Check that this works next to a running `pnpm dev` (Next.js 16 keeps dev output in `.next/dev`).
- **Config:** Chromium only, `baseURL` from the web port, `retries: 2` and `trace: 'on-first-retry'` in CI, HTML report.
- **Tests:** register → login → `/play` → logout; logged out, `/play` redirects to `/login?redirect=/play`, and logging in from there lands back on `/play`; a duplicate email shows the inline error. Each test registers its own user with a unique email (a small helper). Prefer role- and label-based locators (`getByRole`, `getByLabel`) over CSS selectors.
- **CI:** an `e2e` job in `ci.yml`, in parallel with `verify`: PostgreSQL 17 as a service container, `pnpm install --frozen-lockfile`, `playwright install --with-deps chromium`, `pnpm test:e2e`, and on failure `actions/upload-artifact` with `playwright-report/` and `test-results/` (short retention).
- **Docs:** README "Getting started" and ARCHITECTURE (how to run e2e, `pnpm --filter e2e exec playwright test --ui` for debugging), CLAUDE.md commands and tech stack.

**Done when:** `pnpm test:e2e` passes locally after `docker compose up -d`, the `e2e` CI job is green, and a deliberately broken assertion produces a downloadable report with a trace.

**Not now:** Firefox/WebKit, a `storageState` setup project, and moving the API integration tests into the job that has a database (a candidate follow-up task once the job exists).

### WEB-12 — Validate the web app's environment

**Status:** ✅ DONE (2026-11-14)

**Problem:** `apps/web` reads `API_URL` and `BFF_SECRET` straight from `process.env`, with no validation. Since API-06 the BFF sends `X-BFF-Secret` to `API_URL`, so an `http://` URL in production would send the secret in clear text.

**Note (from WEB-02):** `src/config/serverEnv.ts` now exists, with `API_URL` (`z.url()`) validated on first use, not at startup, because `next build` in CI runs without the variable. This task extends it: `BFF_SECRET` (still read in `bffHeaders.ts`), the `https://` rule, and a startup check (e.g. `instrumentation.ts`) that doesn't run during the build. Also decide whether `postToApi` (formerly `proxyToApi`, WEB-06) needs a timeout, given Render's slow cold starts (#020).

**Fix:** A Zod schema for the web app's server-side env (like `apps/api/src/config/env.schema.ts`), checked at startup: `API_URL` a URL that must be `https://` when `NODE_ENV` is `production`, and `BFF_SECRET` at least 32 characters. Read the variables through it instead of `process.env`.

**Notes:**

- **Schema:** `src/config/serverEnv.ts` now declares every server-side variable: `NODE_ENV` (required enum, as in the API; Next.js always sets it), `API_URL` (`z.url()` limited to `http`/`https`) and `BFF_SECRET` (`min(32)`, the API's rule). `bffHeaders.ts` and `session.ts` (the cookie's `Secure` flag) read through `getServerEnv()`; no `process.env` is left in `src/` apart from `NEXT_RUNTIME` in `instrumentation.ts`. A pure `parseServerEnv()` is exported for the unit tests (`serverEnv.spec.ts`).
- **Deviation, the `https://` rule:** in production `http://` is still accepted for `localhost`, `127.0.0.1` and `[::1]`. The e2e tests run a production build against the API on `http://localhost:3101`, and loopback traffic never leaves the machine, so the secret isn't exposed. The rule is an object-level `refine` with Zod's `when` option: Zod runs object refinements even when a field already failed, and this one needs a parseable URL (the unit test for an invalid URL caught that).
- **Startup check:** `src/instrumentation.ts` calls `getServerEnv()` in `register()`, Node.js runtime only. It doesn't run during `next build` (verified: a build with no variables and no `.env.local` succeeds), so lazy validation stays for the build and the check covers `next dev`/`next start`. Next.js doesn't exit when `register()` throws: it logs "Failed to prepare server" with every Zod issue and answers each request with a 500. Accepted: on Vercel there is no long-running process to stop anyway, and the log names the problem.
- **Timeout (decided: yes):** `postToApi` and `getCurrentUser` pass `AbortSignal.timeout(API_TIMEOUT_MS)`, 90 s (`src/http/server/apiTimeout.ts`, not exported from the barrel). Render's free API takes up to about a minute to wake (#020), so a shorter limit would fail the first request after every idle spell; without one, Node's fetch waits up to 5 minutes for headers, Vercel's function limit on the free plan, so a hung API would end in a platform error instead of the form's `INTERNAL_ERROR` message. `getCurrentUser` covers the same API, so it gets the same limit; its timeout signal opts its `fetch` out of Next.js's memoization, which `cache()` already covers (comment updated).
- **Verified:** `pnpm lint`, `pnpm typecheck`, `pnpm test` (97 web tests, new `serverEnv.spec.ts`), `pnpm format:check`, `pnpm test:e2e` (production build on `http://localhost`, 3 passed), plus `next start` by hand with no variables, an `http://` non-loopback URL and a 31-character secret (each logged its Zod issue and answered 500) and with valid values (200).
- **Docs:** CLAUDE.md (server env goes through `getServerEnv()`, declared in the schema and `.env.example`) and `apps/web/.env.example` (the rules).

### WEB-13 — Optional: a rate limiter in the BFF

**Status:** 🚫 DROPPED (2026-11-15)

**Notes:** Dropped after discussing it with the owner, by the same measure as API-12 and API-13 (`docs/DECISIONS.md` #019). The precondition, a known deployment, is now met (#020: the web app on Vercel), and that is what rules the limiter out. It adds no security: the API is public, so a limiter in the BFF can be bypassed, and the API already limits login and register per player IP and per email (#017). On Vercel, Server Actions run as serverless functions that don't share memory, so the limiter needs a shared store: a free Upstash Redis account, two more env vars in `serverEnv.ts`, a token to rotate, and a fallback for local development and the e2e tests. All it would save is the BFF → API round trip on attempts the API rejects anyway, which costs nothing at a portfolio's traffic. Render's spin-down (#020) doesn't change that: a rejected attempt only reaches a sleeping API if nobody has used it for 15 minutes. Revisit if the API gets a cost that grows with traffic (the trigger #019 names), or once Redis is hosted for BullMQ (v0.4) and a shared store would come for free. #017's alternatives now point here. No code changes.

**Problem:** Since API-06 the API limits login and register; every rejected attempt still costs a round trip from the BFF to the API.

**Fix:** Only once the deployment is known: a limiter in the Server Actions (since WEB-06 there are no route handlers; or `proxy.ts`) as an extra layer, never instead of the API's (the API is public). On Vercel it needs a shared store (e.g. Upstash Redis), because serverless instances don't share memory. See `docs/DECISIONS.md` #017.

### WEB-14 — `@types/node` in `apps/web` behind the Node version

**Status:** ✅ DONE (2026-11-29)

**Notes:** Took the catalog option: `@types/node` `^24.19.2` is now in the pnpm catalog (`pnpm-workspace.yaml`, next to TypeScript, Zod and Playwright), and `apps/web`, `apps/api` and `apps/e2e` reference it as `catalog:`, so the three can no longer drift apart. `apps/api` and `apps/e2e` keep the version they had; only `apps/web` moves from `^20`. The lockfile shrank because the separate Node 20 type tree is gone. Verified: `pnpm peers check` reports no issues, `pnpm typecheck` passes in every workspace, and `pnpm test` passes (shared 31, api 59, ui 18, web 97).

**Problem:** Found during UI-07 (`pnpm peers check`). `apps/web` declares `@types/node` `^20`, while the repo runs Node 24 (`.nvmrc`), `apps/api` and `apps/e2e` use `^24`, and Vitest 5 wants `^22 || >=24`. Types for Node 20 can also miss APIs the web app could use on Node 24.

**Fix:** Bump `apps/web`'s `@types/node` to the same `^24` range as the other workspaces (or move it to the pnpm catalog so they can't drift apart again).

**Done when:** `pnpm peers check` reports no issues, and `pnpm typecheck` and `pnpm test` pass.

---

## UI — `packages/ui`

### UI-01 — UserMenu: circular import and keys

**Status:** ✅ DONE (2026-11-17)

**Notes:**

- **Import:** `userMenu.component.tsx` imports `Avatar` from `../avatar/avatar.component`, not from the `'..'` barrel that re-exports `UserMenu` itself. Stories still import from `'..'`: they aren't part of the barrel, so they can't form a cycle, and importing like a consumer does is the point.
- **Keys:** `UserMenuItem` has a required `id`, used as the React key. Labels are translated, so they change with the locale and can repeat.
- **Note taken up, `disabled`:** `UserMenuItem` has an optional `disabled`, passed to Radix `DropdownMenu.Item`, which then ignores selection and sets `aria-disabled`/`data-disabled` (styled muted, `cursor-not-allowed`). `PlayNavbar` disables "Log out" while the logout transition is pending, and its `if (isLoggingOut) return` guard in `onLogout` is gone.
- **Verified:** a new story, `WithDisabledItem`, with a play function: the disabled item has `aria-disabled` and clicking it doesn't call `onSelect`, while the enabled item does. It is the first interaction test in `packages/ui`. With the `disabled` prop removed from the component, it fails. Also `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm test` (15 story tests, 97 web tests) and `pnpm test:e2e` (3 passed, logout included).

**Fix:** Import `Avatar` directly from its file, not from the `'..'` barrel. Give `UserMenuItem` an `id` and use it as the React key instead of `label`.

**Note (from WEB-08):** consider a `disabled` field on `UserMenuItem` too (Radix `DropdownMenu.Item` supports it), so `PlayNavbar` can disable "Log out" while the action is pending instead of ignoring repeat clicks in `onLogout`.

### UI-02 — `cn()` helper and safer Button defaults

**Status:** ✅ DONE (2026-11-17)

**Notes:**

- **`cn()`:** `packages/ui/src/utils/cn.ts`, `twMerge(clsx(inputs))`, with `clsx` ^2.1.1 and `tailwind-merge` ^3.7.0 (the 3.x line supports Tailwind v4) as dependencies of `packages/ui`. The default `twMerge` config already resolves the project's `@theme` tokens (checked: `bg-brand-600` vs `bg-error`, `text-sm` vs `text-ink-muted`, `font-semibold` vs `font-heading` all merge correctly), so no `extendTailwindMerge`. It isn't exported from the package: nothing in `apps/web` needs it yet (start local, promote on a second use).
- **Deviation, "every component":** `cn()` is used where classes are combined: `Button`, `Input` (the error border) and `Avatar` (the size). `Modal`, `Navbar` and `UserMenu` have only static class strings and no `className` prop, so `cn()` would add nothing there; giving them a `className` prop is not part of this task.
- **`Button`:** `type` defaults to `'button'`. The two forms in `apps/web` already pass `type="submit"`, so nothing changed there. The `Modal` close button and the `UserMenu` trigger already have `type="button"` (Radix `Dialog.Close` sets it; the trigger sets it by hand).
- **Verified:** two new Button stories with play functions: `InsideForm` (no `type` → `type="button"`, a click doesn't submit the form) and `ClassNameOverride` (`bg-error px-8` replaces `bg-brand-600` and `px-5`, `py-2` stays). Both fail with string concatenation and no default `type`. Also `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm test` (17 story tests) and `pnpm test:e2e` (3 passed: the login and register forms submit).
- **Docs:** `docs/ARCHITECTURE.md` (Component library) describes both conventions.

**Fix:** Add `cn()` (`clsx` + `tailwind-merge`) so a `className` override replaces conflicting classes instead of being concatenated, and use it in every component. Default `Button` to `type="button"`; forms pass `type="submit"` explicitly.

### UI-03 — Localizable Modal close label

**Status:** ✅ DONE (2026-11-19)

**Notes:** `Modal` has an optional `closeLabel` prop, the accessible name of the ✕ button, defaulting to `'Close'`, so existing uses keep working. `packages/ui` stays free of next-intl: the app passes a translated string. `apps/web` doesn't use `Modal` yet, so nothing there changed; its first use should pass `closeLabel={t(...)}`. Verified with a new story, `WithCloseLabel`, with a play function: the dialog opens, the ✕ button is named "Zamknij" (no "Close" button), and clicking it closes the dialog. It fails with the hardcoded `aria-label="Close"` back. Also `pnpm lint`, `pnpm typecheck`, `pnpm format:check` and `pnpm test` (18 story tests).

**Fix:** Replace the hardcoded `aria-label="Close"` with a `closeLabel` prop that has a default value.

### UI-04 — Keep `theme.css` to tokens only

**Status:** ✅ DONE (2026-11-20)

**Notes:**

- **Change:** `packages/ui/src/styles/theme.css` no longer imports Tailwind; its header comment says consumers import `tailwindcss` first and the tokens after it. Storybook's `preview.tsx` imports a new `.storybook/preview.css` that does exactly that, like `apps/web/src/app/globals.css` already did, so `apps/web` needed no change.
- **The duplicate was real, but small:** the minifier merges most of the second copy of Tailwind's preflight, so every `@layer` appeared once before the change too. What it couldn't merge were the two `@supports` blocks for `::placeholder`, which were in the production CSS twice. Diffing `next build`'s CSS before and after (17,128 → 16,887 bytes) shows that those two duplicated rules are the only difference, so nothing else changed for the web app.
- **Verified:** that diff; `build-storybook` output has one of each `@layer` and the utilities the components use (e.g. `.bg-brand-600`, `.data-disabled:text-ink-muted`), so Tailwind's source detection still finds `src/` from `.storybook/`. Also `pnpm lint`, `pnpm typecheck`, `pnpm format:check` and `pnpm test` (18 story tests).
- **Docs:** `docs/ARCHITECTURE.md` (Component library) says how `theme.css` is consumed.

**Problem:** `theme.css` runs `@import "tailwindcss"`, and `apps/web/globals.css` imports Tailwind as well, which risks duplicated base styles.

**Fix:** Keep only `@theme` tokens in `theme.css`, and import Tailwind in the consumers (Storybook `preview`, web `globals.css`). Verify that the CSS output contains no duplicates.

### UI-05 — Storybook config cleanup

**Status:** ✅ DONE (2026-11-20)

**Notes:**

- **Config:** `.storybook/main.ts` drops the `../stories/**` globs and `@storybook/addon-onboarding` (removed from `devDependencies` too). Deviation: the `../src/**/*.mdx` glob went as well. No MDX files exist, and every test run warned that it matched nothing; add it back with the first MDX page.
- **Fonts:** `@fontsource-variable/cinzel` and `@fontsource-variable/inter` (devDependencies, imported in `preview.tsx`): self-hosted variable fonts, like next/font gives `apps/web`, so Storybook and the story tests need no network. Fontsource names them 'Cinzel Variable' and 'Inter Variable', so `preview.css` points `--font-heading`/`--font-body` at them with `@theme inline`, as `apps/web/src/app/globals.css` does for next/font. Checked in a running Storybook: both fonts load (`document.fonts`), the computed families are right, and the heading renders in Cinzel.
- **a11y `'error'`:** switched. It found 6 `color-contrast` violations, 5 of them against a white background: Storybook renders stories on a white canvas, while the app is dark. `preview.css` now gives `body` the app's background, text colour and font, as `apps/web`'s `<body>` does (`bg-bg text-ink font-body`). That left two real ones. UI-02's `ClassNameOverride` story overrode the button with `bg-error`, which light text fails on (3.78:1); it now uses `bg-brand-700`, which tests the same merge. And `text-error` on `bg` was 4.49:1, under WCAG AA's 4.5:1, which affects the web app's form errors too: the `--color-error` token goes from `oklch(60% 0.2 25)` to `oklch(62% 0.2 25)`. Nothing uses `error` as a background, only for text and borders, so lighter is safe. With the old token, `Input`'s `WithError` story fails.
- **Verified:** `pnpm lint`, `pnpm typecheck`, `pnpm format:check` and `pnpm test` (18 story tests, all passing axe).
- **Docs:** `docs/ARCHITECTURE.md` (Testing) now describes the Storybook tests and the a11y check; they were missing from that list.

**Fix:** Remove the non-existent `../stories/**` globs and the `addon-onboarding` addon. Load the Cinzel and Inter fonts in Storybook as well. Consider switching a11y `test: 'todo'` to `'error'` once violations are fixed.

### UI-06 — Publish Storybook to Chromatic

**Status:** ✅ DONE (2026-11-22). Storybook: https://main--6b018ee0b59c87199d9f4f03.chromatic.com

**Notes:**

- **CI:** a `chromatic` job in `ci.yml`, in parallel with `verify` and `e2e`. It builds Storybook with pnpm (`build-storybook`) and uploads `packages/ui/storybook-static` with `chromaui/action@v18` (input names checked against its `action.yml`). The action doesn't build it itself, because it would have to guess how to run the script in a pnpm workspace. `fetch-depth: 0`, because Chromatic finds the baseline build through git history. `exitZeroOnChanges`: a visual change is for review on chromatic.com, not a CI failure, while a story that fails to render still fails the job. `autoAcceptChanges: main`: what reaches `main` was reviewed in its PR, so it becomes the new baseline. No TurboSnap (`onlyChanged`): with 18 stories a full build is far inside the free plan's monthly snapshots, and it adds configuration to explain.
- **No token, no job:** a small `chromatic-token` job checks whether the `CHROMATIC_PROJECT_TOKEN` secret is set, and `chromatic` runs only if it is (a job-level `if` can't read secrets). So merging this before the project exists, or a PR from a fork, skips the job instead of turning CI red.
- **README, in a second commit:** the link (`https://main--<appId>.chromatic.com`) exists only once the Chromatic project does, so the job went in first (#40) with README still saying "coming soon". The owner then created the project and the `CHROMATIC_PROJECT_TOKEN` secret, the job published the first builds on the PR and on `main`, and README now links the `main` build.
- **Verified:** `build-storybook` succeeds locally; the token check prints `present=false` for an empty token and `present=true` otherwise; `pnpm format:check`. In CI, once the secret existed, the `chromatic` job published Storybook from the PR and from `main`, and the README link answers 200.
- **Docs:** `docs/ARCHITECTURE.md` (Deployment) and CLAUDE.md (Tooling) mention the job and the secret.

**Depends on:** REPO-01

**Fix:** Add a Chromatic deploy step in CI, and put the Storybook link in README, replacing "coming soon".

### UI-07 — Storybook Vitest addon peer mismatch

**Status:** ✅ DONE (2026-11-22)

**Notes:**

- **Upgrade, not a pin:** `@storybook/addon-vitest` supports Vitest `^4 || ^5` from 10.6.4 on, so Storybook was upgraded instead of moving `packages/ui` back to Vitest 4, away from the rest of the repo. Every Storybook package moves together (`storybook`, `@storybook/addon-a11y`, `addon-docs`, `addon-vitest`, `react-vite`, `eslint-plugin-storybook`): `^10.6.6` in `package.json`, 10.6.7 in the lockfile. `@chromatic-com/storybook` 5.3.1 already accepts any 10.x.
- **Why not the newest, 10.6.8:** it was two days old. The lockfile was resolved with `--config.minimum-release-age=10080` (7 days), so it picked 10.6.7 (12 days old). A 14-day cutoff failed: the lockfile on `main` already holds three packages younger than that (`@testing-library/user-event` 14.6.9, `tldts` and `tldts-core` 7.4.21), and pnpm checks the whole lockfile. Making a release-age policy permanent (`minimumReleaseAge` in `pnpm-workspace.yaml`) is a repo-wide supply-chain decision, not part of this task.
- **Verified:** `pnpm peers check` has no entries for `packages/ui` any more. A fresh clone with the diff applied installs with `--frozen-lockfile` (as CI does). `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm test` (18 story tests) and `build-storybook` pass. The lockfile diff contains only Storybook packages.
- **Found on the way:** the one peer warning left, `@types/node` ^20 in `apps/web` against Vitest 5's `^22 || >=24`, belongs to `apps/web`; recorded as WEB-14.

**Problem:** Found during CRIT-03 (`pnpm peers check`). `@storybook/addon-vitest@10.6` supports `vitest` and `@vitest/browser-playwright` `^3 || ^4`, but 5.0.2 is installed. Story tests may break or behave unpredictably.

**Fix:** Either upgrade Storybook to a version that supports Vitest 5, or pin Vitest to 4.x in `packages/ui`. Then run the story tests to confirm.

**Done when:** No peer warnings for `packages/ui`, and the story tests run green.

---

## GAME — Product and game design

### GAME-01 — Define what "contracts" are in the game

**Status:** ✅ DONE (2026-11-25)

**Notes:** Decided with the owner, against the task's suggestion: a contract is **not** the everyday action. The everyday action is an **adventure**, one visit to a location picked on the map: instant, paid with energy (cost per location), resolved server-side into an outcome from the location's pool, followed by "Go again" or "Back to map". Contracts are special missions for a grown character in harder locations (requirements, bigger reward, own narrative arc), designed only after the base loop works; they may not be in the first versions at all. Further owner decisions: timed expeditions are gone, and the first action with a real-world duration (and the first BullMQ job) is stronghold training, as ADR #001 and ARCHITECTURE already say; outcomes start as ready effects (text plus a fixed effect), with choices, skill checks and item-gated resolutions as a later outcome type. The owner also described the game shell, now in GAME_DESIGN "Screen layout": a top bar (logo, character name, energy, level, avatar menu with settings and log out), navigation on the left, the character on the right, and a URL-driven center column. Changes: GAME_DESIGN (new "Core loop", "Adventures", "Contracts", "Screen layout"; stronghold, randomness and skill checks reworded), ROADMAP (game layout in v0.1; v0.2 is now "Map & adventures" with a second location, the forest; interactive outcomes and the first item-gated resolution move to v0.3; contracts listed after v0.4), README and CLAUDE.md descriptions, "expedition" → "adventure" in feature specs 01, 03, 04, 05 and ARCHITECTURE's e2e line, and an `Update` line in ADR #001 (its first use is now training, not building and research). Following the PR review, the level stays out of the v0.1 layout, because leveling arrives in v0.3 and the v0.1 character has no level. The (uncommitted) `docs/design/` mockups predate the decision; their README and index say so. Verified with `pnpm format:check` and a grep for leftover "expedition" outside this file. Left for other tasks: GAME-02 and GAME-04 rest on timed expeditions (notes added there); the landing copy in `apps/web/messages/en.json` ("Raise your stronghold, sign the contracts…") still fits as a promise of later features and was not changed.

**Problem:** README and CLAUDE.md describe a stronghold with monster-hunting contracts and building/research. GAME_DESIGN and ROADMAP describe narrative expeditions and a mystery-origin character. Contracts don't appear in the roadmap at all, despite the game's name.

**Fix:** Decide what a contract is. One option is an expedition framed as a job taken from a notice board. Then make README, CLAUDE.md, GAME_DESIGN and ROADMAP tell the same story.

### GAME-02 — Bring BullMQ forward to v0.2 expeditions

**Status:** ⬜ TODO

**Problem:** The headline backend feature (ADR #001) first appears in v0.4, after the MVP checkpoint pressure point.

**Fix:** Make expedition resolution in v0.2 the first delayed BullMQ job, with a Socket.io "expedition finished" notification. Update the ROADMAP, ARCHITECTURE and the v0.2 feature spec.

**Note (from GAME-01):** adventures now resolve instantly for energy, so v0.2 has no timed action to queue, and the owner chose stronghold training (v0.4) as the first BullMQ job. Re-scope this task (e.g. another timed action worth bringing forward) or drop it.

### GAME-03 — Guest / demo account

**Status:** ⬜ TODO

**Problem:** Recruiters will not register to try a portfolio project.

**Fix:** Add a "Play as guest" button that creates a temporary player (or logs into a seeded demo account) with a pre-made character. Write a spec in `docs/features/`.

**Note (from API-13):** a seeded demo account that every visitor logs into with the same email would hit the per-email login limit (10 per 15 minutes, `docs/DECISIONS.md` #017) on its own, because successful logins count too: ten recruiters within 15 minutes lock the demo. Prefer a temporary player per visitor, or a guest endpoint outside the per-email limit.

### GAME-04 — Time acceleration for demos

**Status:** ⬜ TODO

**Fix:** Add a server-side `TIME_SCALE` config (e.g. 60× in demo) applied to energy regeneration and job delays, so a 30-minute expedition resolves in 30 seconds during a live demo. It must never be controllable from the client.

**Note (from GAME-01):** there are no timed expeditions any more; the scale now matters for energy regeneration (how fast a demo player can go again) and stronghold training.

### GAME-05 — Strengthen concurrency and idempotency in the specs

**Status:** ⬜ TODO

**Fix:**

- In `03-energy-resource.md`, specify an atomic spend (`UPDATE ... SET energy = energy - cost WHERE id = ? AND energy >= cost`), rather than read-check-write inside a transaction.
- In `05-first-blood-quest.md`, specify reward idempotency through a DB unique constraint or a conditional status update.
- Plan integration tests against a real Postgres (Testcontainers or the docker-compose DB).

### GAME-06 — Observability for the deployed demo

**Status:** ⬜ TODO

**Fix:** Add structured logging (`nestjs-pino`) with a request ID, and use it to surface errors from the deployed API. This pairs with `/health` from API-10.

---

## DS — Design system

Added on 2026-11-26. The app looks generic: `packages/ui/src/styles/theme.css` still carries the template's purple `brand-*` and Inter, and the components were styled one at a time. Before the v0.1 game screens are built, settle one visual direction, turn it into tokens and components, and write it down so new components stay consistent. All DS tasks go into one branch (`feat/ui-design-system`), one commit per task.

### DS-01 — Design skills for the agent

**Status:** ✅ DONE (2026-11-26)

**Fix:** Pick the agent skills worth copying for design work, read them, and vendor them under ADR 014 (pinned commit, `NOTICE.md`, licence).

**Notes:** Copied `frontend-design` from anthropics/skills (Apache 2.0, commit `e4bb5d9`), verbatim, into `.claude/skills/frontend-design/` with `LICENSE.txt` and `NOTICE.md`, and added it to `.prettierignore` like the other copied skills. It fits ADR 014 as a general technique adopted on purpose: it is short, written for apps as well as pages, and lists the traits that make generated design look generated. Rejected: [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) (MIT). Its current version is built for marketing sites (one section per 1440×900 screen, real photography, WebGL, Next.js as a static export), not for a text-heavy game interface; it can be reconsidered for the landing page. Worth knowing for DS-02: the skill's list of generated-design tells matches much of the Chronicle mockup (`docs/design/a-chronicle.html`, `design-tokens.json`): a near-black background with one warm orange accent close to `#D97757`, tracked all-caps labels, middle-dot meta strings, a monospace face for small data labels. Also fixed while here: the ROADMAP's E2E item was still unchecked although WEB-11 shipped it.

### DS-02 — Design brief

**Status:** ✅ DONE (2026-11-26)

**Notes:** Settled with the owner in a `grilling` session; the brief is in `docs/DESIGN.md`. The owner's answers moved it away from what the agent recommended in three places: the interface itself carries the mood and is heavily ornamented (the agent proposed a quiet interface with loud text), references are the Witcher, _Darkest Dungeon_ and _Fallen London_ / _Sunless Sea_, and the visual material is not fixed in the brief but chosen from proposals made in rounds (sketches, then full versions of one or two, then refinement). Everything in `docs/design/` from before was deleted, including `design-tokens.json` and the Chronicle mockup: kept in git history only. The owner's two logos are in `docs/design/assets/logo/`; they use different visual languages (photorealistic forged iron against a cel-shaded gold-and-violet mark), which the brief leaves open for round 1. The task's "Done when" asked for a palette, type and layout in the brief; deviation: those now come from the chosen proposal, because the owner wants to pick from visual options rather than fix them in words. Verified with `pnpm format:check`.

**Fix:** Settle the direction with the owner (`grilling`): subject, audience, references from real games and books, mood, what the one memorable element is, and what is banned. Weigh the Chronicle mockup against the `frontend-design` tells. Write the result to `docs/DESIGN.md` as the brief.

**Done when:** `docs/DESIGN.md` holds a brief the owner has agreed to, with a palette, type choices, a layout concept and principles.

### DS-03 — Tokens

**Status:** ✅ DONE (2026-11-29)

**Notes:** `packages/ui/src/styles/theme.css` now holds only the Reliquary tokens, as one Tailwind `@theme` block, the source of truth recorded in `docs/DECISIONS.md` #025 (no JSON or Style Dictionary: one consumer, already reading CSS). It clears Tailwind's default colours, type sizes, radii, shadows and fonts, so only project tokens generate classes. Colours have semantic names (surfaces `well`/`bg`/`surface`/`surface-raised`, `ink`, `ink-muted`, `frame`, the gold `primary` set with `on-primary`, `energy`, `focus`, `danger`, `error`, rarity `common`/`rare`), each with its contrast computed and written next to it; every text pair passes AA, and borders pass the 3:1 non-text minimum. Type is Metamorphous for headings and EB Garamond for text, with a scale of `small` (16 px, the floor), `body` (20), `h3`, `h2` and `h1` (40); there is one radius (`sm`, 2 px), two shadows (`panel`, `inset`) and motion defaults (150 ms, `ease-settle`). Fonts load with `latin-ext` through next/font in `apps/web` and through Fontsource in Storybook (`@fontsource/metamorphous`, `@fontsource-variable/eb-garamond` replace Cinzel and Inter). Every use of a removed token or default scale was renamed mechanically (`brand-*` → `primary`/`frame`/`focus`, `text-sm` → `text-small`, `rounded-lg` → `rounded-sm`, `shadow-xl` → `shadow-panel`); the primary button and the avatar now use `text-on-primary`, because bone text on gold fails contrast. Restyling the components (frames, notched buttons, the orb) is left to DS-04. Surprise: tailwind-merge reads an unknown `text-*` as a colour, so `cn('text-small text-ink')` dropped the size; `cn()` now registers the type and shadow names, and the `ClassNameOverride` story asserts that a size and a colour both survive. CI then failed that story's axe check: the real pointer rested on the button, so the component's `hover:bg-primary-hi` put bone text on light gold (1.21:1); the override now replaces the hover colour too. Storybook's `userEvent.hover` fires synthetic events only and does not trigger CSS `:hover`, so it cannot pin this locally. Deviation from the prototype: the 21 px `lead` size was dropped as too close to `body`. Verified: `pnpm lint`, `pnpm typecheck`, `pnpm test` (story tests with axe included) and `pnpm build` pass; every utility class used in `apps/web` and `packages/ui` exists in the built CSS, and no default palette or `text-sm` is left in it; the landing and login pages (`next start`) and the Button, Input, Avatar and Modal stories were reviewed in screenshots.

**Fix:** Turn the chosen direction into tokens in one source of truth (`theme.css`, or a token file that generates it; record the choice as an ADR): colour with WCAG contrast checked, type scale, spacing, radii, motion. Replace `brand-*` and Inter, and load the chosen fonts in `apps/web` and Storybook.

**Done when:** `theme.css` holds only the new tokens, `pnpm build` and the story tests pass, and no component uses a removed token.

### DS-04 — Components

**Status:** ✅ DONE (2026-12-01)

**Notes:** Split into two commits. First (2026-11-30): the existing components restyled on the Reliquary tokens, a new `Panel`, and the landing, login and register pages. `Button` has notched ends drawn on `::before` (border colour) and `::after` (fill), since a clip-path on the element would also clip its focus outline; the shapes are `clip-notch` and `clip-plaque` utilities in `theme.css`, next to new `shadow-frame` and `shadow-bar` tokens. `Button` gained `asChild` (Radix `Slot`), so the landing page's calls to action stay links. `Panel` is the framed surface (bronze border, inner bevel, gradient), with `ornate` adding the four corner spikes; `Modal` uses the same frame. `Input` is a sunken well with a bronze edge, `Navbar` the bronze-ruled top bar, `Avatar` a bronze-ringed medallion, `UserMenu` a framed menu with a gold marker on the highlighted item. The landing page is the Forge from round 1: the forged logo (a 1800 px JPEG through `next/image`) fading into the dark, rising embers and drifting smoke, all behind `motion-safe:` so reduced motion stops them; the page background carries the faint ember glow. Login and register sit in an ornate `Panel`. Axe cannot read a background painted on a pseudo-element, so it reports the button text as "incomplete" rather than checking it; those pairs were computed instead (on-primary on the gold gradient 6.3 to 11.4:1, ink on the secondary fill 12.8 to 14.1:1). Verified: story tests (22, axe included), web tests (97), `pnpm build`, and screenshots of the three pages at 1280 px and 390 px (no horizontal scroll) and of the Navbar, UserMenu, Modal, Panel and Button stories. A review comment on that PR caught that a focused invalid `Input` lost its red border; fixed, with a story test that waits for the border transition before reading the colour.

Second commit (2026-12-01): the components v0.1's game layout needs. `Orb` is the energy orb from round 3 (liquid fire in a bronze ring, `lg` for the left column, `sm` for the mobile top bar); the fill level eases to a new value, and a low wave rolls across the surface (two SVG wave strips sliding in opposite directions at 12 s and 19 s a loop; a first version that only drifted the prototype's blurred highlights was too faint to see), the one ambient motion on a game screen, recorded as an exception in `docs/DESIGN.md` "Motion" at the owner's request. Both are behind `motion-safe:`; the small orb and an empty one have no wave (checked in the stories, and in the browser with reduced motion emulated). Its number sits over the fire with a black `text-shadow-halo` (a new token, registered in `cn()`), and a new `energy-lo` colour token is the bottom of the liquid. `Meter` is the bar for XP: a sunken well with a bronze fill, since fire is reserved for energy and gold for the primary action. Both are `role="meter"` with an optional `valueText` for a translated "54 of 100", and clamp the value to the range. `NavItem` is the navigation plaque: a diamond socket for the icon, `aria-current="page"` for the current page, `asChild` for a Next.js `Link` (Radix `Slottable` puts the socket inside the link), and `locked` renders plain text with a hint instead of a disabled link, so it is neither tabbable nor announced as something to follow; its text is `common` (4.8:1) rather than the prototype's 50 % opacity, which failed contrast. `Choice` is a card around a native radio or checkbox (for origin and trait picks): the browser gives the keyboard and screen reader behaviour, the title names the input and the flavour text describes it, and the card follows the input through `has-checked:`/`has-focus-visible:`; the marker tells a radio from a checkbox as browsers do (a ring that gets a dot, a diamond socket that fills), and picking changes its shape, not only its colour. The card has no width of its own: it fills its container, so the form's layout sets the width. Neither the XP bar nor the choice card is in the prototypes; both were built from round 3's vocabulary (wells, bronze, sockets). Icons are props; the stories use game-icons.net fixtures in `.storybook/icons.tsx`, and which icon set the app ships is left to the game layout (v0.1). The mobile tab bar is also left to the layout. Verified: story tests (39, axe included), lint, typecheck, format, `build-storybook`, `pnpm --filter web build`, and Storybook screenshots of every new story.

**Fix:** Restyle the existing components (Button, Input, Modal, Navbar, Avatar, UserMenu) on the new tokens, and add the ones v0.1's game layout needs (panel, progress meter for energy and XP, navigation item, choice). Review each through Storybook screenshots, light on decoration, with visible focus and reduced motion respected.

**Done when:** every component has stories, the story tests (with a11y checks) pass, and the login, register and landing pages use the new look.

### DS-05 — Design docs and a component skill

**Status:** ✅ DONE (2026-12-01)

**Notes:** `docs/DESIGN.md` "Style guide" replaces the placeholder: five principles (the story first, square-cut metal, one job per colour, fixed depth planes, motion that answers the player), a table of token roles (when to use each colour, type, shape, shadow and motion token, and how to add one), a table of the existing components and when to use each, the ornament rules, a do and don't table drawn from what DS-03 and DS-04 ran into (a clip-path on a focusable element, axe's "incomplete" on pseudo-element backgrounds, opacity that fails contrast, descriptive comments), and a ten-step checklist for a new component. The new `ui-component` skill (`.claude/skills/ui-component/SKILL.md`) is the procedure around the guide: decide whether the component is needed and where it lives, find its reference in the round-3 prototypes, follow the closest sibling, build against the checklist, write stories with play tests, verify (tests with axe, contrast by hand, Storybook screenshots through the Playwright MCP, reduced motion), update the guide's tables, and report. CLAUDE.md points to both (the "Where to find more context" design line and the skills list), and so does the README's skills paragraph. Verified: every path, token, component and command the guide and the skill name exists (checked with a script), and `pnpm format:check`. Writing the checklist turned up two controls below its 44 px touch target: the `Modal` close button (36 px) and the `UserMenu` trigger (40 px); at the owner's request both are now 44 px (`size-11`), and their stories assert the size, which failed on the old values. The owner also raised `Avatar`'s `md` size from 40 to 44 px, so the medallion fills the whole trigger it is the face of; the `Navbar` shows it at that size too.

**Fix:** Finish `docs/DESIGN.md` as the style guide (principles, token use, do and don't, a checklist for a new component), add a project skill that applies it when a component is added to `packages/ui`, and point to both from CLAUDE.md.

**Done when:** a new component can be built from the docs alone, and CLAUDE.md links to them.

### DS-06 — Visual direction in rounds

**Status:** ✅ DONE (2026-11-27)

**Notes:** Round 1 (2026-11-26) is in `docs/design/round-1/`: five sketches (Crypt, Grimoire, Broadside, Forge, Lantern), each a landing page and the desktop game screen sharing one prototype script (`proto.js`: landing → game, map → adventure → outcome, energy), with screenshots and a scored comparison in `index.html`. Fonts were checked for Polish characters through the Google Fonts `latin-ext` subset (IM Fell, UnifrakturMaguntia, Macondo and Germania One failed). Icons are copied from game-icons.net (CC BY 3.0, credited in `icons.js` and the index). The owner picked the Forge landing page and none of the game screens: they all read as generated, because they shared one layout skeleton. Round 2 (same day) is in `docs/design/round-2/`: four game views in the Forge family with different compositions (Panorama, Map table, Fate cards, Reliquary). Shared scripts moved to `docs/design/shared/`; `proto.js` gained per-page view templates, and `scenes.js` draws placeholder location panoramas in SVG. On 2026-11-27 the owner picked Reliquary as the game screen, with three keepers (palette and ornaments, the energy orb, icons and item slots), one change (a primary button that is not red) and one borrowing (Panorama's SVG location art above the event text, inside Reliquary's own frame); recorded in `docs/DESIGN.md`. Round 3 (2026-11-27) is in `docs/design/round-3/`: one prototype from the Forge landing into Reliquary (location art above the event text, an account menu, a regeneration countdown under the orb, the character view, a mobile layout with a bottom tab bar and a "More" sheet), a component sheet with states, colour tokens and a WCAG contrast table (every pair passes AA), and four primary-button colours to compare (gold recommended). The styles live in `round-3/reliquary.css` as custom properties, ready for DS-03. `shared/scenes.js` now describes each location as data (a tone and layers from a fixed vocabulary), the base for DS-07. Verified by clicking through every prototype of all three rounds in a headless browser (no console errors) and reviewing screenshots at 1440 px and 390 px. The owner picked gold for the primary button (2026-11-27; recorded in `docs/DESIGN.md`) and closed the round without further changes; individual components get reworked as DS-04 builds them.

**Fix:** Run the rounds described in `docs/DESIGN.md` "Process" in `docs/design/round-N/`: sketches of as many directions as are worth trying, full versions of the chosen one or two (mobile, component sheet, the whole loop), and refinement of the winner. Each round gets an `index.html` and a scored comparison; the owner picks.

**Done when:** the owner has chosen one direction with desktop and mobile designs, and `docs/DESIGN.md` names it.

### DS-07 — Skill for location art

**Status:** ✅ DONE (2026-11-27)

**Problem:** Every location needs art in one consistent style. The round-2 landscapes (`docs/design/shared/scenes.js`) look right, but each was drawn by hand in code.

**Fix:** Describe a scene as data (a list of layers from a fixed vocabulary: ridge, pines, dead trees, mist, water, buildings, fire, smoke, moon, birds), render it to a static SVG file, and add a project skill that turns a location description into such a spec and file, following written style rules (layer order, depth, palette tones, composition, size budget).

**Done when:** given a short description of a new location, the skill produces an SVG that sits next to the existing scenes without looking out of place, and the style rules are written down.

**Notes:** The skill is `.claude/skills/location-art/`: `SKILL.md` (the procedure: description → spec → render → compare in the gallery), `STYLE.md` (canvas and safe area, four planes darker towards the front with mist between them, one light source, tones chosen by mood, one subject, a ban list, the budget, and a reference of every layer type) and `render.mjs`, which runs the browser generator `docs/design/shared/scenes.js` in a Node `vm` sandbox, validates a spec (tone, seed, layer types, required fields, at most 14 layers) and writes a static SVG (at most 60 kB). One generator serves both the prototypes and the files, so they cannot drift. Specs and SVGs live in `docs/design/assets/locations/`; where the game loads them from is left to the map feature (v0.2). The built-in specs stay in `scenes.js`, because the prototypes run from `file://` and cannot fetch JSON; `render.mjs --known` exports them. Deviations: the vocabulary gained `cave`, `graves` and `reeds` (needed by the test locations and reusable), and `render()` takes an `id` prefix and emits `xmlns`, so a standalone file is valid SVG. Verified with three new descriptions (a graveyard by a ruined chapel, a wolves' den, a drowned marsh with a witch's hut), rendered by following the skill and reviewed next to the built-in scenes in the new gallery `docs/design/locations.html`. The first pass showed a dome-like cave and headstones too small to read, so the cave outline became jagged and the graves larger. The round-3 prototypes still render with no console errors.
