# Test failure analysis

Diagnosis of the pre-existing `npm test` failures, what was fixed, and what was
deliberately left alone. (Unrelated to the earlier `npm audit fix` — that only
bumped dependency versions.)

## Fixed (genuine bugs)

### 1. farm-stay ecosystem `503`s (~16 tests) — module-load-order bug

**Symptom:** every "full ecosystem up" test in `farm-stay-rest.test.js` and
`farm-stay-bridge-money.test.js` returned `503 SERVICE_UNAVAILABLE`
(`ECONNREFUSED` from the gateway to the inventory gRPC service).

**Root cause:** the farm-stay service configs read their port/DB path **once at
`require()` time**. Every farm-stay integration test does
`require("../api/index.js")` at the top of the file. In test mode the app's boot
runs `restoreAllDatabasesFromBaseState()`, which eagerly requires the external
services' `db.js` → `config.js` **before** the harness sets the test ports.
That froze `PORT=50071` (default). The harness then set `INVENTORY_GRPC_PORT=4550`
and started the server, but the cached config still bound to `50071` while the
gateway dialed `4550` → connection refused → `503`.

**Fix:** made the env-derived values in the farm-stay configs lazy getters, and
made each `db.js` resolve/re-target its store on demand, so the port and DB path
reflect the environment at service-start time rather than at first `require()`.
Files: `inventory-service/config.js` + `server/db.js`,
`reservation-service/config.js` + `server/db.js`,
`review-desk-service/config.js` + `server/db.js`.

Side benefit: the services now honor the harness's temp DB paths, so tests no
longer write into the tracked `data/*.json` files under `external-services/`.

### 2. `webhook.service` delivery ordering (1 test)

`listDeliveries` sorted only by `createdAt`. Two deliveries recorded in the same
millisecond tied, so the sort fell back to insertion order (oldest first) instead
of newest-first. Added an `id`-descending tie-breaker. File: `services/webhook.service.js`.

### 3. `observatory-page` copy (1 test)

The test asserts the page contains "simplified real-time sky dome"; the page copy
had drifted. Added the phrase to the canvas hint text. File:
`public/operator/observatory.html`.

## Left alone — stale/contradictory tests (code is correct)

These fail deterministically, but the **code is correct** and changing it to make
them pass would break other tests or degrade behavior. Per decision, documented
rather than "fixed."

### `agri-academy.leaderboard.test.js` (2 tests)

Expects `aggregateRatings(...).exams.e1` to equal `{ rating, ratings }` with **no**
`passedCount`, and never-rated exams to be absent. But `passedCount` is a real
feature required by other passing tests:

- `tests/unit/agri-academy.exam-center.test.js:1112` → `stats.exams.e1.passedCount === 2`
- `tests/agri-academy-rest.test.js:434` → the HTTP response includes `passedCount`

The same function cannot both include and omit the field. The leaderboard test
predates the feature. **Correct fix: update the leaderboard test** to expect
`passedCount` (and the passed-but-unrated entries).

### `auth-service.test.js` "should login user successfully" (1 test)

Mocks `findUserByEmail` but not `findUser`. `loginUser` re-fetches via
`findUser(user.id)` (auth.service.js:217) to return freshly-updated data, so the
un-mocked call hits the real store and returns a different user. Sibling tests in
the same file mock `findUser` for exactly this reason. Removing the re-fetch would
drop the updated `lastLogin` from the login response — a regression.
**Correct fix: add the missing `findUser` mock to the test.**

## Left alone — systemic flakiness (separate issue)

Several tests **pass in isolation but fail intermittently in the full suite**
(the failing set changed between runs: 7 then 10, different members). Examples:
`messenger-regression`, `financial`, `farm-stay.gateway`, `personal-api-keys`,
`webhooks-notifications-cross-user`, `agri-academy-streaming-bridges`. This is
cross-test state leakage (shared singleton DB manager / feature-flags state across
integration tests), pre-existing and independent of the changes above. Fixing it
is a separate effort (proper per-test isolation / teardown).
