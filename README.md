# TripSplit — Collaborative Multi-Stop Group Trip & Expense Splitter

![TripSplit Hero](public/images/hero-journey.svg)

> **GDG IIT Patna × Hack2Skill PromptWars** — Built for real-world group travel where itineraries evolve mid-journey, friends join late or leave early, costs must round to the exact paisa/cent, and end-of-trip settlements minimize every bank transfer.

---

## Links & Deployment

| Resource | Link |
|---|---|
| **Live Deployed Demo** | [https://trip-split-rust-nine.vercel.app](https://trip-split-rust-nine.vercel.app) |
| **GitHub Repository** | [https://github.com/GitShikari/Trip_Split](https://github.com/GitShikari/Trip_Split) |

> **Instant Evaluator Access:** Once running, open the app and click **Clone Fresh Demo Trip** for **`RAJ2026`** (active Rajasthan Trip matching the Section 9 reference scenario) or **`GOA2026`** (closed Goa & Gokarna trip showcasing mixed split types and an early leaver).

---

## 1. Overview & Problem Solved

Group trips rarely follow a static spreadsheet:
- Friends join halfway through a trip or depart early, so they shouldn't automatically owe for days they weren't present.
- Stops get inserted or reordered on the road, and transport modes change leg by leg.
- Naive floating-point splitting (`100 / 3 = 33.3333...`) loses or fabricates minor units, while unsimplified pairwise debts force unnecessary back-and-forth payments (`A → B → C → A`).
- Concurrent edits by multiple travelers in the same trip workspace can silently overwrite embedded arrays.

**TripSplit** solves all four problems in one unified **Next.js 15 + TypeScript** workspace:
1. **Calendar-Day Member Lifecycle (`[joinedAt, leftAt]`)** with server-enforced HTTP `403` guards and explicit Trip Admin overrides.
2. **Atomic Multi-Stop Route Planning** with middle insertion (`afterStopId`), 8 travel modes, live Leaflet + OpenStreetMap + OSRM mapping, and optional AI stop guides.
3. **Integer Minor-Unit Financial Engine** (`src/lib/finance.ts` & `src/lib/currencies.ts`) guaranteeing exact conservation of money across Equal, Exact, and Shares/Weights splits.
4. **Bitmask-DP Minimal Debt Simplification** reducing group settlements to the provably minimum number of transfers, paired with **UPI deep-links**, **WhatsApp summaries**, **RFC-4180 CSV exports**, and **Print/PDF reports**.

---

## 2. Core Features Implemented

### Trip & Group Management
- **Account Auth & Role Isolation (`src/lib/auth.ts`):** Sign up and log in using **Full Name**, **`@username`**, **password** (`scrypt` hashed), and optional **receiving UPI ID**, backed by `HttpOnly` HMAC-SHA256 `tripsplit_session` cookies. Real trips lock every action to the signed-in user's bound member profile, while pre-seeded Demo Trips (`RAJ2026`, `GOA2026`) also provide **1-click Demo Login** (`@aman`, `@riya`, `@karan`, `@neha` / `Demo@2026`) and an optional unauthenticated **Demo Sandbox** for instant evaluation.
- **Multi-Currency Trip Creation (`POST /api/trips`):** Configure trip name, origin, destination, start/end dates, and base currency (`INR`, `USD`, `EUR`, `GBP`, `JPY`, `AED`, `SGD`). Auto-seeds the Origin (`order: 0`) and Destination (`order: 1`) stops and assigns the signed-in creator as `admin`.
- **Shareable Join Codes & QR Invites:** Generates uppercase join codes (e.g., `RAJ2026`, `GOA2026`), shareable `/join/[code]` links, and scannable QR codes in `InviteModal.tsx`.
- **Mid-Trip Joins, Self-UPI & Debt-Cleared Exits:**
  - `POST /api/trips/join` records both wall-clock `systemJoinedAt` (ISO timestamp) and effective trip calendar date `joinedAt` (`YYYY-MM-DD`).
  - Users can manage their own receiving UPI ID on Sign-Up or on the Settle tab (`PATCH /api/auth/me` & `PATCH /api/trips/[tripId]/members/[memberId]`), synced across their trips.
  - **Debt-Clearance Exit Guard:** Neither a member leaving voluntarily nor a Trip Admin marking someone left can exit (`leftAt` / `isActive: false`) while that member still has any `'pending'` or `'in_review'` outgoing settlement debt.
- **Role Guards (`admin` vs `member`):** Only a Trip Admin can close/reopen a trip, edit trip metadata, mark another member left or change roles/dates, or apply `adminOverrideMemberIds` on restricted expenses. Unauthorized attempts return HTTP `403`.

### Multi-Stop Route Planning
- **Dynamic Route Timeline (`RoutePlannerTab.tsx`):** Manage Origin, arbitrary Intermediate stops, and Destination stops with planned arrival/departure timestamps, stay duration hours, and notes.
- **Middle Insertion (`afterStopId`) & Atomic Reordering:** Insert a stop directly between two existing stops (`POST /api/trips/[tripId]/stops`) or reorder stops (`POST /api/trips/[tripId]/stops/reorder`) while preserving leg transitions and incrementing `trip.revision`.
- **8 Travel Modes (`TRAVEL_MODE_META`):** `car` (Car / Cab), `bus` (Bus), `train` (Train), `flight` (Flight), `bike` (Bike / Two-Wheeler), `walk` (Walking), `ferry` (Ferry / Boat), and `metro` (Metro / Rail), each with distinct map polyline styling and speed heuristics.

### Expense Tracking, Fixed Costs & Live Balances
- **Few-Tap Expense Modal (`QuickExpenseModal.tsx`):** Log expenses across 6 categories (`stay`, `food`, `transport`, `activities`, `shopping`, `other`), choose any payer, and split via **Equal**, **Exact**, or **Shares** modes.
- **Fixed / Upfront Bookings (`isFixedCost`):** Flag pre-booked hotels, group flights, cabs, or rentals separately from day-to-day ad-hoc expenses while maintaining full participant control.
- **Live Running Balances (`LiveBalancesBar.tsx`):** Real-time per-member `paidMinor`, `consumedMinor`, and `netMinor = paidMinor - consumedMinor` displayed with `tabular-nums` alignment.

### End-of-Trip Analytics & Minimal Settlement
- **Admin Trip Closure (`PATCH /api/trips/[tripId]`):** Closing a trip locks new expense creation (`ensureTripOpenForExpenses`), switches connected clients to the **Settlement & Analytics** tab, and supports Admin reopening when needed.
- **Interactive Charts (`SpendingCharts.tsx`):** Recharts visualizations for **Category-Wise Breakdown** (Donut + percentages), **Day-Wise Spending Trend** (daily + cumulative), and **Paid vs. Actual Consumed** per member.
- **Minimal Settlement Plan (`SettlementPlanCard.tsx`):** Displays simplified transfers vs. raw pairwise debt count (`rawPairwiseDebtCount`).

---

## 3. Extra Features Implemented

| Feature | Implementation Highlights | Source Modules |
|---|---|---|
| **Zero-Key Interactive Route Map** | Client-only Leaflet (`ssr: false`) + OpenStreetMap tiles + OSRM driving/cycling/walking routing, Nominatim geocoding (2.5s timeout), color/dash-coded leg polylines, and Haversine fallback. | `src/components/route/TripRouteMap.tsx`, `src/lib/geocoding.ts` |
| **Optional Gemini AI + 102-Destination Guide** | `GET /api/trips/[tripId]/suggestions` uses `gemini-2.0-flash` when `GEMINI_API_KEY` is set, and deterministically falls back to an offline curated dictionary of **102 destinations** (plus aliases) for sights, local food, and travel tips. *Never touches financial math.* | `src/lib/destinations.ts`, `src/lib/ai-suggestions.ts`, `src/components/route/StopGuideDrawer.tsx` |
| **Foreign Currency FX Helper** | Log expenses in `USD`, `EUR`, `GBP`, `JPY`, `AED`, `SGD`, or `INR` using `DEFAULT_FX_RATES_TO_INR` or custom rates, storing `originalCurrency`, `originalAmountMinor`, and `fxRateToBase` alongside base-currency `amountMinor`. | `src/lib/currencies.ts`, `src/components/expenses/QuickExpenseModal.tsx` |
| **Shares / Weights Hamilton Splitter** | Supports proportional decimal weights (e.g., `2` shares for a couple, `1` for solo) using arbitrary-precision `BigInt` scaling and Hamilton largest-remainder allocation. | `src/lib/finance.ts` (`computeSplits`) |
| **1-Click WhatsApp, CSV & Print PDF** | Copy WhatsApp-formatted trip & settlement summary, download RFC-4180 compliant expense ledger CSV, or print a clean PDF trip report (`window.print()`). | `src/lib/export.ts`, `src/components/analytics/SettlementAnalyticsTab.tsx` |
| **Debtor-Only UPI Deep-Links & Two-Party Settlement Review** | Per-user receiving UPI IDs feed `upi://pay?...` deep-links shown strictly to the debtor (`fromMemberId`), paired with two-party verification (`mark_paid` → `in_review` by payer only; `confirm_received` → `settled` or `reject_payment` → `pending` by recipient only). | `src/lib/export.ts` (`buildUpiDeepLink`), `src/components/analytics/SettlementPlanCard.tsx` |
| **Live Polling & Cross-Tab Sync** | Polls `/api/trips/[tripId]/sync?sinceRev=N` every `2500ms` (when tab is visible) and broadcasts mutations instantly across open browser tabs via `BroadcastChannel` (`tripsplit_<tripId>`). | `src/app/trips/[tripId]/page.tsx`, `src/app/api/trips/[tripId]/sync/route.ts` |
| **Pre-Filled Cloneable Demo Trips** | Pre-seeded `RAJ2026` (active Rajasthan Trip) and `GOA2026` (closed Goa & Gokarna trip with Meera leaving Day 3), cloneable into fresh independent trips via `cloneDemoSlug`. | `src/lib/seed.ts`, `src/lib/repository.ts` |

---

## 4. Tech Stack & System Architecture

### Technology Stack
| Layer | Technology | Role |
|---|---|---|
| **Framework** | Next.js `15.2` (App Router, TypeScript `5.8`, React `19`) | SSR pages, REST API routes, dynamic workspace UI |
| **Styling & Icons** | Tailwind CSS `3.4`, `lucide-react`, `clsx`, `tailwind-merge` | Mobile-first responsive UI, tabular figures (`tabular-nums`) |
| **Database & ODM** | MongoDB Atlas + Mongoose `8.12` (+ local mutex JSON fallback) | Cloud persistence (`MONGODB_URI`) or zero-config offline dev/test store |
| **Validation** | Zod `3.24` (`src/types/trip.ts`) | Shared runtime validation across API routes and UI payloads |
| **Charts & Maps** | Recharts `2.15`, Leaflet `1.9` + OpenStreetMap + OSRM | End-of-trip analytics charts and zero-key interactive route map |
| **Testing** | Vitest `3.0` | Unit & concurrency verification (`finance.test.ts`, `repository.test.ts`) |

### Folder Overview
```text
gdgsol/
├── docs/screenshots/              # Real live web screenshots used in README Visual Preview
├── public/images/                 # Brand & editorial SVG illustrations (hero, logo, empty state, settlement)
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── health/route.ts    # Persistence mode & connectivity health check
│   │   │   └── trips/             # REST endpoints for trips, join, sync, members, stops, expenses, settlements, suggestions
│   │   ├── join/[code]/page.tsx   # Shareable invite landing & quick-join flow
│   │   ├── trips/[tripId]/page.tsx# Main collaborative workspace (Route, Expenses, Members, Analytics + sync)
│   │   └── page.tsx               # Landing page, Trip Creator, Join by Code, and Demo Trip cloners
│   ├── components/
│   │   ├── analytics/             # SettlementAnalyticsTab, SettlementPlanCard, SpendingCharts
│   │   ├── expenses/              # ExpensesTab, QuickExpenseModal, LiveBalancesBar
│   │   ├── members/               # MembersTab, InviteModal
│   │   └── route/                 # RoutePlannerTab, StopCard, InsertStopModal, TravelModeConnector, TripRouteMap, StopGuideDrawer
│   ├── lib/
│   │   ├── models/                # Separate Mongoose schemas: Trip.ts, Expense.ts, Activity.ts
│   │   ├── __tests__/             # finance.test.ts & repository.test.ts
│   │   ├── ai-suggestions.ts      # Optional Gemini 2.0 Flash guide with curated fallback
│   │   ├── currencies.ts          # Exact decimal-shift minor-unit conversion & FX helpers
│   │   ├── db.ts                  # Serverless-cached Mongoose connector with credential redaction
│   │   ├── destinations.ts        # 102 curated destinations + aliases for offline geo & guides
│   │   ├── export.ts              # WhatsApp summary, RFC-4180 CSV, UPI deep-link, UTC day labels
│   │   ├── finance.ts             # Eligibility checks, Exact/Equal/Shares splits, Bitmask-DP debt simplification
│   │   ├── geocoding.ts           # Curated lookup -> Nominatim -> OSRM -> Haversine leg estimator
│   │   ├── repository.ts          # Dual-mode (MongoDB / mutex local JSON) transactional repository
│   │   ├── seed.ts                # Deterministic RAJ2026 & GOA2026 datasets
│   │   └── session.ts             # Per-trip active member & recent trip client state
│   └── types/trip.ts              # Canonical TypeScript interfaces, travel/category metadata & Zod schemas
└── .env.example                   # Environment variable template
```

### Concurrency Architecture: Separate Collections & Optimistic Revision Tracking
To guarantee **zero lost writes under concurrent edits**:
1. **Separate Collections (`src/lib/models/`):**
   - `trips` (`TripModel`): Stores trip metadata, `members[]`, `stops[]`, `settledTransferKeys[]`, `status`, and a monotonic `revision` integer.
   - `expenses` (`ExpenseModel`): Stores each expense as an independent document indexed on `{ tripId: 1, expenseDate: 1 }`. Two members logging expenses simultaneously create separate documents without colliding on an embedded array, then atomically increment `revision` on the parent trip (`$inc: { revision: 1 }`).
   - `activities` (`ActivityModel`): Append-only audit log indexed on `{ tripId: 1, createdAt: -1 }`.
2. **Atomic Stop & Member Updates:** Stop insertions (`afterStopId`), leg travel-mode updates, and stop reordering run atomically on the trip document while bumping `revision`.
3. **Local Mutex Fallback (`src/lib/repository.ts`):** When `MONGODB_URI` is unset in local development or tests, writes are serialized through an in-process promise queue (`__tripsplitLocalMutexQueue`) backed by `data/local-db.json` so concurrent `Promise.all` mutations remain strictly race-free.

---

## 5. Deep-Dive Mathematical Explanation

### 5.1 Integer Minor-Unit Precision & Remainder Allocation
All financial state is stored and computed in **integer minor units** (`amountMinor`), never IEEE-754 floating-point numbers:
- `toMinorUnits(amountMajor, currency)` in `src/lib/currencies.ts` parses decimal strings by shifting decimal digits cleanly (`INR`/`USD`/`EUR`/`GBP`/`AED`/`SGD` use `10^2 = 100` minor units; `JPY` uses `10^0 = 1`).
- **Equal Split (`computeSplits`, `splitType: 'equal'`):** Given `amountMinor` and $k$ participants ordered canonically by `trip.members`:
  $$\text{base} = \left\lfloor \frac{\text{amountMinor}}{k} \right\rfloor, \qquad \text{rem} = \text{amountMinor} - \text{base} \times k$$
  The first $\text{rem}$ participants receive $\text{base} + 1$ minor units and the remaining $k - \text{rem}$ receive $\text{base}$.
  - **Example (`₹100.00 / 3`):** `10000` paise across 3 members yields `base = 3333`, `rem = 1`:
    $$3334 + 3333 + 3333 = 10000\text{ paise} \implies \text{₹33.34} + \text{₹33.33} + \text{₹33.33} = \text{₹100.00 exactly.}$$
- **Exact Split (`splitType: 'exact'`):** Enforces non-negative integer splits with $\sum_i \text{splits}[i].\text{amountMinor} \equiv \text{amountMinor}$.
- **Shares/Weights Split (`splitType: 'shares'`):** Scales arbitrary positive decimal weights into exact `BigInt` values, allocates $\lfloor \text{amountMinor} \cdot w_i / \sum w \rfloor$, and distributes remaining minor units by descending exact fractional remainder (`product % totalWeight`, Hamilton largest-remainder method).

### 5.2 Late-Joiner & Early-Leaver Rule + Trip Admin Explicit Override
Eligibility is evaluated deterministically on inclusive `YYYY-MM-DD` calendar-day bounds `[joinedAt, leftAt]` in `isMemberEligibleForDate(member, expenseDate)`:
```ts
const expDay = expenseDate.slice(0, 10);
const joinDay = member.joinedAt.slice(0, 10);
const leftDay = member.leftAt ? member.leftAt.slice(0, 10) : null;
const eligible = expDay >= joinDay && (leftDay === null || expDay <= leftDay);
```
- **Default UI Selection:** `QuickExpenseModal.tsx` automatically filters eligible participants for the chosen `expenseDate` and displays status badges for late joiners or early leavers.
- **Server Enforcement (`validateExpenseParticipants`):**
  - If any participant is ineligible on `expenseDate` and either `actor.role !== 'admin'` or their `memberId` is not listed in `adminOverrideMemberIds`, the server throws `FinanceAuthorizationError` and returns **HTTP `403`**.
  - When a Trip Admin explicitly passes `adminOverrideMemberIds`, the split item is flagged with `isAdminOverride: true` for audit transparency.

### 5.3 Bitmask-DP Exact Minimal Debt Simplification & Circular Debt Cancellation
For every member $i$, net balance is:
$$\text{netMinor}_i = \text{paidMinor}_i - \text{consumedMinor}_i$$
where $\sum_i \text{netMinor}_i = 0$ always holds. Let $m$ be the number of members with $\text{netMinor}_i \neq 0$:
1. **Circular Debt Cancellation (`A → B → C → A`):** If A owes B ₹500, B owes C ₹500, and C owes A ₹500, every member has $\text{paidMinor} = \text{consumedMinor} \implies \text{netMinor}_i = 0$. Since $m = 0$, `simplifyDebts` immediately returns `[]` (**0 transfers**).
2. **Exact Bitmask-DP Zero-Sum Subset Decomposition ($m \le 16$):**
   - Precomputes `subsetSum[mask]` for all $1 \le \text{mask} < 2^m$.
   - Computes `dp[mask]` = the maximum number $k$ of disjoint non-empty zero-sum subsets partitioning `mask`.
   - Each irreducible zero-sum component of size $c_j$ requires $c_j - 1$ transfers via greedy debtor-to-creditor matching (`settleGroupGreedy`), yielding a provably optimal total of:
     $$\sum_{j=1}^{k} (c_j - 1) = m - k \text{ transfers.}$$
   - For example, two independent balanced pairs `(+500, -500)` and `(+200, -200)` decompose into $k = 2$ zero-sum subsets, guaranteeing $4 - 2 = 2$ transfers instead of 3.
3. **Large-Group Fallback ($m > 16$):** Deterministic largest-debtor-to-largest-creditor greedy matching.

### 5.4 Complete Worked Scenario: Section 9 Rajasthan Trip (`RAJ2026`)
Seeded in `src/lib/seed.ts` as `trip-rajasthan-demo` (`2026-12-10` to `2026-12-15`, Days 1–6):

| Day & Date | Event / Route / Expense | Eligible Group | Aman Net | Riya Net | Karan Net | Neha Net |
|---|---|---|---|---|---|---|
| **Day 1** (`2026-12-10`) | Trip created (`Delhi → Jaipur [train] → Pushkar [car] → Udaipur [bus]`). Aman, Riya & Karan join Day 1. | Aman, Riya, Karan | ₹0 | ₹0 | ₹0 | — |
| **Day 1** (`2026-12-10`) | **Jaipur Heritage Stay** (`₹9,000`, `isFixedCost: true`, paid by **Aman**, equal split ÷ 3 = ₹3,000 each). | Aman, Riya, Karan | `+₹6,000` | `-₹3,000` | `-₹3,000` | — |
| **Day 2** (`2026-12-11`) | **Chokhi Dhani Dinner in Jaipur** (`₹2,400`, paid by **Riya**, equal split ÷ 3 = ₹800 each). | Aman, Riya, Karan | `+₹5,200` | `-₹1,400` | `-₹3,800` | — |
| **Day 3** (`2026-12-12`) | **Middle Stop Inserted:** `Ajmer` inserted after `Jaipur` (`Delhi → Jaipur → Ajmer → Pushkar → Udaipur`). | Aman, Riya, Karan | `+₹5,200` | `-₹1,400` | `-₹3,800` | — |
| **Day 4** (`2026-12-13`) | **Neha joins mid-trip** (`joinedAt = 2026-12-13`). Auto-excluded from Day 1 hotel & Day 2 dinner. | All 4 | `+₹5,200` | `-₹1,400` | `-₹3,800` | `₹0` |
| **Day 4** (`2026-12-13`) | **Scooter Rental in Pushkar** (`₹1,200`, paid by **Karan**, equal split ÷ 4 = ₹300 each). | Aman, Riya, Karan, Neha | **`+₹4,900`** | **`-₹1,700`** | **`-₹2,900`** | **`-₹300`** |

- **Total Trip Cost:** `₹9,000 + ₹2,400 + ₹1,200 = ₹12,600` (`1,260,000` paise).
- **Minimal Settlement Transfers (Day 6 Trip Close):**
  1. **Karan → Aman:** `₹2,900`
  2. **Riya → Aman:** `₹1,700`
  3. **Neha → Aman:** `₹300`
  *(All 3 net balances clear to ₹0 with 3 transfers total.)*

---

## 6. Edge Cases Handled (Section 5 Matrix)

| # | Scenario | How TripSplit Handles It |
|---|---|---|
| 1 | **Person joins mid-trip** | `joinedAt` (`YYYY-MM-DD`) excludes late joiners from earlier expenses by default; non-admin inclusion returns HTTP `403`; Admin can pass `adminOverrideMemberIds`. |
| 2 | **Person leaves early** | Admin sets `leftAt` (`YYYY-MM-DD`) and `isActive: false`; subsequent expenses exclude them automatically unless explicitly overridden by Admin. |
| 3 | **Expense split among only a subset** | Only members in `participantMemberIds` / `splits[]` accrue `consumedMinor`; excluded members have `0` balance impact. |
| 4 | **Payer is also part of the split** | `paidMinor += amountMinor` and `consumedMinor += ownShareMinor`, so `netMinor` reflects only the net amount owed by others. |
| 5 | **Amounts that don't divide evenly** | Integer minor-unit floor + deterministic remainder distribution (`₹100.00 / 3 = ₹33.34 + ₹33.33 + ₹33.33`) and Hamilton rounding for shares. |
| 6 | **Circular debts (`A → B → C → A`)** | Net balances cancel to `0` for every member, and `simplifyDebts` returns `[]` (`0` transfers). |
| 7 | **Two people editing at the same time** | `expenses` and `activities` live in separate MongoDB collections with atomic `$inc: { revision: 1 }` (and mutex-serialized local store fallback), preventing lost writes. |
| 8 | **New stop inserted between two existing stops** | `POST /api/trips/[tripId]/stops` with `afterStopId` inserts cleanly and re-indexes `order` (`0..N-1`) and stop `type` (`origin`, `intermediate`, `destination`). |
| 9 | **Travel mode changed between two stops** | `PATCH /api/trips/[tripId]/stops` atomically updates `travelModeFromPrev`, recalculates distance/duration estimates, updates map polylines, and bumps `revision`. |

---

## 7. Local Setup & Environment Variables

### Environment Variables (`.env.example`)
Copy `.env.example` to `.env.local` before running locally:

| Variable | Required? | Default / Example | Description |
|---|---|---|---|
| `MONGODB_URI` | Optional in local dev; Required for cloud persistence | `mongodb+srv://<username>:<password>@<cluster>.mongodb.net/tripsplit?retryWrites=true&w=majority` | MongoDB Atlas connection string. If omitted in dev/test, TripSplit automatically uses a mutex-protected `data/local-db.json` fallback. |
| `AUTH_SECRET` | Recommended (`64`-hex) | _(32+ byte secret)_ | HMAC-SHA256 signing key for `HttpOnly` `tripsplit_session` cookies (falls back to a dev secret in non-production). |
| `GEMINI_API_KEY` | Optional | _(empty)_ | Google Gemini API key for AI-enriched stop guides (`gemini-2.0-flash`). If omitted, uses the built-in 102-destination curated guide engine. |
| `NEXT_PUBLIC_APP_URL` | Optional | `http://localhost:3000` | Canonical public app URL used when generating shareable `/join/[code]` invite links. |

### Local Setup Steps

1. **Install dependencies:**
   ```bash
   npm install
   ```
   > **Windows PowerShell Note:** If PowerShell execution policy blocks `.ps1` shims, invoke `npm.cmd` and `npx.cmd` instead of bare `npm` / `npx` (e.g., `npm.cmd install`, `npm.cmd run dev`, `npx.cmd vitest run`).

2. **Configure environment variables:**
   ```bash
   cp .env.example .env.local
   ```
   *(Edit `.env.local` to add your `MONGODB_URI` and optional `GEMINI_API_KEY`, or leave `MONGODB_URI` unset to run immediately with the local mutex JSON store.)*

3. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

4. **Verify tests, typecheck, and production build:**
   ```bash
   npx vitest run
   npm run typecheck
   npm run build
   ```
   *(Use `npx.cmd` / `npm.cmd` on Windows PowerShell.)*

---

## 8. Visual Preview

All screenshots below are captured directly from the live production web app at **[trip-split-rust-nine.vercel.app](https://trip-split-rust-nine.vercel.app)**:

| Feature | Live Web Screenshot |
|---|---|
| **Trips Dashboard, Auth Header & Cloneable Demos (`RAJ2026`, `GOA2026`)** | ![TripSplit Home & Live Demos](docs/screenshots/01-home-dashboard.png) |
| **Once-Per-Device Demo Spotlight Tour (`DemoRoomTour`) & Sandbox Switcher** | ![Demo Room Spotlight Tour](docs/screenshots/02-demo-spotlight-tour.png) |
| **Multi-Stop Route Timeline, 8 Travel Modes & Live OSM/OSRM Map** | ![Multi-Stop Route & Live Map](docs/screenshots/03-route-and-live-map.png) |
| **Shared Expense Ledger & Live Exact-Integer Balances Bar** | ![Shared Expenses & Live Balances](docs/screenshots/04-expenses-and-balances.png) |
| **Member `@username` Cards, Synced UPI IDs & Debt-Clearance Exit Guard** | ![Members & Debt-Clearance Exit Guard](docs/screenshots/05-members-and-exit-guard.png) |
| **Debtor-Only Pay via UPI, Two-Party Settlement Review & Spending Charts** | ![Two-Party UPI Settlement & Analytics](docs/screenshots/06-settlement-upi-review.png) |
