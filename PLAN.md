# System Architecture & Implementation Plan — TripSplit

## 1. Technology Stack & Architectural Rationale
| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js 15 (App Router, TypeScript)** | Unified full-stack React UI + REST API routes, SSR landing/join pages, zero CORS headaches, 1-click Vercel deployment. |
| Styling & UI | **Tailwind CSS 3 + Lucide Icons** | Crisp mobile-first responsive layout, consistent design tokens, tabular numeric alignment (`tabular-nums`), zero runtime CSS overhead. |
| Database | **MongoDB Atlas (`mongoose`) + Dev Local Mutex JSON Fallback** | Document model maps naturally to Trips (`members[]`, `stops[]`) while storing `Expense` and `Activity` in separate collections so concurrent edits never collide. When `MONGODB_URI` is unset in non-production dev/tests, an in-process mutex-serialized `data/local-db.json` store allows instant offline testing and CI without blocking. |
| Validation | **Zod** | Strict runtime schema validation across every API payload and client form. |
| Charts | **Recharts** | Responsive, interactive SVG Category Donut, Day-wise Trend, and Paid-vs-Consumed charts. |
| Maps & Geo | **Leaflet + OpenStreetMap + OSRM + Curated Geo Dictionary** | 100% zero-API-key interactive map with dynamic client loading (`ssr: false`) and offline coordinate fallback. |
| AI Companion | **Optional Google Gemini REST (`GEMINI_API_KEY`) + Curated Destination Engine** | Server-side suggestions for places, local food, and travel times; strictly isolated from financial math and gracefully falls back offline. |
| Testing | **Vitest + Automated HTTP E2E Harness** | Deterministic unit tests for minor-unit math, concurrency tests (`Promise.all`), and live HTTP scenario verification. |

---

## 2. Core Data Model & Concurrency Safety

### 2.1 Why Separate `Expense` & `Activity` Collections?
Section 5 explicitly tests *"Two people editing at the same time — No data loss or corruption"*.
If expenses were embedded inside the `Trip` document and updated via read-modify-write, two simultaneous `POST /expenses` requests could overwrite each other.
Instead:
- **`trips` collection (`Trip` model)**: Stores trip metadata, `joinCode`, `status` (`active` | `closed`), monotonic `revision` number, `members[]`, `stops[]`, and `settledTransferKeys[]`.
  - Stop insertion (`afterStopId`), stop editing, stop deletion, stop reordering, and member updates serialize cleanly and use atomic `$inc: { revision: 1 }` / MongoDB atomic updates (or per-trip async mutex lock in local dev).
- **`expenses` collection (`Expense` model)**: Each expense is an independent document indexed by `{ tripId: 1, expenseDate: 1 }`. Two members logging expenses simultaneously insert independent documents — **zero overwrite risk**, followed by `$inc: { revision: 1 }` on the parent trip.
- **`activities` collection (`Activity` model)**: Append-only audit trail indexed by `{ tripId: 1, createdAt: -1 }`.

---

## 3. Deterministic Financial Engine (`src/lib/finance.ts`)

### 3.1 Integer Minor Units
All monetary values are stored and calculated strictly as integer minor units (`amountMinor`, e.g., `₹9,000.00` = `900000` paise; `JPY` uses `0` decimals). Floating-point arithmetic is never used in balances or splits.

### 3.2 Mid-Trip Join & Early Exit Eligibility
Given `member.joinedAt` (`YYYY-MM-DD`), optional `member.leftAt` (`YYYY-MM-DD | null`), and `expenseDate` (`YYYY-MM-DD`):
```ts
expDay = expenseDate.slice(0, 10)
joinDay = member.joinedAt.slice(0, 10)
leftDay = member.leftAt ? member.leftAt.slice(0, 10) : null
eligible = expDay >= joinDay && (leftDay === null || expDay <= leftDay)
```
- **Default UI Behavior**: `QuickExpenseModal` automatically checks only eligible members when an expense date is selected and displays clear status chips (`Joined Day 4`, `Left Day 3`) for ineligible members.
- **Server Authorization**: `POST/PATCH /api/trips/[tripId]/expenses` enforces eligibility. Including any ineligible member requires BOTH `actor.role === 'admin'` AND explicit inclusion in `adminOverrideMemberIds` (otherwise returns HTTP `403`).

### 3.3 Exact Split & Remainder Distribution
1. **Equal Split (`k` participants)**:
   - `base = Math.floor(amountMinor / k)`, `rem = amountMinor - base * k`.
   - First `rem` participants in canonical member order receive `base + 1` minor units; remaining receive `base`.
   - Invariant: `sum(splits) === amountMinor` always.
2. **Exact Split**:
   - All entries must be non-negative integers and `sum(splits) === amountMinor`.
3. **Shares/Weight Split**:
   - Largest-remainder (Hamilton) method allocates `Math.floor(amountMinor * w_i / sumW)` and distributes `rem` units by descending fractional remainder.

### 3.4 Exact Minimal Debt Simplification (Bitmask DP + Greedy)
Let $m$ be the count of members with `netMinor !== 0`:
- If $m === 0$ (including circular debt cancellations like `A -> B -> C -> A`), return `[]`.
- For $m \le 16$:
  - Run Bitmask DP over $1 \le \text{mask} < 2^m$ to partition non-zero balances into the **maximum possible number $k$ of zero-sum disjoint subsets**.
  - Settle each subset greedily (largest debtor pays largest creditor), yielding at most $m - k$ transactions — the **provably minimum possible transaction count** (e.g., two independent pairs `(A=+500, B=-500)` and `(C=+200, D=-200)` simplify to 2 transfers instead of 3).
- For $m > 16$: deterministic largest-debtor-to-largest-creditor greedy matching ($O(m \log m)$).

---

## 4. API Surface (`src/app/api/**`)
| Method & Path | Purpose | Role / Validation |
|---|---|---|
| `GET /api/health` | Persistence & status check | Public |
| `POST /api/auth/signup` | Register user (`fullName`, `username`, `password`, optional `upiId`) | Sets `HttpOnly` session cookie |
| `POST /api/auth/login` | Authenticate user via `username` + `password` (`scrypt`) | Sets `HttpOnly` session cookie |
| `POST /api/auth/demo` | 1-click Demo evaluator login (`@aman`, `@riya`, `@karan`, `@neha`) | Sets `HttpOnly` session cookie |
| `GET / PATCH /api/auth/me` | Fetch current session user or update `upiId` / `fullName` | `GET` public; `PATCH` authenticated |
| `POST /api/auth/logout` | Clear session cookie | Public |
| `GET /api/trips` | List demo trips + authenticated user's trips (auto-seeds on empty DB) | Scoped by `viewerUserId` |
| `POST /api/trips` | Create new trip (**Auth required**) OR clone fresh demo trip | Zod validated; binds Admin to session user |
| `POST /api/trips/join` | Join by `joinCode` (real trips require auth) or demo guest/reclaim | Prevents duplicate username/member joins |
| `GET /api/trips/[tripId]` | Full trip, expenses, activities, and computed `TripAnalytics` | Non-demo UI locks workspace to session member |
| `PATCH /api/trips/[tripId]` | Update trip settings, close trip (`status: 'closed'`), reopen trip | **Admin only** (actor verified vs session) |
| `GET /api/trips/[tripId]/sync` | Lightweight `{ revision, updatedAt }` check (`?sinceRev=N`) | Polled every 2.5s |
| `PATCH /api/trips/[tripId]/members/[memberId]` | Self UPI edit, self leave, or Admin update (`leftAt`, reactivate, `joinedAt`, `role`) | Self / **Admin** + **Debt-Clearance Exit Guard** (blocks exit on `pending` / `in_review` debt) |
| `POST/PATCH/DELETE /api/trips/[tripId]/stops` | Add (with optional `afterStopId`), edit, change mode, delete stop | Any active member |
| `POST /api/trips/[tripId]/stops/reorder` | Atomic stop sequence reorder | Any active member |
| `POST /api/trips/[tripId]/expenses` | Add expense with server split & late-joiner/override checks | Any active member (override: **Admin only**) |
| `PATCH/DELETE /api/trips/[tripId]/expenses/[expenseId]` | Edit or delete expense | Creator or **Admin** |
| `POST /api/trips/[tripId]/settlements` | Two-party settlement state transition (`mark_paid`, `undo_mark_paid`, `confirm_received`, `reject_payment`) | Debtor (`fromMemberId`) vs Creditor (`toMemberId`) enforced |
| `GET /api/trips/[tripId]/suggestions` | Stop places, food & inter-stop travel time (Gemini + offline fallback) | Public |

---

## 5. Security, Environment & Deployment Checklist
- `.env.local` holds `MONGODB_URI`, `AUTH_SECRET`, and optional `GEMINI_API_KEY`; strictly excluded via `.gitignore`.
- `.env.example` documents all variables with safe placeholders.
- **No secrets in terminal output or chat**: Follow `credentials/SKILL.md` when inspecting or prompting for credentials.
- **Production Deployment**: Push clean repo to GitHub, deploy to Vercel (`vercel --prod`) with `MONGODB_URI`, `AUTH_SECRET`, and `GEMINI_API_KEY` configured in Vercel env vars, and verify `/api/health`, `/api/auth/*` & full user flow on live URL.
