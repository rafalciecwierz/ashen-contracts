# The Ashen Contracts

A browser-based idle/RPG game where players explore a dark-fantasy world through short narrative adventures, grow a character with a mysterious past, and later build a stronghold and take on contracts — built as a full-stack portfolio project to demonstrate production-grade frontend and backend engineering, not just another CRUD demo.

**Live demo:** _coming soon_
**Storybook (component library):** https://main--6b018ee0b59c87199d9f4f03.chromatic.com

[![CI](https://github.com/rafalciecwierz/ashen-contracts/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/rafalciecwierz/ashen-contracts/actions/workflows/ci.yml)
![status](https://img.shields.io/badge/status-in%20development-orange)
![frontend](https://img.shields.io/badge/frontend-Next.js%20%2B%20TypeScript-blue)
![backend](https://img.shields.io/badge/backend-NestJS%20%2B%20PostgreSQL-green)

---

## Why this project exists

I'm a frontend-focused software engineer with 5+ years of commercial experience (React, TypeScript, component libraries, Agile teams). I built this project to go deeper into full-stack architecture — specifically the kind of problems that don't show up in typical CRUD portfolio apps: server-authoritative time-based resource systems, background job queues, and real-time state sync.

Every architectural decision below is documented with reasoning in [`docs/DECISIONS.md`](./docs/DECISIONS.md) — happy to walk through any of them in an interview.

## What it does

Players pick a location on the map and go on an adventure there: it costs energy and resolves instantly into a narrative outcome (coin, items, XP, or trouble). Energy regenerates over time (calculated server-side, not trusted from the client). Later, the character unlocks a stronghold, where training takes real time and runs on a proper job queue rather than naive polling, and contracts: special missions in harder locations.

| Feature                                                 | Status         |
| ------------------------------------------------------- | -------------- |
| Auth & player state                                     | 🔶 in progress |
| Time-based resource regeneration (server-authoritative) | 🔶 in progress |
| Map, adventures & inventory                             | 🔲 planned     |
| Stronghold training via job queue (BullMQ + Redis)      | 🔲 planned     |
| Contracts (special missions)                            | 🔲 planned     |
| Real-time notifications (Socket.io)                     | 🔲 planned     |
| Player-to-player interaction (leaderboard/trading)      | 🔲 planned     |

Full roadmap with milestones: [`docs/ROADMAP.md`](./docs/ROADMAP.md)
Game design & mechanics: [`docs/GAME_DESIGN.md`](./docs/GAME_DESIGN.md)

## Tech stack & why

| Layer           | Choice                                                     | Why                                                                                                                                        |
| --------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Frontend        | Next.js + TypeScript                                       | Type-safe, SSR where useful, industry-standard for React roles                                                                             |
| UI components   | Custom library + Storybook                                 | Mirrors real production work — isolated, testable, reusable components                                                                     |
| Backend         | NestJS + PostgreSQL                                        | Structured, testable architecture over a bare Express app                                                                                  |
| Background jobs | Redis + BullMQ                                             | Reliable, restart-safe handling of timed actions (stronghold training) — the naive `setInterval` approach doesn't survive a server restart |
| Real-time       | Socket.io                                                  | Push updates to the client without polling                                                                                                 |
| Testing         | Vitest (unit + API integration) + Playwright (browser e2e) | Coverage on the logic that actually matters: resource math, queue behavior                                                                 |

This is a monorepo (`apps/web`, `apps/api`, `packages/ui`, `packages/shared`) managed with pnpm workspaces — full reasoning in [`docs/DECISIONS.md`](./docs/DECISIONS.md).

## How I use AI in this project

Much of the code here is written with an AI coding agent ([Claude Code](https://claude.com/claude-code)). I'm open about that, because how the agent is set up and kept in check is part of what this project shows. The setup is all in the repo, and changes to it are reviewed like any other change.

**Specs before code.** Each feature starts as a spec in [`docs/features/`](./docs/features/): business rules, data, endpoints, edge cases and the tests to write. The agent builds against the spec, and the spec is updated when the implementation changes it, so the docs describe what the code actually does. Each spec carries a status (planned, in progress, done) and a "Deviations from spec" section that records where the code departed from the plan, and why.

**Shared context instead of re-explaining.** [`CLAUDE.md`](./CLAUDE.md) is kept short. It holds the conventions (file placement and naming, server-side resource math, timed actions through the job queue) and points to the rest. [`docs/DECISIONS.md`](./docs/DECISIONS.md) records every architecture decision with the alternatives I rejected. That makes it context for the agent and interview for me to revise on the topic. The rule is that a change to a convention updates these files in the same commit: the agent trusts CLAUDE.md more than the code, so a stale line there produces wrong code.

**Guardrails that are enforced, not just asked for.** [`.claude/settings.json`](./.claude/settings.json) runs Prettier and `eslint --fix` on every file the agent edits, keeps its file tools away from real `.env` files (not a hard guarantee for shell commands), and pre-approves only read-only commands (tests, lint, typecheck, `git status/diff/log`). See ADR 013.

**Skills for repeated procedures.** [`.claude/skills/`](./.claude/skills/) holds step-by-step procedures the agent follows: `implement-feature` (a spec built in stages: open decisions settled first, then an API slice and a web slice, each one a commit I review), `refactor-task` (one backlog task from [`docs/REFACTOR.md`](./docs/REFACTOR.md), verified and written up), `adr`, `tdd`, `diagnosing-bugs`, `grilling`, where the agent questions my plan until the open decisions are settled, `location-art`, which turns a description of a game location into a landscape SVG in the house style, `ui-component`, which builds a component in `packages/ui` from the style guide in [`docs/DESIGN.md`](./docs/DESIGN.md) and checks it in Storybook, and `release`, which only I can start: it prepares the CHANGELOG and ROADMAP and prints the tag commands for me to run. `frontend-design` (visual direction for new or reshaped UI) is copied from [anthropics/skills](https://github.com/anthropics/skills). Some are adapted from [mattpocock/skills](https://github.com/mattpocock/skills). Third-party skills are pinned to a commit. No vendor skills get installed automatically (ADR 014).

**Tools to check its own work.** [`.mcp.json`](./.mcp.json) gives the agent a headless browser (Playwright) and the Next.js dev server's errors and logs, so it can confirm a UI change in the running app instead of assuming it works.

**What stays with me:**

- **Every commit.** By my own rule, not a technical lock, the agent doesn't commit. I read the diff, make my own code enhancements, decide what goes in and write the commit message. One backlog task means one commit, and each task's notes record what changed, what differs from the plan and how it was verified.
- **Decisions.** The agent proposes options and argues for one, but each ADR is a decision I made.
- **The gate.** CI ([`ci.yml`](./.github/workflows/ci.yml): lint, format, typecheck, tests, build, commit messages; [`pr-title.yml`](./.github/workflows/pr-title.yml): the PR title, which becomes the squash commit) checks agent-written and hand-written code the same way. An AI review ([`claude-review.yml`](./.github/workflows/claude-review.yml)) comments on each PR against CLAUDE.md and the ADRs, but it can only read and comment. Merging is my call.

## Screenshots

_Coming as soon as v0.1 has a UI worth showing — placeholder for now._

## Getting started locally

```bash
# clone
git clone https://github.com/rafalciecwierz/ashen-contracts.git
cd ashen-contracts

# start PostgreSQL and Redis in Docker
docker compose up -d

# install (workspace-aware; also builds packages/shared and generates the Prisma client)
pnpm install

# configure env variables (each file documents its variables; the defaults work locally,
# except JWT_SECRET and BFF_SECRET: the API refuses to start until you set them)
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
openssl rand -base64 32   # paste the output as JWT_SECRET in apps/api/.env
openssl rand -base64 32   # paste the output as BFF_SECRET in apps/api/.env AND apps/web/.env.local

# create the database schema
pnpm --filter api migrate

# run everything
pnpm dev
```

Browser e2e tests (`apps/e2e`, Playwright) build both apps and run them on ports 3100 and 3101 against their own database, so they work next to `pnpm dev`:

```bash
pnpm --filter e2e exec playwright install chromium   # once
pnpm test:e2e                                        # needs `docker compose up -d`
pnpm test:e2e:ui                                     # the same in Playwright's UI, step by step
pnpm test:e2e:report                                 # open the last HTML report
```

Requires Node.js 24 (see `.nvmrc`; 22.22.3+ also works), pnpm, and Docker. To use your own PostgreSQL instead, point `DATABASE_URL` in `apps/api/.env` at it.

`docker compose down` stops the containers and keeps the data; `docker compose down -v` also wipes it.

## Project structure

```
apps/
  web/          → Next.js frontend
  api/          → NestJS backend
  e2e/          → Playwright browser tests of the whole system
packages/
  ui/           → shared component library (Storybook)
  shared/       → shared TypeScript types and Zod validation schemas
docs/           → game design, roadmap, architecture decisions
```

## About me

**Rafał Ciećwierz** — Frontend Software Engineer, 5+ years building production React/TypeScript applications.

- [LinkedIn](https://www.linkedin.com/in/rafalciecwierz)
- [GitHub](https://github.com/rafalciecwierz)
- rafal.ciecwierz4@gmail.com

## License

[MIT](./LICENSE) © Rafał Ciećwierz
