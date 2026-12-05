PickFights is a UFC prediction app built with Next.js 16, React 19, TypeScript,
Tailwind CSS 4, NextAuth and PostgreSQL/Prisma. Users predict winners, methods and
rounds; event and all-time leaderboards use stored scores.

## Safe local sandbox

Run these commands from the unified `app/` checkout.
Requires Docker Desktop running and the project dependencies installed.

```bash
npm run local:setup
npm run local:dev
```

Open `http://127.0.0.1:3105/fantasy`. Demo-only login:

- Email: `demo@pickfights.local`
- Password: `local-fantasy-demo`

Setup creates a dedicated PostgreSQL container and volume, applies the checked-in
migrations only there, and seeds two fake users and six fictional fights. The
card includes favourites, underdogs, exactly `+100`, and missing odds. No live
data, credentials, or environment files are copied. The existing `.env` files
are left unchanged.

The wrapper fixes both database URLs to
`127.0.0.1:55439/pickfights_fantasy_local` with the dedicated `pickfights_local`
role, overriding any inherited database URLs. Before migrations, seeding, or
starting the local app, it verifies the local Docker socket, Compose container
identity, health, and loopback port mapping. The seed also verifies the database
name and role before writing. Do not bypass the wrapper with your normal
database credentials.

Both the app and database bind to loopback only. Database authentication is
passwordless **for this disposable local environment only**; never expose or
port-forward it. A separate random app auth key is kept in the gitignored
`.local-sandbox/` directory. Demo login credentials are deliberately public
fixtures, not production credentials.

Re-running `local:setup` preserves existing demo lineups and results and reopens
the demo event with a deadline one day ahead. To stop, press Ctrl+C in the local
dev terminal, then run:

```bash
npm run local:stop
```

The database volume is retained for next time. To **delete only this local
sandbox database**, stop the dev server, then run:

```bash
docker compose --env-file /dev/null -f compose.local.yaml down --volumes
```

Do not run that cleanup against another Compose file/project. Run
`npm run local:setup` again to create a fresh sandbox afterward.

### Simulate the saved demo lineup

After saving a lineup as the demo user, run these from this worktree:

```bash
npm run local:simulate -- lock
npm run local:simulate -- next
npm run local:simulate -- complete
```

`lock` closes entries without changing selections. Each `next` reveals the next
pending fight. `complete` reveals the remaining results and completes the event.
The fictional outcomes are based on the saved lineup: the first Finish selection
is deliberately given a decision win to demonstrate a missed slot condition.
When both sides of one fight are selected in different slots, only one can win;
the simulation chooses a single result, prioritising Captain and then slot order.
The page refreshes state/results every 30 seconds and when the window regains
focus; reload to see a stage immediately.

```bash
npm run local:simulate -- status
npm run local:simulate -- reopen
```

`reopen` restores backed-up pre-simulation results and opens editing for another
day without deleting your lineup. The backup is gitignored in `.local-sandbox/`.
These commands have the same Docker and database identity guards as local setup,
are hardcoded to the fictional demo event, and cannot target a live event.

## Fantasy and fight odds

Apply the checked-in `20261030160000_fantasy_and_fight_odds` migration using your
normal deployment process (`npx prisma migrate deploy`), then regenerate the
client (`npx prisma generate`). Test on staging first. These commands change the
configured database; they are not required to run the pure scoring checks.

Fantasy is available at `/fantasy`, alongside Picks. Each event has a fresh
five-fighter lineup:

| Slot | Required outcome | Points |
| --- | --- | --- |
| Captain | Win by any method | 100 |
| Finish (two slots) | Win by KO/TKO or submission | 50 each |
| Decision | Win by decision | 50 |
| Underdog | Eligible underdog wins by any method | 50 |

There are no base points: a Finish selection that wins by decision scores zero.
Five different fighters from five different fights are required; opponents cannot
occupy separate slots. Draws, no contests, cancelled/replaced
fights, and losses score zero. Unresolved results remain pending. Scores are
derived from stored fight results on page load, including manual corrections;
the locked page refreshes results every 30 seconds. Picks scoring is unchanged.

Users can replace their complete saved lineup until the event's existing
`lockAt` deadline while its status is `OPEN`. Saving replaces the five choices
atomically. The server checks event membership, unique fighters and fights, slot eligibility,
and the deadline inside the transaction. Unsaved changes are not entered at lock.
The `ufc-test` event is excluded from Fantasy. Previous saved lineups are linked
below the current lineup. Fantasy season rankings are not implemented yet.

### Importing odds

The existing fight-creation script reads consecutive fighter pairs from
`ufc_fighters.json`. Before creating fights, enrich each fighter's entry with its
American odds for **this fight**, as an integer or signed integer string:

```json
[
  { "name": "Fighter A", "odds": -150 },
  { "name": "Fighter B", "odds": "+125" }
]
```

The fighters must already exist. Run `node scripts/createFightsFromJson.mjs
<event-slug>` only against your intended import database. The scraper does not
currently fetch a verified odds feed; enter/enrich the `odds` field before import.
Do not infer odds from fighter statistics or rankings.

Odds and the derived underdog flags are stored on `Fight`, not `Fighter`:

- Greater than `+100`: eligible underdog.
- Exactly `+100`, negative odds, or missing odds: not eligible.
- Missing/null/empty odds remain null. Malformed, fractional, or out-of-range
  odds fail the import instead of being silently treated as favourites.
- The Underdog selector filters to eligible fighters on the active card, excluding
  fighters used in other slots. The server independently verifies eligibility.
- Database constraints keep each stored eligibility flag consistent with its odds.

The import script refuses closed/past-deadline events, refuses recreating fights
after fantasy entries exist, and refuses `--replace` after Picks submissions.
This keeps imported eligibility fixed once entries exist and avoids deleting
saved entries. Existing fights migrate with missing odds and ineligible flags;
do not use `--replace` to backfill an event with submissions. Such events need a
separate reviewed migration/correction rather than destructive recreation.

## Fantasy lineup interface

`/fantasy` uses the selected Fight Grid layout: a light, thin-line octagon with
five fighter positions in a 2–3 formation. Select an individual fighter by
clicking a position, then save the complete lineup before the event locks.
Portraits come from the event fighters; missing images use a neutral silhouette.
The interface uses real saved lineups and results, not illustrative demo scores.
The redesign and fantasy comparison routes have been removed.

## Local development

Run commands from this `app/` directory. Configure `.env` using `.env.example`,
with `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET` and the existing invite settings.
Use the correct database for your environment; never commit secrets.

```sh
npm install
npm run db:migrate
npm run dev
```

## Upgrading an existing database

Back up the target database and apply the additive migration before running the
new application. It adds opt-in event synchronization, result provenance/history,
per-pick scoring fields and a separate binary avatar table. Existing events remain
disabled for sync, and existing settled results are protected as manual results.
Existing pending results remain eligible for automatic updates.

```sh
npm run db:migrate
npm run avatars:migrate
npm run scores:backfill
```

The last two commands are dry-runs. Review the counts, then deliberately apply:

```sh
npm run avatars:migrate -- --apply
npm run scores:backfill -- --apply
```

Avatar migration preserves valid existing pictures, replacing inline data URLs
with short, immutable `/api/avatars/{id}` URLs. Invalid/oversized pictures remain
unchanged for manual review. Migration logs contain counts, not profile data.
New uploads are restricted to JPEG/PNG/WebP, 256 KiB decoded, with a 400 KiB request
limit. Binary content is fetched separately rather than duplicated in page data.

Score backfill rebuilds event totals and per-pick points/rarity statistics in
event-locked transactions. Scope a run with `--event=event-slug`. The legacy
`node scripts/recalculateEventScores.mjs <event-slug> | --all` command delegates
to the same service and retains its write-by-default behavior.

## Automatic next-event preparation

Production release baseline (November 2, 2026): the preparation migration is
applied and automatic preparation is enabled. The November 7 card was imported
as an inactive draft awaiting admin review, including missing odds and an
unmatched pairing. This is not approval to publish that card. Recheck the live
Admin queue for current state. Keep `.vercelignore` exclusions for private env
files and `.local-sandbox/` backups when deploying from a local checkout.

The existing six-minute `/api/cron/results` job can prepare the next event once
the current active, provider-mapped UFC event is `COMPLETED` and every active
bout has a settled result. It never opens a new event without admin approval.

Deployment order:

1. Back up the database and apply `20261101010000_event_preparation` using the
   normal reviewed `npm run db:migrate` process. The migration is additive.
2. Deploy the application and set server-only `EVENT_PREPARATION_ENABLED=true`.
   Leave it false to disable discovery without affecting automatic results.
3. Keep the existing external cron; no second scheduler is needed.

Result polling has priority. An idle cron invocation finds the next future UFC
event in UFCalendar, locates its official UFC event page, imports the card,
portraits, countries, rankings and available American odds, and suggests exact
fighter/corner mappings. It preserves existing fighter profiles and historical
entries. Athlete links on the official card are also fetched for records, age,
height, reach, nicknames and win-method counts (the UI calculates percentages).
Identity-checked profile values refresh existing fighters as well as new ones;
missing values never erase stored data. Event portraits, country and published
rankings come from the card. UFC flag codes use FlagCDN instead of unreliable UFC
image URLs. Profile work is limited to six concurrent requests, four seconds per
request and twenty seconds total (less if discovery consumed the job budget).
Failures leave explicit review warnings instead of fabricating statistics; a
successful draft is not repeatedly fetched and athlete requests use no UFCalendar
allowance. This enrichment change requires application deployment, not migration.

Existing events can be repaired without recreating fights or touching odds,
results, scores or saved entries. Preview with
`npx tsx scripts/enrich-event-fighters.ts --event=<official-event-slug>`.
After reviewing the preview and backing up the intended database, explicitly add
`--apply --database-host=<expected-host>` to update only those fighter profiles.
Concurrent profile edits cause the whole repair transaction to roll back.
Run `npx tsx scripts/verify-fighter-profiles.ts` for offline parser/import checks.

The importer creates an inactive `DRAFT`, with sync disabled and pending results
owned by UFCalendar, and exposes a **Next event / Import queue** notification in
Admin. It does not send email or push notifications. The completed event and
its scheduled reconciliation remain intact. Partial cards, missing odds,
ambiguous names and provider/UFC card differences require review, not guesses.
The published event remains active until the next draft is explicitly approved.

In Admin, review the official source, UTC deadline, every provider pairing and
corner, and both odds. Fill missing odds and select unmatched pairings manually.
Use **Save draft** to persist odds, mappings, the deadline and cancellation
decisions without publishing or making provider requests. Missing odds or
unselected mappings are allowed while saving; invalid entered odds are not.
Draft saves use revision checks so an older tab cannot overwrite a newer save.
Unsaved edits are labelled and trigger a browser reload/close warning.

When a bout exists on UFCalendar but is absent from UFC, save any draft edits,
then expand **Add missing fights from UFCalendar** and choose **Check UFCalendar
for missing fights**. Select the verified bouts, enter a reason/source, confirm
both identities and corners, and choose **Add selected fights to draft**. This
works only on an unpublished review draft without entries or protected results.
Confirmation re-fetches the provider and rejects changed opponents, duplicate
bouts/fighters and stale draft revisions. Existing fighter profiles are preserved;
new profiles, weight classes and odds remain unknown until reviewed in the editor.
Enter both odds before approval. Adding bouts does not publish or enable sync.
Approval rechecks each audited addition against the fresh provider card, allowing
its absence from UFC while retaining all other official-card checks. A later UFC
listing of the same bout also passes. Each preview uses at most one provider
request (with a short cache); confirmation uses one fresh request. Draft refresh
discards these additions along with other review edits, while retaining the audit.
Run `node --import tsx scripts/verify-provider-bouts.mjs` for offline addition,
retry, identity, saved-entry and approval safeguards using mocked providers and
transactions; this command never connects to a database or external service.

For a confirmed cancelled bout, check **Confirmed cancelled** and enter a
reason/source. Its odds and provider mapping are optional. Approval requires
at least five active bouts, each with both odds and a verified mapping. A
cancelled bout can remain on UFC/provider pages or disappear from them; the
explicit exclusion is preserved, while new bouts, changed opponents and other
unresolved card differences still block approval. Cancelled fighters cannot be
selected in Picks/Fantasy. Publication records a protected cancellation and
audit reason; result sync does not wait for or resurrect that excluded bout.

**Approve and open event** re-fetches the official card and provider, rejects
stale cards or changed start times, and atomically opens Picks/Fantasy, switches
the active event, and enables automatic results scheduled for the first prelim.
Events with saved entries, published events and protected results cannot be
recreated. **Refresh / retry import** explicitly discards only an untouched,
unpublished draft and queues a fresh scrape if the card changed or retries failed.
Its confirmation explicitly warns that saved draft odds, mappings and
cancellation decisions will be discarded; it is not a way to save or reload edits.
All administrative operations require an authenticated admin session.

Discovery uses a database claim/lease and a unique preparation per completed
event. A successful review draft is not fetched again by the cron. Failed
attempts back off by six hours, then twelve hours; automatic work stops after
three attempts. Each attempt uses at most two UFCalendar requests (upcoming
list and selected card); approval uses one more provider request. Idle checks
before the event completes or while a draft awaits approval make zero provider
calls. This bounds import usage but is not an account-wide monthly API quota
counter. A worker crash can consume an attempt; expired leases can recover,
and three interrupted attempts require explicit admin retry.

Validate imports and approvals only against the guarded local sandbox, with
HTTP fixtures. Never enable this flag or run write-mode imports on a live
database merely to test the feature.

## Automatic results: UFCalendar

Set these **server-only** environment variables in the deployed application:

- `UFCALENDAR_API_KEY`: key for the UFCalendar REST API.
- `CRON_SECRET`: a high-entropy secret shared with the scheduler.

No key is included in source and no external request is made while rendering
ordinary pages. The provider adapter calls the full-card event endpoint at
`https://api.ufcalendar.com/v1/events/{id}` and validates its response. ESPN is not
used as an automatic fallback: contradictory sources must not silently overwrite
results. Provider reference: <https://api.ufcalendar.com/docs>.

### Enable an event

1. Set the event's database `startsAt` to the first prelim in UTC and make sure
   `lockAt <= startsAt`. The sync never silently changes pick deadlines.
2. Sign in as an admin and open `/admin` for the active event.
3. Enter its UFCalendar event ID or slug, then select **Preview mapping**.
4. Review every local/provider bout and corner. Exact-name suggestions still
   require confirmation. Use **Swap provider corners** where local A is provider B.
   Additional or replaced bouts require correcting the local card/mapping first.
5. Confirm the mappings to enable sync. Canonical numeric IDs are stored so event
   renames do not change identity. Test events cannot use the live feed.

Use **Disable** to stop polling, **Sync now** to explicitly retry an enabled,
started event, and **Protect result / Release override** to control ownership of
individual results. Manual result edits protect changed fights, not the entire
card. Protecting a pending result deliberately prevents automatic settlement.
Existing settled manual results stay protected until explicitly released.

### Configure the scheduler

Configure an external scheduler to call this production endpoint **every six minutes**
using the UTC cron expression `*/6 * * * *`:

```text
GET or POST /api/cron/results
Authorization: Bearer <CRON_SECRET>
```

Each enabled event has a `nextSyncAt`, initially its `startsAt`. Healthy polls
schedule the next configured UTC polling boundary (twelve minutes by default),
not a full interval after request execution. This prevents ordinary execution delay
from making the next cron invocation skip a poll. The first run may occur up to
six minutes after the database start, plus any scheduler delay. Manual syncs can
occur between cron slots; failures and review warnings retain their backoff,
and reconciliation still waits at least 12 hours.
It processes one due event per invocation to bound execution time; multiple
simultaneous enabled events can introduce additional scheduling delay. It does
not depend on visitors or an in-process timer.

Vercel Pro can use a `*/6 * * * *` native cron schedule for `/api/cron/results` with
`CRON_SECRET` set. Vercel Hobby's native cron does not support this frequency, so
use an external scheduler. No `vercel.json` cron is installed automatically.
See <https://vercel.com/docs/cron-jobs/usage-and-pricing>.

### Safety and completion

- Atomic claims, expiring leases and event-row locks fence concurrent jobs.
  Disabling/reconfiguring an event invalidates an in-flight job's lease token.
- Only changed results are scored. Results, audit history, per-pick statistics
  and event scores commit in one transaction; unchanged polls do not rebuild scores.
- Winner/method/round values must be valid. Draws, no contests and cancellations
  are supported. Unsupported outcomes such as disqualifications require manual
  input because the app does not have a separate disqualification scoring method.
- Manual overrides are never overwritten. Provider opponent changes and unmapped
  bouts are flagged for review, not guessed from names during live polling.
- Regular polling stops when the headliner/card is final **and** every local
  active bout is resolved. UFCalendar orders the headliner first; the last array
  item is not treated as the final chronological bout.
- One reconciliation is scheduled 12 hours later for corrections, then sync is
  disabled. Failures use exponential backoff, honor `Retry-After`, and pause after
  12 consecutive failed/problematic polls. Unfinished events pause automatically
  18 hours after their database start; an explicit **Sync now** can recover an
  enabled event outside that window. If paused/disabled, confirm the mapping to
  re-enable, then run **Sync now** deliberately.
- Check the admin panel's last-success timestamp and error. A cron HTTP 200 means
  dispatch completed; inspect each outcome (`synced`, `needs-review`, `failed`,
  `skipped`). Monitor non-success outcomes and enabled events with stale timestamps.
- Refreshing clients check lightweight shared result metadata once a minute while
  visible and refresh page data when the result version changes. Shared metadata
  is cached for 15 seconds; leaderboard queries for 30 seconds. Result writes
  immediately expire the shared caches. Initial page loads remain server-rendered.

## Performance and validation

The archive and pick histories load five events at a time. Leaderboards reuse
shared, tagged query caches with authentication outside the cached functions.
After score backfill, pick histories read stored per-pick statistics instead of
scanning community choices. Older unbackfilled events use page-scoped grouped
counts as a compatibility fallback.

```sh
npm run lint
npx tsc --noEmit
npm run build
```

Validate provider coverage/latency against a real event before enabling automatic
writes. Rehearse on a staging database, including corrections, missing bouts,
manual overrides and a scheduler interruption. Do not run live polling or data
migrations against production merely to test the integration.

### Provider cancellation reviews (November 9, 2026)

Before deploying the admin sync cancellation review, apply additive migration
`20261109010000_provider_bout_exclusions` using the normal backup-verified release
process. It adds nullable `Event.providerBoutExclusions`; no existing results,
picks or fighter records are rewritten. Do not deploy this code before migration.

In **Preview mapping**, unmatched provider bouts display their current status.
For a verified cancelled/withdrawn bout whose provider status is stale, enter a
cancellation reason and source, then confirm mappings. This stores the admin,
review time, provider event/bout IDs and corner IDs. Sync excludes reviewed bouts
from missing-card checks and completion checks only while those identities still
match and the bout has no result. Completed/no-contest bouts cannot be excluded.
Bouts already labelled cancelled by the provider need no extra review. All active
local bouts still require unique mappings; manual result ownership is unchanged.
Run `npx tsx scripts/verify-provider-bout-exclusions.ts` for fixture-only safeguards.

### Admin fighter details and withdrawals (November 9, 2026)

Apply additive migration `20261109020000_admin_fighter_management` after the
provider-bout-exclusions migration and before deploying the admin fighter editor.
It adds `Fighter.profileUrl` and the append-only `FighterAdminChange` audit table.
In `/admin`, expand **Fighters**, choose an event, bout and fighter, then edit
fields manually or load a matching official UFC athlete profile for review.
Profile import never saves automatically; missing imported fields preserve form
values. Every save requires a reason/source and checks for stale edits.

**Replace this fighter after a withdrawal** accepts a new name or the exact stored
name of an existing fighter, profile fields, and both corners' American odds.
Replacements require an upcoming active bout without protected/settled results,
or a bout already recorded as cancelled. A late cancellation repair keeps picks
closed and moves a completed event back to LOCKED until results settle. An unpublished draft without entries keeps its bout row, clears mapping,
updates the review snapshot and increments its revision. A published event retains
the original bout and all saved selections, records a protected cancellation and
creates a separate active bout. Users can add the new Picks and edit Fantasy
before the existing deadline. Result sync pauses until mappings are reviewed.
No event is opened or published by this workflow. Verify the refreshed draft
against the official/provider cards before approval.

Fixture-only validation: `npx tsx scripts/verify-admin-fighters.ts` under the guarded
local database environment; it refuses other database URLs.

### Provider quota savings

Result polling defaults to twelve-minute UTC boundaries. Set `UFCALENDAR_POLL_MINUTES` to an integer from 6 through 60 to adjust it; invalid values fall back to 12. Keep the existing six-minute external scheduler: invocations before an event is due only query the database. At 12 minutes, a six-hour event uses approximately 30 healthy result requests instead of 60, plus the existing final reconciliation and separate admin/import requests. Results can take up to roughly twelve minutes to appear. Error backoff, the eighteen-hour cutoff, manual-result protection and fresh approval checks remain in place. This reduces usage but does not enforce an account-wide monthly quota.

### Idle cron database usage

The existing six-minute scheduler stays in place. A persistent Next.js Data Cache
schedule lets idle requests return before querying PostgreSQL. The schedule is
read at most hourly while idle; a known event wakes polling at its scheduled
start/due time. Idle next-event discovery and retry checks run in the first six
minutes of each UTC hour (up to one hour of additional discovery latency).
Admin sync configuration, manual sync and draft approval immediately expire the
schedule, as does a dispatched result poll. Test events remain excluded. Cache
eviction or a deployment can cause an additional database read; this is a usage
reduction, not a hard compute quota. Direct database schedule edits may take an
hour to be discovered. No scheduler replacement or schema migration is needed.
This change does not restore an exhausted Neon allowance.

### Detecting and recovering missed result sync

The admin Automatic results panel warns when an enabled event's scheduled run
is at least twenty minutes overdue, even if results were entered manually and
the event is already marked completed. It respects retry backoff and the final
twelve-hour reconciliation schedule. The panel refreshes health once a minute
while visible for eligible events; it makes database reads only, never provider
requests. This is an in-app warning, not an independent uptime monitor or an
email notification. Disabled events and expired automatic windows require an
admin review; the panel explains the recovery action.

`Sync now` bypasses the eighteen-hour automatic cutoff while sync is enabled,
but retains manual-result ownership, mapping checks, leases, scoring transactions
and pick deadlines. If polling has paused/disabled itself, preview and review
the current card, then confirm mappings to enable it before a supervised sync.
Do not release manual results just to recover the scheduler.

Cron responses include a request ID (`X-Request-Id` and JSON `requestId`). Search
Vercel runtime logs for `service: results-cron` and that ID: phases distinguish
arrival, failed authorization, missing configuration, due-event lookup, worker
start/outcome and dispatch failures. Raw headers, credentials and exception
messages are never logged. A schedule-cache error falls back to the due-event
query. Worker failures and dispatch exceptions return HTTP 503; mapping warnings
remain HTTP 200 with `state: needs-review` and retain existing bounded retries.

For the existing cron-job.org job, verify the canonical production endpoint,
six-minute schedule, enabled state, expiry, Authorization header and timeout.
Retain job history/response bodies and configure failure/disable notifications
to an already approved channel. Repeated failures can stop a scheduler; fix the
underlying error before re-enabling it. Do not create a duplicate job. A request
returning HTTP 200 with no outcomes is not proof that provider polling ran.

Offline regression: `node --import tsx scripts/verify-results-cron.ts`.
This uses no database or provider calls. Validate the real scheduler separately
after an approved release; do not trigger production imports as a fixture test.

### Manually adding a draft fight

In the admin draft review, expand **Add a fight manually**. Enter both fighter
names and any known profile fields, optional American odds, a supporting HTTPS
source URL and a reason. Confirm the matchup and save. Unknown fields stay empty;
unambiguous existing fighters are reused without overwriting their shared profiles.
The action is admin-only, audited, revision checked and limited to unpublished,
upcoming drafts without saved entries or protected results. It makes no provider
requests and does not publish or enable sync. Existing approval checks still
require fresh official-card and provider verification; manually entering a bout
does not make an unlisted matchup eligible for publication.

### Late Picks: one-fight buffer

After the event deadline, Picks accepts missing selections on OPEN/LOCKED cards
only after the latest settled bout plus one subsequent non-cancelled bout. Cards
are stored headliner first, so chronology uses descending fight order. Before any
result, the opening bout is the buffer. Cancelled bouts neither advance nor consume
the buffer. Existing picks cannot be edited; all currently eligible missing bouts
must be submitted together. Fantasy deadlines and community access rules are unchanged.
Submission checks run under the event row lock shared with result updates.
This relies on stored card order and timely results; it cannot detect multiple
unreported finished fights or actual running-order changes.

Check the eligibility policy with `npx tsx --test tests/pick-eligibility.test.ts`.
