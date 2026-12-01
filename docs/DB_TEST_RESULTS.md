# ClinicFlow (Option A) — Live Database & API Integration Test Results

**Execution Date:** 01 December 2026, ~21:56 IST  
**Command Executed:** `node --env-file=.env.local --env-file=.env.test.local tests/db-api-integration.mjs`  
**Auth Mode:** Supabase publishable key + real synthetic user JWTs (no `service_role` key used)  
**Result:** `ALL DB & API INTEGRATION CHECKS PASSED` (exit code `0`)

---

## 1. Live Executed Test Cases (22 Checks Passed, 0 Failed)

| # | Test Case | Expected Outcome | Actual Outcome | Status | Evidence / Sanitized Code |
|---|---|---|---|---|---|
| 1 | Environment & `.gitignore` check | `.env.local` and `.env.test.local` ignored by Git; all 12 vars present | Both ignored by `.gitignore:18` (`.env.*`); all 12 vars present | **PASS** | `git check-ignore -v` + presence check |
| 2 | Five synthetic account sign-ins | All 5 accounts authenticate via Supabase Auth | All 5 sessions established (`desk1`, `desk2`, `doc1`, `doc2`, `unprofiled`) | **PASS** | Distinct `user.id` verified (`Set.size === 4` for staff) |
| 3 | Role & doctor mapping | `desk1`/`desk2` have `role='desk', doctor_id=null`; `doc1`/`doc2` map to `Doctor 1`/`Doctor 2` | Exact role and distinct doctor mappings confirmed | **PASS** | `profiles` + `doctors` `SELECT` |
| 4 | Starting queue precondition | No active `waiting`/`serving` visits for today | 0 active visits found | **PASS** | Precondition `assert.equal(..., 0)` |
| 5 | Empty public snapshot | `get_public_queue()` returns both active doctors with `null` current & `[]` next | Both doctors returned; `current_token: null`, `next_tokens: []`, 3 keys only | **PASS** | `anon.rpc('get_public_queue')` |
| 6 | Anonymous table & RPC denials | `anon` denied `SELECT` on `visits`/`profiles`/`doctors`, `INSERT` on `visits`, and staff RPCs | All denied by PostgreSQL/PostgREST | **PASS** | `42501` |
| 7 | Direct authenticated `INSERT`/`UPDATE`/`DELETE` & self-promotion denial | Staff denied direct `INSERT`/`UPDATE`/`DELETE` on `visits`/`doctors`/`profiles` | All direct writes and role self-promotion denied | **PASS** | `42501` |
| 8 | Invalid registration inputs (8 cases) & zero token burn | Nulls, blank, `\t\n\r `, age `121`, bad mobile rejected; next valid token = `firstToken + 1` | All 8 invalid inputs rejected; next valid token was `firstToken + 1` | **PASS** | `22023`; token counter unconsumed |
| 9 | Same-day idempotent retry & conflict | Identical `request_id` returns same token; different payload rejected | Retry returned original token; conflict rejected | **PASS** | `23505` on conflict |
| 10 | Concurrent registration from 2 desks | `Promise.all` of 10 pairs (20 calls) yields 20 distinct tokens | 20 distinct sequential tokens issued | **PASS** | `Set(issuedTokens).size === 20` |
| 11 | Cross-role RPC denials (valid IDs) | Doctor denied `register_visit`; Desk denied `call_next` and `complete_visit` | All cross-role RPC calls denied | **PASS** | `42501` |
| 12 | Both doctors' patient isolation | `doc1` sees only Doctor 1 (`>=12`); `doc2` sees only Doctor 2 (`>=10`) | Strict per-doctor isolation confirmed | **PASS** | `every(v => v.doctor_id === ownDoctorId)` |
| 13 | Public snapshot while waiting | `current_token: null`, `next_tokens.length === 3`, ascending order starting at `firstToken` | Exact match | **PASS** | `anon.rpc('get_public_queue')` |
| 14 | Completing a `waiting` visit refused | `complete_visit` on `waiting` visit rejected | Rejected | **PASS** | `P0001` |
| 15 | Concurrent `call_next` & FIFO order | 2 parallel `call_next` calls -> 1 `called` (`firstToken`), 1 `already_serving` | Exact `['already_serving', 'called']` on `firstToken` | **PASS** | `Promise.all([doc1.rpc('call_next'), ...])` |
| 16 | Cross-doctor `complete_visit` denial | Doctor 2 denied completing Doctor 1's serving visit | Denied | **PASS** | `P0002` |
| 17 | Public snapshot while serving & after done | Serving shows `current_token = firstToken` and shifted `next_tokens`; after done `current_token = null` | Exact state transitions observed | **PASS** | `anon.rpc('get_public_queue')` |
| 18 | Repeated `complete_visit` & stale ID safety | Calling `complete_visit(visit1)` after `visit2` is serving returns `already_completed` without affecting `visit2` | `visit1` returned `already_completed`; `visit2` remained `serving` | **PASS** | `v2Check.data.status === 'serving'` |
| 19 | Timestamp lifecycle correctness | `registered_at <= called_at <= completed_at` | Chronological order verified on `visit1` | **PASS** | `tReg <= tCall && tCall <= tDone` |
| 20 | Unprofiled user denied | `unprofiled` sees 0 visits and is denied `register_visit`, `call_next`, `complete_visit` | 0 visits returned; all 3 staff RPCs denied | **PASS** | `42501` on all 3 RPCs |

---

## 2. Planned / Controlled-SQL-Fixture Tests (Not Executed in Live API Run)

| Test Case | Status | Reason / How to Verify |
|---|---|---|
| Previous-day `request_id` reuse & historical row hiding | **NOT TESTED** | Requires inserting a historical row (`service_date = current_ist_date - 1`) via controlled SQL fixture. |
| `Asia/Kolkata` midnight rollover & counter reset to `1` | **NOT TESTED** | Requires isolated clock/date-boundary SQL fixture; production clock was not altered. |
| Counter rollback on post-allocation DB failure | **NOT TESTED** | Requires an isolated SQL transaction raising an error *after* `private.daily_counters` upsert. |

---

## 3. Synthetic Records Created & Cleanup Status

- **Synthetic records created in this run:** **22** rows in `public.visits` (12 assigned to `Doctor 1`, 10 assigned to `Doctor 2`; tokens `1..22` for today's IST `service_date`) and **1** row in `private.daily_counters` (`last_no = 22`).
- **End-of-run queue state:** Doctor 1 has 1 `completed`, 1 `serving`, and 10 `waiting` visits; Doctor 2 has 10 `waiting` visits.
- **Cleanup required before re-running:** **Yes.** `tests/db-api-integration.mjs` enforces a clean-queue precondition (`0` active `waiting`/`serving` visits today). Run the safe administrator-only synthetic cleanup script in [DATABASE.md](file:///c:/Users/senth/OneDrive/Desktop/projects/vortexsolutions/clinic-queue-system/docs/DATABASE.md#L218-L231) in Supabase SQL Editor before re-running the suite.

