# Multi-Agent Orchestration Guide (`AGENTS.md`) — TripSplit (`gdgsol`)

## 1. Orchestration Philosophy
TripSplit is built using a coordinated **Orchestrator + Specialized Subagent** architecture with strict non-overlapping file ownership, contract-first TypeScript typing (`src/types/trip.ts`), model effort tiering matched to task complexity, and automated verification gates.

---

## 2. Critical Environment Rules (Mandatory for ALL Agents)
1. **PowerShell Script Policy**: Always invoke **`npm.cmd`** and **`npx.cmd`** (never bare `npm` or `npx`) because Windows PowerShell execution policy blocks `.ps1` shims.
2. **Runtime & Dependencies**: Node.js `v26.14.0`. Only install pure JS/TS packages — **zero native `node-gyp` addons** and **no Python scripts**.
3. **Next.js 15 Dynamic Route Params**: All dynamic page/API handlers MUST type `params` as a `Promise<...>` and `await context.params`.
4. **Leaflet SSR Guard**: `TripRouteMap.tsx` must only be loaded dynamically via `next/dynamic(..., { ssr: false })` and use inline SVG `L.divIcon` markers.
5. **Deterministic Finance Rule**: LLMs (`GEMINI_API_KEY`) may ONLY be called for travel/food suggestions, NEVER for splits, rounding, balances, or settlements.
6. **Zero Secret Leaks**: Never print, `cat`, or log `.env*` files or credentials.

---

## 3. Agent Roster & File Ownership Boundaries

| Agent Role | Subagent Type / Model | Exclusive File Ownership | Responsibility & Done Criteria |
|---|---|---|---|
| **Orchestrator** | Primary Coordinator | `PROBLEM_ANALYSIS.md`, `PLAN.md`, `AGENTS.md`, `src/types/trip.ts`, root configs, `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`, `src/app/join/[code]/page.tsx`, `src/app/trips/[tripId]/page.tsx`, final integration & deployment | Defines contracts, dispatches waves, resolves cross-module wiring, drives E2E & deployment. |
| **Brand & UI Illustrator** | `image-generator` | `public/images/logo-mark.png`, `hero-journey.png`, `empty-trips.png`, `settlement-celebration.png` | Generates 4 cohesive editorial travel-fintech assets matching warm terracotta / indigo / saffron palette. |
| **Financial Engine & Math Architect** | `code-worker` (`pro`) | `src/lib/currencies.ts`, `src/lib/finance.ts`, `src/lib/__tests__/finance.test.ts` | Minor-unit rounding, Equal/Exact/Shares splits, Late-Joiner & Early-Leaver eligibility + Admin override, Bitmask-DP minimal debt simplification, 25+ passing unit tests. |
| **Database, Concurrency & Seed Architect** | `code-worker` (`pro`) | `src/lib/db.ts`, `src/lib/models/*.ts`, `src/lib/repository.ts`, `src/lib/seed.ts`, `src/lib/__tests__/repository.test.ts` | Mongoose Atlas + local mutex JSON fallback, atomic stop insertion/reordering, concurrent expense safety (`Promise.all` tested), Rajasthan & Goa seed trips. |
| **Geo, Maps & AI Travel Intelligence Engineer** | `code-worker` (`flash`) | `src/lib/destinations.ts`, `src/lib/geocoding.ts`, `src/lib/ai-suggestions.ts` | 60+ city coordinates + guides, Nominatim/OSRM with 2.5s timeout & Haversine fallback, optional Gemini suggestions with zero-failure offline fallback. |
| **Export, UPI & Session Utilities Worker** | `code-worker` (`flash_lite`) | `src/lib/export.ts`, `src/lib/session.ts` | WhatsApp markdown summary, CSV export, UPI deep-link builder, Day label formatter, per-trip client session store. |
| **Backend REST API & Security Engineer** | `code-worker` (`pro`) | `src/app/api/**` | Full REST routes with Zod validation, server-side split verification, role guards (`403` on unauthorized overrides/admin routes), sync endpoint. |
| **Multi-Stop Route & Map UI Engineer** | `code-worker` (`pro`) | `src/components/route/**` | Multi-stop timeline, inline middle stop insertion, 8 travel modes, edit/reorder controls, dynamic Leaflet map, stop guide drawer. |
| **Expenses & Group Timeline UI Engineer** | `code-worker` (`pro`) | `src/components/expenses/**`, `src/components/members/**` | Few-tap expense modal with live eligibility filtering, Admin override toggle, FX helper, Live Net Balances bar, roster, Mark Left modal, Invite/QR & active member switcher. |
| **Analytics & Settlement UI Engineer** | `code-worker` (`flash`) | `src/components/analytics/**` | Recharts Category Donut, Day-wise Trend, Paid vs Consumed charts, Minimal Settlement cards with UPI & Mark Paid, Close/Reopen Trip & export controls. |
| **Documentation Specialist** | `code-worker` (`flash`) | `README.md` | Judge-ready documentation covering setup, env vars, architecture, late-joiner & settlement math, extra features, and live links. |
| **QA & Verification Engineer** | `qa-verifier` (`pro`) | `scripts/verify-e2e.mjs` (read/run across project without altering core code unless reporting failures) | Runs `npx.cmd vitest run`, `npm.cmd run build`, and full HTTP E2E script testing all 9 Section 5 edge cases + Section 9 Rajasthan scenario. |

---

## 4. Execution Waves & Quality Gates
- **Wave 0 (Foundation)**: Orchestrator writes docs, configs, installs dependencies, writes `src/types/trip.ts`.
- **Wave 1 (Parallel Core Libraries & Assets)**: Illustrator + Math (`pro`) + DB/Seed (`pro`) + Geo/AI (`flash`) + Export/Session (`flash_lite`). Gate: `finance.test.ts` and `repository.test.ts` pass 100%.
- **Wave 2 (Parallel APIs & UI Modules)**: API (`pro`) + Route/Map UI (`pro`) + Expense/Members UI (`pro`) + Analytics/Settlement UI (`flash`). Gate: Zero TypeScript errors across all modules.
- **Wave 3 (App Shell, Polish & Docs)**: Orchestrator wires pages (`layout`, `page`, `join/[code]`, `trips/[tripId]`) + Docs worker writes `README.md`.
- **Wave 4 (QA Gate)**: QA Verifier (`pro`) executes full Vitest + `npm.cmd run build` + `verify-e2e.mjs`.
- **Wave 5 (Cloud Persistence & Live Deployment)**: Orchestrator verifies MongoDB Atlas connection via Safe Credentials Protocol, pushes GitHub repo, deploys to Vercel, and verifies live production endpoints.
- **Wave 6 (Auth, Per-User UPI, Two-Party Settlement & Debt-Exit Upgrade)**: Implemented Full Name + `@username` + `scrypt` Password auth with `HttpOnly` HMAC-SHA256 cookies, 1-click Demo Login (`@aman`/`@riya`/`@karan`/`@neha`), strict non-demo role/visibility locking, per-user synced UPI IDs, debtor-only `Pay via UPI` + creditor two-party confirmation (`pending` → `in_review` → `settled`), and server/UI debt-clearance exit protection.
