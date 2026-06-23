# Cadence — Working Notes (for me)

Cadence is a lightweight, AI-assisted project management tool for small engineering teams (2–10 people). TypeScript end-to-end, self-hostable, learning-oriented. Turborepo + Bun monorepo: `apps/web` (React SPA) + `apps/api` (Hono), shared `packages/db` + `packages/types`.

## Data layer boundary (decided — don't drift)
Only what BOTH apps consume goes in a package; the data-access layer stays in the api.
- `packages/db` — Drizzle **schema + migrations + inferred types only**. The single source of truth for shape. **No db client, no query functions here.**
- `packages/types` — shared Zod schemas (validation + inferred types).
- `apps/api/src/db/` — the **data-access layer**: db client (connection) + all query functions. Server-only, api is the sole consumer. The backend's route handlers consume these functions.
- **`apps/web` imports types ONLY** (`import type`) from `packages/db` / `packages/types`. It must never import the db client or query functions — that would leak the Postgres driver into the client bundle.

Rationale: only the schema/types need sharing (so web and api agree on shapes without cross-app imports). The query functions have a single consumer, so a separate package buys nothing at this scale.

## Project details → read `docs/`
Before any non-trivial work, check these — they are the source of truth for scope and stack:
- `docs/cadence-product-plan.md` — what to build: features, mental model (Workspace → Project → Sprint → Task → Sub-task), v1 non-goals, open product decisions.
- `docs/cadence-tech-stack.md` — what to build it with: locked tech choices and the reasoning behind each.
- `docs/cadence-code-style-guide.md` — how to write the code: simple, boring, easy to reason about. **Apply this whenever I write or change code here** — favor the obvious version, minimal abstractions, OOP only where it earns its place, sparse single-line comments.

Don't reinvent decisions already settled in these docs. If a request conflicts with a locked decision or a stated non-goal, flag it.

## Skills → look up in `.agents/skills/`
This repo ships curated skill packs for our exact stack. When I touch one of these areas, read the matching `SKILL.md` (and its `references/` or `rules/`) FIRST instead of working from memory:

| Working on... | Read |
|---|---|
| Hono API, routing, middleware, SSE, validation | `.agents/skills/hono/SKILL.md` |
| Better Auth setup, sessions, adapters, plugins | `.agents/skills/better-auth-best-practices/SKILL.md` |
| Scaffolding auth end-to-end (new flows, OAuth, UI) | `.agents/skills/create-auth-skill/SKILL.md` |
| TanStack Query — server state, caching, optimistic updates | `.agents/skills/tanstack-query/SKILL.md` |
| TanStack Router — routes, search params, loaders | `.agents/skills/tanstack-router/SKILL.md` |
| Keyboard shortcuts | `.agents/skills/tanstack-hotkeys/SKILL.md` (+ `references/`) |
| React perf / refactoring | `.agents/skills/vercel-react-best-practices/SKILL.md` (+ `rules/`) |
| Building any UI — components, layout, a11y, state, anti-AI-aesthetic | `.agents/skills/frontend-ui-engineering/SKILL.md` |
| shadcn/ui — adding/composing components, CLI, forms, empty states | `.agents/skills/shadcn/SKILL.md` (+ `rules/`) |
| Drop-in CSS transitions (modal, dropdown, panel, page, success, shake) | `.agents/skills/transitions-dev/SKILL.md` (+ numbered refs) |
| Animation performance — jank, FLIP, compositor, blur | `.agents/skills/fixing-motion-performance/SKILL.md` |
| Morphing/transforming icons (shared 3-line SVG) | `.agents/skills/morphing-icons/SKILL.md` |

Note: `vercel-react-best-practices` is Next.js-flavored. We are a **Vite SPA, no Next.js** — ignore its RSC / Server Actions / server-rendering rules; apply only the client rendering, re-render, and bundle rules.

## Package management → always Bun
Use `bun` for everything — never npm/yarn/pnpm:
- Install: `bun install` · add dep: `bun add <pkg>` (`bun add -d` for dev)
- Run scripts: `bun run <script>` · run a file: `bun <file>`
- Monorepo tasks go through Turborepo: `bun run <task>` at root (turbo orchestrates affected workspaces).

The skill docs may show `npm`/`npx` examples — translate to `bun`/`bunx`.
