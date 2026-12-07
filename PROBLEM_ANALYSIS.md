# Problem Statement Analysis — TripSplit (GDG IIT Patna × Hack2Skill)

## 1. Executive Summary
**TripSplit** is a collaborative, multi-user group trip planner with dynamic multi-stop route planning, mid-trip membership lifecycle management (late joiners and early leavers), deterministic expense tracking with exact rounding, live running balances, and end-of-trip analytics with mathematically minimised settlement transactions.

This analysis maps every clause of [`TripSplit_PromptWarsPS_GDG.pdf`](../TripSplit_PromptWarsPS_GDG.pdf) (Sections 1–11) into concrete engineering requirements, edge-case invariants, and verification targets.

---

## 2. Core Functional Requirements Traceability Matrix

### 2.1 Trip & Group Management (Section 4.1)
| Requirement | Implementation Contract |
|---|---|
| Create trip with name, origin, destination, dates, base currency | `POST /api/trips` creates Trip with auto-seeded Origin (order `0`) and Destination (order `1`), default `travelModeFromPrev: 'car'` on leg 1, base currency (`INR`, `USD`, `EUR`, `GBP`, `JPY`, `AED`, `SGD`), and creator assigned role `admin`. |
| Invite others via shareable link or join code | Unique uppercase 6-char `joinCode` (e.g., `RAJ2026` or random alphanumeric) + `/join/[code]` shareable link + QR code in `InviteModal`. |
| People can join an ongoing trip at any time; record join date/time | `POST /api/trips/join` records both server wall-clock `systemJoinedAt` (ISO timestamp) and effective trip timeline date `joinedAt` (`YYYY-MM-DD`), enabling both real-world ongoing joins and evaluator Day-N simulation. |
| People can be marked as left/inactive from a given point | `PATCH /api/trips/[tripId]/members/[memberId]` allows Admin to set `leftAt` (`YYYY-MM-DD`) and `isActive: false` (or reactivate). Expenses dated strictly after `leftAt` exclude them by default. |
| At least two roles: Trip Admin and Member | `MemberRole = 'admin' \| 'member'`. Only `admin` can close/reopen the trip, mark members left/inactive, change member roles/dates, edit trip metadata, or override late-joiner/early-leaver exclusions on expenses. |
| Multi-user shared state & sync | Shared database persistence (`MONGODB_URI` MongoDB Atlas, with local mutex JSON fallback when `MONGODB_URI` is unset in dev/test). Workspace polls `/api/trips/[tripId]/sync?sinceRev=N` every 2.5s and uses `BroadcastChannel` for instant multi-tab updates. |

### 2.2 Route Planning with Multiple Stops (Section 4.2)
| Requirement | Implementation Contract |
|---|---|
| Origin, destination, and arbitrary intermediate stops | `stops[]` ordered `0 .. N-1` with normalized `type`: index `0` -> `'origin'`, index `N-1` -> `'destination'`, middle -> `'intermediate'`. |
| Add, remove, edit, reorder stops at any time (including middle insertion) | `POST /api/trips/[tripId]/stops` supports optional `afterStopId` to atomically insert between two stops without overwriting concurrent edits. `POST /api/trips/[tripId]/stops/reorder` performs atomic permutation. |
| Travel mode between every two consecutive stops | Minimum 6 required modes (`car`, `bus`, `train`, `flight`, `bike`, `walk`) + bonus modes (`ferry`, `metro`). Stored on destination stop of each leg (`travelModeFromPrev`). |
| Stop details | `plannedArrival`, `plannedDeparture`, `stayDurationHours`, `notes`, plus geocoded coordinates (`lat`, `lng`) and estimated leg distance/duration. |
| Shared across group | Route mutations increment `trip.revision` and log an `Activity` entry visible to all connected members. |

### 2.3 Expense Tracking (Section 4.3)
| Requirement | Implementation Contract |
|---|---|
| Fields: title, amount, category, date, paidBy, splitAmong | Categories strictly match PS: `stay`, `food`, `transport`, `activities`, `shopping`, `other`. Stored in integer minor units (`amountMinor`, e.g., paise/cents) to eliminate floating-point drift. |
| Split types: Equal & Exact (+ Shares bonus) | `equal` distributes integer remainder deterministically; `exact` validates integer sum === `amountMinor`; `shares` uses Hamilton largest-remainder allocation. |
| Late joiner & early leaver rule + Admin override | `isMemberEligibleForDate(member, expenseDate)` enforces `expDay >= joinDay && (leftDay === null \|\| expDay <= leftDay)`. Non-admins attempting to include an ineligible member receive HTTP `403`. Admins may pass `adminOverrideMemberIds` to explicitly include them. |
| Inherent/fixed costs known in advance | `isFixedCost: boolean` flags upfront hotel bookings, cabs, rentals, or tickets with explicit participant selection and clear UI separation. |
| Exact rounding | Every expense enforces $\sum_{i} \text{splits}[i].\text{amountMinor} \equiv \text{amountMinor}$ at both domain and API layers. |

### 2.4 Live Balances & End-of-Trip Analytics / Settlement (Sections 4.4 & 4.5)
- **Live Running Balances**: Real-time `paidMinor`, `consumedMinor`, and `netMinor = paidMinor - consumedMinor` per member.
- **Closed-Trip Dashboard**:
  1. Total trip cost and per-person average & individual spend.
  2. Category-wise breakdown (Donut chart + tabular share %).
  3. Day-wise spending trend (Daily & cumulative area/bar chart).
  4. Paid vs. Actual Consumed grouped bar comparison per member.
  5. Minimised settlement plan using **Exact Bitmask-DP Zero-Sum Subset Decomposition** (for $m \le 16$ active non-zero balance members) with greedy matching fallback ($m > 16$).

---

## 3. Section 5 Edge Cases & Verification Invariants
1. **Person joins mid-trip**: Joined on Day 4 (`2026-12-13`). Default selection for Day 1–3 expenses excludes them; server rejects non-admin inclusion with `403`. Admin can explicitly include via `adminOverrideMemberIds`.
2. **Person leaves early**: Marked left from Day 3 (`leftAt: '2026-12-12'`). Not auto-included for Day 4+ expenses; server rejects non-admin inclusion for Day 4+ expenses.
3. **Expense split among only some people**: Only selected `splits` participants accrue `consumedMinor`; excluded members remain unaffected (`0` impact).
4. **Same person pays and is part of the split**: `paidMinor += amountMinor`, `consumedMinor += ownShareMinor`, yielding `netMinor` reflecting only what others owe them (self-share cancels out cleanly).
5. **Amounts that don't divide evenly**: E.g., ₹100.00 (`10000` paise) among 3 members splits to `3334 + 3333 + 3333 = 10000` paise — zero lost or extra paise.
6. **Circular debts (`A → B → C → A`)**: Suppose A owes B ₹500, B owes C ₹500, C owes A ₹500. Net balances are all `0` -> minimal settlement returns `[]` (`0` transactions).
7. **Two people editing at the same time**: Expenses live in a dedicated `expenses` MongoDB collection (and mutex-serialized atomic store locally); stop insertions/mode edits perform atomic document updates with monotonic `revision` tracking, guaranteeing zero lost writes or JSON corruption.
8. **New stop added between two existing stops**: Inserting `Ajmer` (`afterStopId = jaipur.stopId`) shifts subsequent orders cleanly (`Delhi[0] -> Jaipur[1] -> Ajmer[2] -> Pushkar[3] -> Udaipur[4]`) while preserving leg modes properly.
9. **Travel mode changed between two stops**: Updating leg mode on a stop atomically persists `travelModeFromPrev` and recalculates leg duration/map polyline style for all members.

---

## 4. Reference Verification Scenario: Section 9 Rajasthan Trip
| Step | Action | Expected Financial State |
|---|---|---|
| Day 1 | Aman creates `Rajasthan Trip` (Day 1–6), `Delhi -> Jaipur (train) -> Pushkar (cab) -> Udaipur (bus)`. Riya & Karan join Day 1. | Total: ₹0 |
| Day 1 | Aman adds Jaipur Hotel (`₹9,000`, `isFixedCost: true`, equal split among Aman, Riya, Karan). | Aman +₹6,000; Riya -₹3,000; Karan -₹3,000 |
| Day 2 | Riya pays Dinner in Jaipur (`₹2,400`, equal split among Aman, Riya, Karan). | Aman +₹5,200; Riya -₹1,400; Karan -₹3,800 |
| Day 3 | Group inserts `Ajmer` between `Jaipur` & `Pushkar`. | Route: `Delhi -> Jaipur -> Ajmer -> Pushkar -> Udaipur` |
| Day 4 | Neha joins via invite link (`joinedAt = Day 4`). | Neha net: ₹0 |
| Day 4 | Karan pays Scooter Rental (`₹1,200`, equal split among all 4 = ₹300 each). Neha NOT charged for hotel or Day 2 dinner. | Total: ₹12,600. Balances: Aman `+₹4,900`, Riya `-₹1,700`, Karan `-₹2,900`, Neha `-₹300` |
| Day 6 | Admin closes trip. | **3 minimal transactions**: Karan pays Aman `₹2,900`; Riya pays Aman `₹1,700`; Neha pays Aman `₹300`. |

---

## 5. High-Impact Extra Features (Section 6)
1. **Interactive Multi-Stop Map (Leaflet + OpenStreetMap + OSRM)**: Zero-API-key live route map with numbered stop markers, color/dash-coded leg polylines per travel mode, and distance/duration calculations with offline coordinate fallback.
2. **Stop Intelligence Guide (Optional Gemini AI + Curated 60+ City Engine)**: Places to visit, local dishes, and inter-stop travel time tips per stop; deterministic offline fallback ensures 100% uptime.
3. **Smart Foreign Currency Converter**: Log expenses in foreign currency with FX conversion to trip base currency while storing original amounts.
4. **Shares/Weights Split Mode**: Beyond Equal & Exact, supports proportional weights (e.g., 2x couple share, 1x solo share) via Hamilton largest-remainder rounding.
5. **1-Click Exports & Payments**: WhatsApp formatted settlement summary, CSV expense ledger download, Print/PDF trip report, and `upi://pay` deep-links + settlement paid/unpaid tracking.
6. **Live Cross-Client Sync & Cloneable Demo Mode**: 2.5s lightweight revision polling + `BroadcastChannel` + pre-seeded Rajasthan & Goa demo trips with 1-click "Clone Fresh Demo Trip" for evaluators.
