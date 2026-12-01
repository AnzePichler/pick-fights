<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# PickFights repository instructions

Read `../AGENTS.md` for the workspace overview and detailed product, data-safety
and operational rules. This directory is the Git repository and npm root.

## Product invariants
- Preserve the existing Picks page and scoring. Fantasy uses the light Fight
  Grid/octagon formation, not comparison galleries or five form blocks.
- Fantasy requires five fighters from five different fights. Captain scores 100;
  two Finish slots, Decision and Underdog score 50 each only when their strict
  conditions are met. Underdog odds must be strictly greater than +100.
- Save/edit complete lineups only until `lockAt` while the event is OPEN.
  Enforce eligibility, event membership and uniqueness on the server.

## Picks result styling
- Follow the selected result design in `../AGENTS.md`. Pending = `#2b7fff`,
  correct = `#2ca778`, wrong winner border/× = `#737373`, and wrong method/round
  fill = `#949494` with bold white text. Keep winner and finish greys independent.
- Differing actual finish options have a 4px green inset border; correct picks
  remain filled. A decision settles a predicted finish round as wrong, never blue.
- The unified checkout includes the selected worktree design locally. Preserve
  its newer interactions, Fantasy and automation; do not copy stale prototypes,
  comparison routes, faux-database APIs or design launchers over this checkout.
- Retain reference worktrees unless removal is explicitly requested. A local merge
  is not permission to commit, push or deploy.

## Local View others lab
- Read the View others continuation section in `../AGENTS.md` before resuming
  this UX task. Compact was selected and released on November 9; other concepts
  remain local experiments and have no integration approval.
- Files live in `app/local/view-others/`: `page.tsx`, `Playground.tsx`, `demo.ts`
  and `playground.module.css`. This explicitly requested local lab is an exception
  to the prohibition on restoring old comparison galleries from worktrees.
- Keep its sandbox/development guard, synthetic data and browser-only favourite.
  Preserve the separate real `components/picks/CommunityPicks.tsx` access rules.
- `npm run local:dev` serves `/local/view-others` on port 3105. The prior thread
  used port 3106; its server was cancelled on restart. The root instructions
  include the exact command to restart that port without reseeding the database.

## Automation invariants
- The cron-job.org scheduler already exists. Vercel's empty cron configuration
  does not mean scheduling is absent. Never create duplicate schedulers.
- Result sync needs reviewed provider mappings and explicit event enablement.
  MANUAL-owned results, including pending ones, are protected from provider writes.
- Next-event preparation produces inactive drafts only. Admin approval must
  verify the current card, mappings, odds and deadline before opening entries.
- Save draft persists partial review data without provider calls or publication;
  revision checks prevent stale edits. Confirmed cancellations require a reason,
  no odds, and remain excluded even on stale source cards. Approval needs five
  active bouts and records protected cancelled results; sync must not resurrect
  or wait for these excluded bouts. No saved user selections may be changed.
- Keep preparation retries bounded and avoid provider calls during idle checks.
  Existing scheduling does not enforce an account-wide monthly API budget.
- Apply the preparation migration before deploying code that queries its table;
  enabling `EVENT_PREPARATION_ENABLED` is a separate production action. Do not
  confuse locally implemented/tested code with deployed/enabled functionality.
- Release baseline (November 2, 2026): preparation migration applied and feature
  deployed/enabled in production; November 7 draft awaits admin review. Recheck
  current state before changing production. `.vercelignore` must keep private
  environment files and `.local-sandbox/` backups out of deployment uploads.

## Working safely
- Use the guarded local sandbox and mocked HTTP for validation, not live imports.
- Do not expose environment values, backups or auth/provider/scheduler secrets.
- Never change saved user selections, overwrite manual corrections, reset a live
  database or recreate fights after entries exist.
- Consult `README.md` for migrations, local commands and activation procedures.
- Do not commit, push, deploy or run live write-mode maintenance without approval.

## Admin fighter management release (November 9, 2026)
- Production deployment `dpl_7uibPJQU8W9q3KaM7YZ4qoUy9g6m` added the `/admin`
  fighter editor (UFC athlete URL preview/manual fields, audited saves and safe
  withdrawal replacements) and explicit reviewed provider-bout exclusions.
- Additive migrations `20261109010000_provider_bout_exclusions` and
  `20261109020000_admin_fighter_management` were applied after a restore-verified
  private backup. Existing business-table counts/checksums were unchanged.
- Live authenticated read-only admin/API checks passed. Deployment used an
  isolated copy of the previous production source plus these fixes; unrelated
  unified-checkout Picks changes and local labs were excluded. No commit/push.
- Provider event 2549 was checked once: Bashi/Brennan is cancelled, while
  Bashi/Carlos Calderon is completed. This card-data mismatch was diagnosed but
  not edited in production. Do not describe Calderon's completed bout as cancelled.
- Replacement retains published selections on a protected cancelled original
  bout and adds a new active bout. Late repair requires an existing CANCELLED
  result, keeps the deadline, and moves a completed event to LOCKED until settled.
  Re-map and re-enable sync explicitly. Draft replacements increment review
  revision and still require fresh official/provider verification for approval.

## Concurrent production releases (November 9, 2026)
- Two concurrent threads overwrote each other's approved changes: Fantasy team
  layout and seasonal leaderboard controls. Never deploy an isolated copy based
  on an earlier production deployment without checking the current alias again.
- Preserve BOTH the approved Fantasy team layout (`FantasyLineup.tsx` and
  `lineup.module.css`) and the latest seasonal leaderboards when releasing.
- Re-read the production alias immediately before publishing. If it changed
  since preparing the release, rebuild the release from the newest source and
  reapply only the intended changes. Verify served assets after publication.

## Picks view switch release (November 9, 2026)
- The user selected the button lab's “Dva pogleda” variant and authorized its
  production release. Deployment `dpl_CorX5qkzDwT6Z2E8sdU9EEHymX1z` replaced the
  floating single button with “My picks / Everyone’s picks”, with the active
  route marked. It preserves the existing `locked && canViewOthers` condition.
- `components/picks/PicksViewSwitch.tsx` and `picks-view-switch.module.css` contain
  the switch. It uses the existing `/picks` and `/picks?view=others` routes.
- Release source was downloaded and hash-verified from the current production
  baseline, then changed only in FightAccordion plus the two new switch files.
  The other 139 production source files, including Fantasy, seasonal rankings,
  admin tools and the merged fighter/finish cards, were preserved exactly.
- Authenticated read-only checks passed on the final production alias for both
  views and their active states, new JS/CSS assets and absence of the local lab.
  No database writes, migration, commit or push were performed.
- The local `/local/view-others/buttons` comparison remains guarded and uses mock
  picks. Selecting this button does not select or authorize another community
  pick-content design from the older lab.

## Community Compact release (November 9, 2026)
- The user selected “Method face-off · Compact” and explicitly authorized making
  it live. Deployment `dpl_ENa5VNRk7gBVjTrygtNdLGevEt8F` is the verified production
  alias baseline after this release (recheck the alias before any later release).
- `components/picks/CommunityPicks.tsx` and `community-picks.module.css` implement
  the shared fighter percentages/proportional blue-grey bar and compact method
  rows with people on each side. KO/TKO, Submission and Decision are the three
  standard rows. Existing real picks without a method appear conditionally under
  “Method not selected”; never invent a method or drop a saved selection.
- Production source was downloaded/hash-verified from the immediately current
  view-switch deployment. Only FightAccordion wiring and the two new community
  files changed; the other 141 source files, including Fantasy, seasonal rankings,
  admin tools, fighter cards and PicksViewSwitch, were preserved exactly.
- Fixture checks covered shares, all users, You first, additional users, keyboard
  details, result states, empty state, mobile layouts and access/switch conditions.
  The Vercel production build and authenticated read-only checks passed before
  promotion and on the final alias (13 fight panels and actual served JS/CSS).
  Anonymous access redirects to login; local labs are absent from production.
- The unified checkout has these community files and its existing wiring. Local
  comparison labs remain available only in the guarded sandbox. No database
  writes, migration, provider calls, commit or push were performed for this release.

## Compact merged with fighter card (November 9, 2026)
- Follow-up deployment `dpl_GGGpkBRjpRozzV7yJejwzsDXiy7f` places CommunityPicks
  inside FightCard's children, just like FinishPicker on My picks. Its independent
  rounded border/background is removed; a subtle top divider joins both surfaces.
  Community picks remain outside the collapsible fighter-statistics details.
- Release was based on the current Compact deployment and changed only
  `components/picks/FightAccordion.tsx` and `community-picks.module.css`.
  All other 142 production source files were hash-preserved. The unified checkout
  contains the same layout change. Existing access, scores and selections remain.
- Production build, responsive fixtures, keyboard/expand interactions, statistics
  visibility toggles and authenticated read-only checks passed. Final alias checks
  verified all 13 community sections are children of the matching fighter card;
  My picks and the view switch remain intact. No data writes, commit or push.

## Events and Pick History headers (November 9, 2026)
- User approved production release of shared Picks/Fantasy-style headers on
  `/events` and `/my-picks` (title now Pick History). Events accent is green
  `#2ca778`, history purple `#8b5cf6`; Picks blue and Fantasy gold are preserved.
- Deployment `dpl_7KfvaoWGtYz6aLKogyUVANh9dsRu` was built from the then-current
  production `dpl_GGGpkBRjpRozzV7yJejwzsDXiy7f`. Only the two page files and
  `components/event-header.module.css` changed; source hashes verified all other
  141 files preserved and final production alias matches. Build passed.
- Five rejected Events concepts were removed locally. No database writes,
  migrations, commit or push. Private release receipts are in `.local-sandbox/`.

## Community display cleanup (November 9, 2026)
- Deployment `dpl_6ER89jaJF8FY3PMLt3yPVAbjVucE` removes the Community picks
  heading/top total, repeated fighter names above percentages and empty-group
  placeholders. The second corner percentage and its share bar use `#EF233C`;
  the first remains blue. Accessible fighter labels and all saved picks remain.
- Based on the current Events/Pick History header release; only CommunityPicks
  and its CSS changed, with the other 142 production files hash-preserved.
  Build, responsive fixtures and final authenticated read-only checks passed.
  No database writes, migration, commit or push.
- Follow-up `dpl_BSa66n4JDZwxpdjfK9W8nV6MAQ4v` changes only the second-side
  user-card background from grey to soft red `#fff0f2`, matching the existing
  light blue first side. Other 143 source files preserved; build and final
  authenticated served-stylesheet verification passed. No data writes.

## Source map and behavior verified November 9, 2026
- `app/picks/page.tsx` loads Picks and gates Everyone’s picks on an existing
  submission covering all active fights. Preserve its server-side visibility
  rules and the `locked && canViewOthers` switch condition in FightAccordion.
- `app/api/picks/submit/route.ts` accepts every currently unpicked active fight
  together. Existing choices cannot be edited; new replacement bouts may be
  appended before closure. Method/round are optional, and rounds are normalized
  to null for decision/missing method. The DRAFT `ufc-test` exception is specific
  to this route; do not generalize it to ordinary events or Fantasy.
- `app/lib/scoring.ts`: correct winner earns 50 base points. Correct decision
  adds 15; correct KO/submission adds 25, or 50 with the correct round. Round
  the combined total after applying rarity: shares >=60/40/25/10 percent map to
  1/1.15/1.3/1.5, otherwise 1.75. Wrong winners and non-WINNER results score zero.
  UI method/round correctness remains independent of this winner-gated scoring.
- `lib/results.ts` updates results and scores transactionally and increments
  event `resultVersion`. Preserve audit history and manual ownership semantics.
- `lib/leaderboards.ts` caches rankings for 30 seconds under `leaderboards`;
  all-time includes completed events and excludes `ufc-test`. Event selection
  prefers an active OPEN/LOCKED event with results, otherwise the latest completed
  event (then the active event). Local `app/leaderboard/page.tsx` exposes only
  `scope=event|alltime`. Seasonal release notes do not describe this local source.
- `components/LiveResultsRefresh.tsx` checks authenticated `/api/events/live`
  every 60 seconds on its listed routes while visible, refreshing on event/version
  changes. `lib/live-status.ts` caches status for 15 seconds. These checks read
  saved status; the separate six-minute cron performs provider synchronization.
- Admin fighter flow: `app/api/admin/fighters/route.ts`,
  `lib/admin-fighter-schema.ts`, `lib/admin-fighter-profile.ts` and
  `lib/admin-fighters.ts`. Shared Fighter edits affect other events; retain
  optimistic concurrency, identity checks and `FighterAdminChange` audit records.
- Preparation review: `lib/preparation-review-schema.ts` and
  `lib/preparation-review.ts`; approval: `lib/approve-event.ts`; card comparison:
  `lib/reviewed-card.ts`. Provider exclusions in `lib/provider-bout-exclusions.ts`
  are reviewed identity-bound evidence, not a blanket ignore of unknown bouts.
- FantasyChoice has database uniqueness for slot and fighter per lineup, but no
  lineup/fight unique constraint. Different-fight validation in `lib/fantasy.ts`
  must remain enforced server-side. `fighterId` is a scalar in this model, so do
  not assume Prisma supplies a Fighter relation or foreign-key validation.

## Validation workflow
- Run commands from this directory. There is no npm `test` script. Use
  `npx tsc --noEmit`, targeted `npx eslint <changed-files>`, and `npm run build`
  as appropriate for code changes. Docs-only changes need diff/link review.
- Offline fixture checks: `npx tsx scripts/verify-reviewed-card.ts`,
  `npx tsx scripts/verify-provider-bout-exclusions.ts`, and
  `npx tsx scripts/verify-fighter-profiles.ts`. Inspect a script before running;
  a `verify-` name alone does not guarantee read-only behavior.
- `verify-admin-fighters.ts` and `verify-cancellation-sync.ts` create/delete
  database fixtures. They require the guarded local container and sandbox URL;
  run through `runLocal` from `scripts/local-sandbox-config.mjs`, never an
  ambient live environment. They are not production health checks.
- `local:simulate` writes demo results; `local:setup` reseeds/reopens the demo.
  Neither is needed to resume an existing preview. `db:migrate`,
  `avatars:migrate` and `scores:backfill` are write operations, not validation.
- This documentation audit did not run builds, fixture scripts, database writes,
  provider calls or production checks. Historical validation statements above
  belong to their recorded releases and must not be reported as fresh checks.
- Follow-up `dpl_3mH8VhLqyx7Q75rULAzz3jCcxjAs` fixes second-side interaction
  outlines: hover soft red `#f9a5af`, focus and selected outline `#EF233C`.
  Verified computed hover/focus/selection styles; only CSS changed, with all
  other production files preserved. Production build and live checks passed.

## Text-only Picks switch (November 9, 2026)
- Deployment `dpl_2LWndiLYRidXj6V6MjzeVZSP8ThG` removes the Everyone's picks
  icon and uses a solid white switch container with black `#171717` active
  options and white text, matching Logout. Active hover is `#404040` with white
  text retained. Only PicksViewSwitch and its stylesheet changed; 142 other
  production sources preserved. Responsive/access fixtures, hover colors,
  production build and authenticated final-alias checks passed. No data writes.

## Loading improvements release (November 9, 2026)
- User authorized production release of responsive optimized UFC portraits with
  lazy loading, an inline loading skeleton and parallel Fantasy page reads.
- Current alias verified as `dpl_HsaWwiKhPZVQbqnTxDLeDn1hMXXb` after deployment.
  Based on then-current `dpl_7h7VPbjpmBeiRFjHfWKvoeGdgiPX`; only FighterSide,
  next.config.ts, app/loading.tsx and app/fantasy/page.tsx changed. All other
  140 production source files hash-preserved; private files/local labs excluded.
- Hosted production build and authenticated read-only live checks passed for
  both Picks views, Fantasy and an optimized portrait response. No data writes,
  migration, commit or push. No quantified production speedup was measured.
- Private release manifest, receipt and verification script are under
  `.local-sandbox/loading-performance-*` and
  `.local-sandbox/verify-loading-performance-live.mjs`.

## Price-only odds release (November 9, 2026)
- User selected the local odds lab's Price only and authorized production release.
  Deployment `dpl_5gvMTxRUDnasL89b5c6N5KicN3CZ` adds stored American odds directly
  below fighter records on Picks cards, retaining flags and omitting missing odds.
- Based on current production `dpl_HsaWwiKhPZVQbqnTxDLeDn1hMXXb`; four source
  files changed: Picks page query, Picks types, FightCard and FighterSide.
  Other application sources preserved; TypeScript generated tsconfig.tsbuildinfo.
- TypeScript, targeted ESLint (existing image warnings only), Vercel build and
  authenticated live check passed (26 prices immediately below records).
  Alias rechecked immediately before promotion. No database writes or commit/push.
  Local `/local/odds` experiments remain guarded and excluded from release.

## Leaderboard controls layout release (November 9, 2026)
- User authorized removal of the quarter navigation and moving Picks/Fantasy
  onto the This event / This season / All time row (stacked on mobile).
- Deployment `dpl_72VFWFPcMyEGrX2S48jtnkCcMspx` was promoted from current alias
  baseline `dpl_CFxy2uxj8TVM4yV8hHKRf2CnM5xp`. Only `app/leaderboard/page.tsx`
  changed; the other 143 production source files were hash-preserved.
- Hosted build and authenticated read-only checks for both modes and all three
  scopes passed before promotion; production alias rechecked before promotion.
  No database writes, migration, commit or push. Quarter labs remain local only.

## Community percentage and method cleanup (November 9, 2026)
- User approved production release after the guarded Compact demo preview.
- Deployment `dpl_8kuf8Z7MQMqQXinWPe6dXJShxhqM` rounds displayed corner percentages
  to whole numbers summing to 100, darkens method dividers to #b8c0cc and removes
  method pick-count badges. The underlying proportional bar remains precise.
- Based on current alias `dpl_7KfJRGZ8qb4B9ZE1inpWj54p35Ki`; only CommunityPicks
  and its CSS changed, with all other 142 source files hash-preserved. Hosted
  build and authenticated read-only checks passed before promotion; alias rechecked.
- No database writes, commit/push or local demo publication. Private receipts and
  verification scripts use `.local-sandbox/community-polish-*` naming.

## Light sidebar release (November 10, 2026)
- User selected the light text-only sidebar and authorized production release.
  Removed the redundant PLAY label. Desktop uses an inset white sidebar with
  compact links and blue active state; mobile uses bottom navigation.
- Deployment `dpl_E54xcxMkJFpEnBD2LYmg3fAMWr56` promoted from current production
  baseline `dpl_8kuf8Z7MQMqQXinWPe6dXJShxhqM` after rechecking the alias.
  Only Navbar and new SidebarLinks/sidebar.css application sources changed;
  142 other production source files hash-preserved (TypeScript cache regenerated).
- TypeScript, targeted ESLint (existing img warning), hosted build and signed-in
  read-only checks on all five main pages passed before promotion. Local design
  switcher/variants excluded. No database writes, migrations or Git commit/push.
- Private release source, manifest, receipt and verification scripts are under
  `.local-sandbox/sidebar-light-*` and `.local-sandbox/verify-sidebar-light.mjs`.

## Corner colours release (November 10, 2026)
- User approved red fighter A / blue fighter B in Everyone’s picks and pending
  winner borders, checkmarks and method/round selections. Result states preserved.
- Deployment `dpl_Ca1uXfwaiwT9ZybTFuAuvQt7weci` was promoted from current alias
  baseline `dpl_E54xcxMkJFpEnBD2LYmg3fAMWr56`. Only FightCard and community/finish
  picker CSS changed; 143 other production source files hash-preserved.
- TypeScript, targeted ESLint (existing image warning), hosted build and
  authenticated read-only checks passed before promotion. Alias rechecked.
- Guarded `/local/corner-colours` mock preview remains local. No database writes,
  migrations, provider calls or Git commit/push. Private receipts and checks are
  under `.local-sandbox/corner-colours-*`.

## Picks switch top-right release (November 10, 2026)
- User approved publishing only the Picks view switch position. Deployment
  `dpl_9SJfJoyY1aFXtxmut15F43CyXPxG` promoted from freshly verified baseline
  `dpl_Ca1uXfwaiwT9ZybTFuAuvQt7weci`, with alias rechecked before promotion.
- Only `components/picks/picks-view-switch.module.css` changed; 145 other
  production files hash-preserved. Toggle fixed at top-right (below mobile
  header), with heading clearance. Existing display, links and visibility gates
  preserved. Dummy demo and local mobile experiments excluded.
- TypeScript, hosted build and authenticated read-only checks of both views
  passed on the candidate. Private receipt/scripts: `.local-sandbox/toggle-right-*`
  and `.local-sandbox/verify-toggle-right.mjs`. No data writes or Git commit/push.

## Picks switch sidebar width (November 10, 2026)
- User approved live 220px switch width matching the desktop sidebar.
  Deployment `dpl_EFzpCz1f9tjfU1M1RDQhtNGjuFYY` promoted from freshly verified
  `dpl_149JxtPx2bjM2RTibCq5BrKaYkSF`. Rebased after concurrent production change;
  alias rechecked before promotion. Only switch stylesheet width changed
  320px -> 220px; 145 other production files hash-preserved.
- Hosted build and authenticated candidate checks of both Picks views passed.
  Existing top-right positioning, access and real picks preserved. No database
  writes or Git commit/push. Private receipts: `.local-sandbox/toggle-width-v2-*`.

## Mine / Others labels (November 10, 2026)
- User authorized live rename of Picks switch options to Mine and Others.
  Deployment `dpl_CxN1KfYVxEto9uLzJBwA7gJiRj7c` promoted from verified baseline
  `dpl_EFzpCz1f9tjfU1M1RDQhtNGjuFYY`, alias checked immediately before promotion.
- Only PicksViewSwitch labels changed; 145 other files hash-preserved. Width,
  position, links, access rules and real picks unchanged. TypeScript, targeted
  ESLint, hosted build and authenticated candidate checks passed.
- Private receipt/scripts under `.local-sandbox/toggle-labels-*`. No data writes,
  migrations or Git commit/push.

## Mobile Picks and navigation release (November 10, 2026)
- User approved publishing the mobile work. Deployment
  `dpl_ALtWEQF6GPo3BU1BqejkPzJXdUzW` promoted from freshly verified baseline
  `dpl_CxN1KfYVxEto9uLzJBwA7gJiRj7c`; alias rechecked immediately before promotion.
- Mobile Picks uses compact face crops, outward names with ellipsis, flags/records,
  inward champion C, plus accordion indicator and win-method bars only. Smaller
  finish/round controls, tighter spacing, back-to-top and non-overlapping docks.
- Mobile navigation has five custom icons; Admin remains desktop-only. Desktop
  instruction and production result colours were preserved, excluding unrelated
  local differences. Production switch labels/position retained.
- Eleven application files changed/added; unrelated baseline source hashes
  preserved. Local labs excluded. TypeScript, hosted build, responsive component
  fixtures (320–1280px) and authenticated read-only candidate checks passed.
- Private source/manifest/receipt/checks: `.local-sandbox/mobile-production-*`,
  `verify-mobile-production.mjs`, `verify-mobile-candidate.cjs`. No database writes,
  migrations or Git commit/push.

## Compact leaderboard release (November 10, 2026)
- User approved the compact leaderboard, removed personal summary and explanatory
  text, and requested live release. Deployment `dpl_5vekTU85sFvWRsdjqENJRY2cfPUp`
  promoted from freshly verified `dpl_ALtWEQF6GPo3BU1BqejkPzJXdUzW`.
- Only leaderboard page and new leaderboard.module.css changed; 147 unrelated
  production source files hash-preserved. Ranking/scoring backend unchanged.
- Hosted build, local TypeScript, targeted lint (existing img warning), scope tests
  and authenticated read-only checks for both games/all three scopes passed.
- Dummy players remain local-only via `?demo=1` in the sandbox, excluded from
  release source. No database writes, migration or Git commit/push.

## Fantasy status release (November 10, 2026)
- User approved publishing removal of Your event lineups and improved lineup save
  status. Deployment `dpl_DhPdTQmrmQorV7xZVChk7R3suQmy` promoted from freshly
  verified `dpl_5vekTU85sFvWRsdjqENJRY2cfPUp`, alias checked before promotion.
- Only Fantasy page, FantasyLineup and lineup CSS changed; 146 other production
  source files hash-preserved. Saved teams show a green check; incomplete and
  unsaved teams have progress and save actions. Existing team/scoring rules retained.
- TypeScript, targeted ESLint, hosted build and authenticated read-only candidate
  and production checks passed. No database writes, migration or Git commit/push.
- Private receipt/source/verification under `.local-sandbox/fantasy-status-*`.

## Picks scoring release (November 10, 2026)
- User authorized new Picks scoring and production release. Winner 50; winner
  and method 65; winner, method and round 75. Correct winner picks receive a
  flat +10 when winner pick share is strictly below 35%; maximum 85 per fight.
  Wrong winners score zero. Fantasy unchanged. Legacy rarityMultiplier field
  uses 1.2 as bonus eligibility marker and 1 otherwise; calculation adds a flat
  bonus rather than multiplying. No schema migration.
- Deployment `dpl_7i9TThYcqPsEhzCUkZFhbMkGe8YG` promoted from freshly verified
  `dpl_DhPdTQmrmQorV7xZVChk7R3suQmy`. Only scoring.ts and the two Picks history
  displays changed; other production source hashes preserved. Hosted build,
  local TypeScript/scoring boundaries and authenticated candidate route checks
  passed. No historical score recalculation, database writes or Git commit/push.
- Private source, baseline and receipt: `.local-sandbox/picks-scoring-*`.

## Fantasy mobile release (November 10, 2026)
- User approved publishing mobile Fantasy. Deployment
  `dpl_5oPsFxjNHzMXWhwrQWPUn2Efrybk` promoted from freshly verified baseline
  `dpl_Feehkz7QsJUqixGWaKswsUhNpT7v`; alias rechecked before promotion.
- Only lineup.module.css changed; 148 other source files hash-preserved.
  Mobile captain spans the top row, four slots use two columns, remove targets
  are 44px tall, picker search uses 16px text and dialog respects safe-area inset.
- Responsive fixtures passed at 320–1280px. Hosted build and authenticated
  candidate/production Fantasy and served CSS checks passed. No database writes,
  migrations or Git commit/push. Private artifacts: `.local-sandbox/fantasy-mobile-*`
  and `.local-sandbox/verify-fantasy-mobile*`.

## Fighter-card border width release (November 12, 2026)
- User authorized live release of the 1.5× selection/result card highlight width.
  Promoted `dpl_FLNHRHEqAX9iFYXroYLdwTB9Li6r` from freshly verified baseline
  `dpl_3AcZFHiRKcDweXGVyuaGrBdh5pKc`; alias rechecked before promotion.
- Only FightCard and mobile-picks CSS changed: highlight outset 6px to 9px,
  matching corner radii. All 148 unrelated production source files hash-preserved.
- Hosted build and authenticated read-only candidate/live markup and served CSS
  checks passed. No data writes or Git commit/push. Private artifacts use
  `.local-sandbox/card-border-*`, `verify-card-border.mjs`, `promote-card-border.mjs`.

## Fight-card spacing release (November 12, 2026)
- User authorized live spacing increase. Promoted `dpl_9WbvXYEdtV1sKpR3991RXNAgApLr`
  from verified `dpl_FLNHRHEqAX9iFYXroYLdwTB9Li6r`; alias checked before promotion.
- Only FightAccordion changed: card list spacing 20px to 32px; all 149 other
  production sources hash-preserved, including 9px highlight borders.
- Hosted build and authenticated read-only candidate/live markup/CSS checks passed.
  No database writes or Git commit/push. Private artifacts: `card-spacing-*`,
  `verify-card-spacing.mjs` and `promote-card-spacing.mjs` in `.local-sandbox/`.

## Community result colours release (November 16, 2026)
- User authorized production release. Promoted `dpl_C4nJZjoe6Wm7xMp3U5UV7v4vUPkd`
  from freshly verified `dpl_ihbz4n8Y5Ao5MMti9iKEpuP7Z7Wb`; alias rechecked before promotion.
- Only CommunityPicks and its CSS changed; 148 other source files hash-preserved.
  Settled winner percentages/bar are green, loser grey. Winner + method picks
  receive green backgrounds; matching non-decision round additionally earns gold.
  Pending corner colours remain. No scoring or database changes.
- TypeScript, targeted lint (existing img warning), hosted build and authenticated
  candidate/production markup and served CSS checks passed. No Git commit/push.
- Private release scripts/receipt use `.local-sandbox/result-colours-*`,
  `prepare-result-colours-release.mjs`, `promote-result-colours.mjs`, and
  `verify-result-colours.mjs`.

## Mine result grey release (November 17, 2026)
- User authorized production release of consistent #737373 wrong-result colours.
  Promoted dpl_AMJdxSCq14vrnemMxFERfpuNUgVg from freshly verified baseline
  dpl_C4nJZjoe6Wm7xMp3U5UV7v4vUPkd, with alias checked before promotion.
- Only FightCard, FinishPicker, finish-picker CSS and public/wrong.svg changed;
  all 146 unrelated source files hash-preserved. Wrong fighter picks have grey
  borders/icons and grey method/round fills/outlines even if the finish matches.
  Pending corner colours and correct winner green remain.
- TypeScript, targeted lint (existing image warning), hosted build and authenticated
  candidate/live served CSS/icon checks passed. No database writes or Git push.
- Private source, manifest, receipt and scripts: .local-sandbox/mine-result-grey-*
  and prepare/promote/verify-mine-result-grey*.mjs.

## Reviewed provider-only draft bouts (November 17, 2026)
- User authorized implementation and immediate live release. Deployment
  `dpl_9U54uFEYkciND13u8E6LfF8eTafE` promoted from freshly verified
  `dpl_AMJdxSCq14vrnemMxFERfpuNUgVg`, with the alias rechecked before promotion.
- Admin draft reviews now include **Add missing fights from UFCalendar**.
  An admin previews additional upcoming bouts, selects verified identities and
  corners, records a reason/source and explicitly confirms adding them to the
  unpublished draft. Fresh provider verification, revision checks and existing
  preparation/event locks fence the write. Duplicate bouts/fighters, ambiguous
  stored identities, saved entries and protected results block additions.
- Provider additions are audited in the preparation JSON and FighterAdminChange;
  no schema migration. Existing profiles are reused without overwriting data;
  new profiles and odds stay unknown. The existing fighter editor can enrich
  profiles, and both odds remain required before approval. Adding fights does
  not publish or enable sync. The tool does not support already published cards.
- Approval validates audited additions against the fresh provider, permits their
  absence from UFC and accepts a later matching UFC listing. Other official
  bouts, changed opponents/corners, UTC deadlines and cancellations retain their
  checks. Preserve `providerAdditions` through draft saves and final approval.
- Eight application files changed/added; 146 unrelated production source files
  hash-preserved. TypeScript, targeted ESLint, 29 mocked service fixtures, existing
  reviewed-card fixtures, hosted build and authenticated candidate HTTP/desktop/
  mobile checks passed. No live bout additions, provider calls, database writes,
  migration or Git commit/push were used to test or release the feature.
- Offline regression command: `node --import tsx scripts/verify-provider-bouts.mjs`.
  The local database container was unavailable; service fixtures model database
  transactions rather than running against PostgreSQL. Private source/manifest,
  promotion receipt and verification scripts use `.local-sandbox/provider-bouts-*`
  and `prepare/promote/verify-provider-bouts*.mjs`.

## Corner hover colours release (November 17, 2026)
- User authorized production release. Deployment `dpl_ESz6igE1rjaBd6R4ab8FoMFJ2Tcb`
  promoted from freshly verified `dpl_9U54uFEYkciND13u8E6LfF8eTafE`; alias checked before promotion.
- Only interactions.module.css and finish-picker.module.css changed; 152 other
  production source files hash-preserved. Left/red fighter hover and focus use red;
  method/round hover tint, text and shadow follow the selected corner colour.
- TypeScript, targeted lint (existing image warning), hosted build and authenticated
  candidate/live served CSS checks passed. No database writes or Git commit/push.
- Private manifest, source and receipt use `.local-sandbox/corner-hover-*`.


## Fight round limits release (November 17, 2026)
- User authorized completion and production release. Deployment
  `dpl_CreA77SV5LoHAmbaarsh6KUS8HJH` promoted from freshly verified
  `dpl_ESz6igE1rjaBd6R4ab8FoMFJ2Tcb`, preserving its two Picks CSS changes.
- Picks UI and submission API share limits: headliner (first active card order)
  and explicitly marked championship bouts allow five rounds; others three.
  This supersedes the earlier instruction to keep R1–R5 on every fight.
- Applied additive migration `20261117010000_fight_title` after a private backup
  was restored and every table checksum matched. Marked six existing bouts
  explicitly labelled Title Bout; excluded ufc-test. Existing fields, selections,
  results and scores unchanged. Official imports and fresh approval carry title
  status forward. Never infer championship status from fighter rankings.
- TypeScript, targeted lint, round/title parser fixtures, 29 provider-bout fixtures,
  hosted build and authenticated candidate/live served-code checks passed.
- Private source, backup, audit and release receipt: `.local-sandbox/rounds-*`.
  No Git commit or push. Recheck current alias before future releases.


## Round-row width release (November 17, 2026)
- Deployment `dpl_HiLSGGeDYpTn4p7pyLyvbskqdrbb` promoted from verified
  `dpl_CreA77SV5LoHAmbaarsh6KUS8HJH`. Only finish-picker.module.css changed.
- Round buttons use equal implicit grid columns so three rounds fill the width
  like method buttons; five rounds also fill evenly. Layout fixtures passed
  at 320, 390 and 1024px, hosted build passed, candidate/live served CSS verified.
- No database writes, Git commit or push. Private receipts: round-layout-*.

## Database compute reduction — November 19, 2026
- Incident: Neon screenshot showed exhausted 100 CU-hour allowance. Existing
  six-minute cron database checks and browser polling were identified as wake
  sources; no measured per-source attribution was available.
- `lib/cron-wake.ts` caches the earliest enabled non-test event due time in the
  persistent Next Data Cache, keyed hourly. Idle preparation checks run in the
  first six UTC minutes each hour; known due events retain the existing cadence.
  Admin sync/manual sync/approval and dispatched polls invalidate the schedule.
  Cache misses/eviction can still wake Postgres; this is not a hard quota.
- Fantasy refreshes only for unfinished closed events, every six minutes while
  visible; focus refresh remains. Result widget checks hourly outside live sync,
  at the upcoming start (within an hour), and every six minutes during live sync.
  Shared live-status cache is five minutes. Preserve auth and result protections.
- Source was assembled from fresh production dpl_HiLSGGeDYpTn4p7pyLyvbskqdrbb;
  six files modified, one helper added, 150 other production files hash-preserved.
  Private build/verification/promotion artifacts use `compute-idle-*`.
- Production deployed and alias verified: `dpl_DrtemkoJ28yvtdSx8pgy5rFG8Yoo`.
  Production-settings candidate passed authenticated Picks/Fantasy/live-status
  reads and unauthenticated cron rejection before promotion. No database writes,
  schema migration, Git commit/push or scheduler changes.

## Result sync reliability — November 23, 2026
- `lib/results-cron.ts` contains the injectable dispatcher used by the existing
  cron route. It logs credential-free request IDs and execution phases, falls
  back to a due-event query if the schedule cache fails, and returns HTTP 503 for
  worker/dispatch failures. Provider mapping warnings remain HTTP 200 and keep
  existing bounded retries. No new scheduler, provider cadence or database schema.
- `lib/sync-health.ts` identifies overdue runs (twenty minutes past next due),
  disabled/paused sync, missing schedules and expired eighteen-hour windows.
  It respects backoff/reconciliation and does not treat manually completed cards
  as proof of provider synchronization. Admin-only `/api/admin/sync-health` reads
  drive the visible panel once per minute for eligible events; this is an in-app
  warning, not an independent alert service.
- Offline validation: `node --import tsx scripts/verify-results-cron.ts`; no
  database or network access. Preserve the existing worker's manual ownership,
  deadline, lease, transactional scoring and test-event safeguards.
- Production deployment `dpl_GFvCZ7JmM6u6sjiXPTsnVrLzngjb` was promoted from
  freshly verified `dpl_DrtemkoJ28yvtdSx8pgy5rFG8Yoo` under the user's instruction
  to implement the proposed fix. Six application files changed/added; 154
  unrelated source hashes were preserved and hosted source verified. No local
  labs or private files were uploaded. Unified and isolated production builds,
  TypeScript, targeted lint and offline service fixtures passed. Authenticated
  candidate and final production admin/health reads and unauthorized cron/admin
  checks passed; final production alias was verified after promotion.
- The cron-job.org API-key request timed out without credentials. Scheduler
  configuration/history remains unverified and unrepaired; do not claim the
  original incident's root cause or end-to-end scheduler recovery is established.
  No authenticated production sync/provider requests, database writes, migration
  or Git commit/push were performed. Manual results remain protected.
- Private source manifest, promotion receipt and read-only verification scripts
  use `.local-sandbox/sync-reliability-*` and `verify-sync-reliability.mjs`.

## Import now — November 23, 2026
- User approved production release. Deployment `dpl_7prtveWkjgVsdEsFyMX4Fs8aynXb`
  promoted from verified `dpl_GFvCZ7JmM6u6sjiXPTsnVrLzngjb`; alias rechecked.
- Admin import queue has Import now, calling admin-only POST
  `/api/admin/preparations/run` and the existing preparation worker directly.
  Existing leases, retry limits, completion gates and draft preservation remain.
  It does not publish drafts or bypass approval.
- Three files changed/added; 159 unrelated production sources hash-preserved.
  TypeScript, targeted lint, hosted build and authenticated candidate/live admin
  reads plus unauthenticated POST rejection passed. No live import was triggered,
  no database writes/migration, and no Git commit/push. Private artifacts: import-now-*.

## Manual draft fight entry — November 23, 2026
- User authorized live release. Deployment `dpl_61jWgkHsCtCQ4QXNrgfK1svAy1q2`
  promoted from freshly verified `dpl_7prtveWkjgVsdEsFyMX4Fs8aynXb`; alias rechecked
  immediately before promotion and verified afterward.
- Draft review has **Add a fight manually**, with both fighter profiles, optional
  odds, title flag, required HTTPS supporting source/reason and identity review.
  Existing normalized-name profiles are reused without overwriting them. Additions
  are audited and use existing draft locks/revision and saved-entry protections.
- This is draft entry only: fresh official-card/provider approval checks remain.
  A manual addition absent from those sources does not bypass publication checks.
- Five application files changed/added; 160 unrelated production source hashes
  preserved. Hosted build and authenticated candidate form/access checks passed.
  No live fight additions, schema migrations, Git commits or pushes performed.
- Private release scripts, source, manifest and receipt use manual-bout-*.

## Admin layout redesign — November 23, 2026
- User authorized live release. Deployment `dpl_62dxPkYiviYPDvPbriN2sugj2uod`
  promoted from freshly verified `dpl_61jWgkHsCtCQ4QXNrgfK1svAy1q2`.
- Only admin page layout and new admin.module.css changed; 164 unrelated
  production source files hash-preserved. Event overview, section anchor links,
  responsive cards and reordered tools retain existing forms and permissions.
- TypeScript, targeted lint, hosted build and authenticated candidate/live admin
  checks passed; unauthenticated manual-bout POST remained forbidden.
- No database writes, migrations or Git commit/push. Private release source,
  manifest, scripts and receipt use `.local-sandbox/admin-redesign-*`.

## Sidebar results status removal — November 23, 2026
- User authorized production release. Deployment `dpl_5jJDtHfJciPmpmpCbq41wpnXTJvS`
  promoted from freshly verified `dpl_62dxPkYiviYPDvPbriN2sugj2uod`.
- Removed the visible results-feed status strip from LiveResultsRefresh; existing
  polling cadence and version-triggered refresh remain. Only that component changed;
  165 unrelated production sources hash-preserved. Build/TypeScript, targeted lint,
  authenticated candidate and live served-bundle checks passed. Alias verified.
- No database writes, migration, Git commit or push. Private artifacts: sidebar-strip-*.

## Manual fighter URL import — November 23, 2026
- User authorized production release. Deployment `dpl_EqQ4ze7FAYKSVd1zgAiv38ra6pPo`
  promoted from fresh alias `dpl_ADstniP2pifNUoM9pB241v9wVYPK`.
- Manual fight form imports UFC profile details on URL blur, including page name;
  preview permits URL-only input while retaining provided-name identity checks.
- Two files changed; 164 other production sources preserved. Hosted build,
  authenticated candidate/live admin reads and unauthorized addition checks passed.
  No database writes/migration or Git commit/push. Private artifacts: manual-profile-*.

## Mine/Others visual cleanup — November 23, 2026
- User authorized production release of the compact pill switch: light grey
  track, white active option, subtle shadow and reduced desktop width.
- Only components/picks/picks-view-switch.module.css changes. Routing, visibility
  and access rules remain intact. Release uses the current production source;
  concurrent admin releases were detected and preserved by rebuilding.
- Private manifests and receipts use .local-sandbox/clean-switch-*.
- Production build passed; final alias verified at
  dpl_89NoFeYqeHz3Mbiay7LSEp33WoGq. Preserved 165 other source files from
  dpl_EqQ4ze7FAYKSVd1zgAiv38ra6pPo. No database writes or Git commit/push.

## Partial draft mappings — November 23, 2026
- User authorized production release. Deployment dpl_EhnCpj5CG9rpPCw1eo2AUuMbksQH
  promoted from verified dpl_89NoFeYqeHz3Mbiay7LSEp33WoGq; alias rechecked.
- Draft approval permits blank provider mappings. Supplied mappings remain
  validated; odds, fresh official card, cancellations and deadline gates remain.
  Incomplete local/provider coverage publishes with sync disabled and no due time;
  completing mappings requires explicit sync enablement afterward.
- Four source files changed; 162 unrelated production files hash-preserved.
  Hosted build/TypeScript, targeted lint, schema fixtures and authenticated
  candidate/live admin reads passed. No draft published, database writes,
  migration or Git commit/push. Private artifacts: partial-mapping-*.

## Picks draft identity release — November 25, 2026
- User authorized live release. Promoted `dpl_5nbN34Z1PH2hEMF5NC4u4pjx4v5D`
  from freshly verified `dpl_EhnCpj5CG9rpPCw1eo2AUuMbksQH`; alias rechecked
  before promotion and verified afterward.
- Only Picks page and FightAccordion changed; 164 other production source files
  hash-preserved. Draft identity now includes user/event, ordered fight/corner/title
  identities and saved selections. Result-only refreshes preserve local drafts.
  Submission/finish handlers guard locked state; submission also guards incomplete
  and empty cards. Successful submission still refreshes authoritative server data.
- Local TypeScript, targeted lint, unified build and hosted production build passed.
  Authenticated candidate/live Picks route reads and anonymous login redirects passed.
  No interactive transition benchmarks or submission writes were performed.
- No database writes, migration or Git commit/push. Private release source,
  preparation/promotion/verification scripts and receipt use picks-state-*.

## Portrait delivery release — November 25, 2026
- User authorized live release. Deployment `dpl_HfG4ihMq5X6vactiVh8AqtSoLbTY`
  promoted from freshly verified `dpl_5nbN34Z1PH2hEMF5NC4u4pjx4v5D`;
  alias checked before promotion and verified afterward.
- Only FighterSide changed: one portrait instance with responsive CSS ordering,
  explicit flag dimensions, lazy loading and async decoding. Existing cropping,
  image sizes, optimizer allowlist and portrait loading policy retained.
- All 165 unrelated production source files hash-preserved. Hosted build and
  authenticated candidate/live Picks and served portrait-bundle checks passed.
  Visual viewport checks and network/LCP/CLS improvements were not measured.
- No database writes, schema changes or Git commit/push. Private release source,
  manifest, receipt and scripts use `.local-sandbox/images-delivery-*` and
  `prepare/promote/verify-images-delivery.mjs`.

## Leaderboard completed-scope caching — November 25, 2026
- User authorized live release. Deployment `dpl_G1yuWgqfGXTCBJJ6MUjsg4eBuVXz`
  promoted from freshly verified `dpl_HfG4ihMq5X6vactiVh8AqtSoLbTY`.
- Only `lib/leaderboards.ts` changed; 165 unrelated production source hashes
  preserved and all 166 hosted source hashes verified. Season/all-time rows use
  a 30-second shared cache tagged `leaderboards`, with normalized quarter keys
  and irrelevant event IDs omitted. Event rows remain uncached for new lineups.
- Existing result/profile/approval tag invalidations apply. Time revalidation
  can serve stale data while refreshing; 30 seconds is not a hard freshness SLA.
- TypeScript, targeted ESLint, mocked six-mode/scope cache checks and hosted build
  passed. Authenticated candidate and live reads covered both modes/all scopes.
  No provider calls, database writes, migration, Git commit or push. Local sandbox
  was unavailable, so no measured database performance gain is claimed.
- Private source, manifest, verification and promotion receipt use
  `.local-sandbox/leaderboard-cache-*`. Rollback: promote the verified baseline
  only after checking for newer releases that must be preserved.

## Compact saved finish summary — November 25, 2026
- User authorized live release of the local visual iteration; selection logic is
  deferred. Deployment `dpl_7UfDmd3Aj6zUnrQXWubVbVUY5Foe` promoted from freshly
  verified `dpl_G1yuWgqfGXTCBJJ6MUjsg4eBuVXz`; alias checked before/after promotion.
- Four Picks files changed: FightCard, FightAccordion, FinishPicker and its CSS.
  Locked picks show static centred method · round text on the selected side,
  one-third card width, 36px height, 11px/600 text, 8px outside inset and reduced
  fighter gap. Card radii are 1rem/mobile and 1.25rem/desktop; highlight and summary
  rounding follow. Existing production colours and editable controls retained.
- Preserved 162 unrelated production source files, including authentication.
  Local auth.ts demo bypass was excluded. TypeScript, targeted lint (existing img
  warning), hosted build and candidate/live authenticated route and served CSS/JS
  checks passed; anonymous routes retain login protection. No database writes,
  migration or Git commit/push. Private release artifacts use compact-finish-*.

## Others picks polish — November 25, 2026
- User authorized live release. Deployment `dpl_5YXCHtp9xnkfD45ASaRT7sGTAzD1`
  promoted from freshly verified `dpl_7UfDmd3Aj6zUnrQXWubVbVUY5Foe`;
  alias checked before promotion and verified afterward.
- Only CommunityPicks and its CSS changed: counts above percentages, tighter share
  bar spacing, lighter centre-peaking gradient dividers, static user picks without
  click details/hover highlights, small +10 if won rarity tag below 35%, SUB/DEC.
  Show more, access rules and scoring remain. Preserved 164 unrelated sources;
  all 166 hosted source hashes verified. TypeScript, targeted lint (existing image
  warning), hosted build and authenticated candidate/live bundle/CSS/access reads
  passed. No database writes, migrations or Git commit/push. Private artifacts:
  `.local-sandbox/others-cleanup-*` and prepare/promote/verify-others-cleanup scripts.

## Local SVG flags — November 25, 2026
- User authorized live release. Deployment `dpl_suePMZn9uH4vgFZfQoENtJw6u3wm`
  promoted from freshly verified `dpl_5YXCHtp9xnkfD45ASaRT7sGTAzD1`;
  alias checked before and after promotion.
- FighterSide maps known UFC/FlagCDN flag URLs through `lib/country-flags.ts`
  to 227 local `public/flags/` SVGs, including az.svg. Display preserves 4:3
  proportions (24x18 mobile, 28x21 desktop). Missing assets retain existing URLs.
  New flag assets must also be added to the helper's available-code set.
- Preserved 165 unrelated production sources; all 394 hosted source hashes verified.
  TypeScript, targeted lint (existing img warning), mapping fixtures and hosted
  build passed. Candidate/live authenticated Picks rendering, AZ/RU/US SVG assets
  and anonymous access protection verified. No database writes, migration or Git
  commit/push. Private release artifacts use `.local-sandbox/local-flags-*`
  and prepare/promote/verify-local-flags scripts.

## Country flag fallback — November 25, 2026
- User authorized live release. Deployment `dpl_U7UWmrbyoaHNZbnt3VEAZLYExKsS`
  promoted from freshly verified `dpl_t78gTpWkPWvjwvkCikbaWfwU4gjA`.
- Only FighterSide and country-flags changed; 392 unrelated hosted source files
  preserved. Empty flag URLs resolve country names/codes and aliases to available
  local SVG assets. Unknown/unavailable flags remain hidden; existing URLs retain
  precedence. Luke Riley's England fallback verified on candidate/live Picks.
- Hosted build, TypeScript, targeted lint (existing img warning), fallback fixtures,
  authenticated Picks/assets and anonymous protection checks passed. No database
  writes, migration or Git commit/push. Private artifacts use flag-fallback-*.

## Stats centering and weight-class size — November 25, 2026
- User authorized live release. Deployment `dpl_AfngTwcZkaTZLEYJKSyhiecH8tio`
  promoted from freshly checked `dpl_3Y6RbDk8WEvhddkDKRcMdp2hFWpV`.
- Only FightCard and mobile-picks CSS changed: centered stats labels/values and
  weight-class text 10px mobile / 12px desktop. Stats font size/weight retained.
- Preserved 392 unrelated sources; all 394 uploaded hashes verified. Hosted build,
  TypeScript, targeted lint (existing image warning), authenticated candidate/live
  Picks and anonymous protection checks passed. No database writes or Git push.
- Private artifacts use `.local-sandbox/stats-weightclass-*`.

## Collapsible sidebar and loading shapes — November 25, 2026
- User authorized live release. Deployment `dpl_5AMj3P28nxH2VCoxWuBPfGnt7PyH`
  promoted from freshly checked `dpl_AfngTwcZkaTZLEYJKSyhiecH8tio`; alias verified.
- Sidebar has compact icons, neutral active states, collapsible rail, Picks flyout,
  equal account/logout heights, icon logout and expand control replacing the logo
  when collapsed. Loading skeleton matches sidebar and rounded fighter cards.
- Four existing sources changed plus loading.module.css; 390 unrelated production
  sources preserved. All 395 hosted hashes verified. TypeScript, targeted lint
  (existing image warning), hosted build and authenticated candidate route checks
  passed. No database writes, migrations or Git commit/push.
- Private source, baseline, receipt and scripts use sidebar-shapes-*.

## Leaderboard slim table — November 25, 2026
- User authorized live release. Deployment `dpl_ANR82ZcY1nZLgZ7u896P4pRK44d9`
  promoted from freshly verified `dpl_5AMj3P28nxH2VCoxWuBPfGnt7PyH`.
- Only leaderboard page/CSS changed; 393 unrelated production files preserved.
  Compact neutral table, no heading/usernames, shorter rows, 820px table inside
  868px section, period controls left/game right, no closing line, best accuracy
  green semibold (including ties). Local demo fixtures excluded from release.
- TypeScript, hosted build, authenticated six mode/scope checks and anonymous
  login protection passed on candidate. No database writes or Git commit/push.
- Private release artifacts use `.local-sandbox/leaderboard-slim-*`.

## Open-event manual bout addition — December 1, 2026
- User authorized live release. Verified deployment `dpl_DcXfcmMrrAtV384oBqFN7dJtChUQ`
  replaces baseline `dpl_ANR82ZcY1nZLgZ7u896P4pRK44d9`.
- Three sources changed: admin page, ManualBoutAddition and add-manual-bout.
  Active OPEN non-test events accept audited manual bouts before lockAt/startsAt.
  Event row locking and duplicate-fighter checks protect concurrent additions.
  Existing picks, teams, deadlines and sync settings are untouched. Review new
  provider mappings separately; no automatic enablement or fabricated odds.
- Preserved 392 unrelated sources; all 395 hosted source hashes and live alias
  verified. Local TypeScript/lint, hosted builds, authenticated candidate/live
  admin form and anonymous API rejection checks passed. No write-mode database
  tests, migration or Git commit/push. Private artifacts use open-bout-*.

## Manual bout draft/open routing fix — December 1, 2026
- User authorized deployment. Production alias/source verified as
  `dpl_HSNiGPqCUBDdF2kKmNQKbGrpo9oE`; all 395 source hashes matched.
- Two sources changed: add-manual-bout resolves a preparation's actual event
  before choosing guarded draft review or additive OPEN-event editing;
  ManualBoutAddition explains missing fields and the minimum reason length.
- Existing missing-fight submission flow preserves saved predictions and permits
  only unpicked bouts before lockAt. Preserved 393 unrelated production sources.
- TypeScript, targeted lint, hosted builds and authenticated candidate/live admin
  checks passed. Anonymous writes rejected. No database writes/migration or Git
  commit/push. Private artifacts use `.local-sandbox/manual-bout-fix-*`.

## Dark mode release — December 1, 2026
- User authorized the complete dark-mode release, including darker blue/red/grey.
  Live alias and all 397 hosted source hashes verified for
  `dpl_H2etSKVsAq13uFmBWDB8XHs4Am6S`, based on current production
  `dpl_HSNiGPqCUBDdF2kKmNQKbGrpo9oE`. Vercel promotion rebuilt the preview
  as a new production deployment; preview was `dpl_9TKUX5FddFcrWJLemyihx4SvCwWg`.
- ThemeToggle/Radix Switch, persisted/system theme initialization, sidebar controls,
  dark global/component surfaces and text, and darker community accents released.
  Preserved 377 unrelated hosted files; 18 existing files changed (including lockfile
  and generated TypeScript cache), two components added. Local labs excluded.
- TypeScript, targeted lint and hosted builds passed. Authenticated route markup,
  served dark CSS and anonymous Picks protection checked on preview and live.
  No database writes, migrations or Git commit/push. Private release artifacts use
  `.local-sandbox/dark-mode-*` and prepare/patch/promote/verify-dark-mode scripts.

## Darker page background — December 1, 2026
- User clarified the background update belongs on live. Production deployment
  `dpl_CChNpQun9tS4zfKELztxdG2q8V3T` changes only globals.css: dark page
  background #060606 → #030303. Cards unchanged; 396 other sources preserved.
- Based on verified `dpl_H2etSKVsAq13uFmBWDB8XHs4Am6S`. Hosted build,
  live source hashes, authenticated theme markup/CSS and anonymous protection
  verified. Private artifacts: `.local-sandbox/darker-background-*`.

## Cancelled fights excluded from accuracy — December 1, 2026
- User authorized deployment. Live alias and all 397 hosted source hashes verified
  for `dpl_2xPatFaUhQZz6vjeYhUY4byfB6yK`, based on freshly verified production
  `dpl_CChNpQun9tS4zfKELztxdG2q8V3T`. Preview was
  `dpl_J2tJwAYEdhZNYiofAefKVATferwj`; promotion rebuilt for production.
- Five files changed: lib/leaderboards, lib/results, My picks, public user picks,
  test-event leaderboard. CANCELLED choices excluded from percentage denominators;
  historical Picks leaderboard totals derive from current choices/results without
  backfill. Fantasy accuracy excludes cancelled slots. Points/selections unchanged.
- Preserved 392 unrelated production sources. TypeScript, targeted lint (existing
  image warnings), mocked transactional scoring cases, hosted builds, authenticated
  candidate/live route checks and anonymous protection passed. No database writes,
  migrations, Git commit or push. Private artifacts use cancelled-accuracy-*.
