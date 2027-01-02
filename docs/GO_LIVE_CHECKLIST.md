# Corporate Home (home.corporatetambola.com) GO-LIVE CHECKLIST (REG-S1381 evidence pass, 31 Dec 2026)

Rule: a row is ticked only with evidence named here. Nothing in this file is a pass that was not seen.
Legend: `[x]` proven by the named check on the exact head stated; `[~]` partly proven (scope stated); `[ ]` NOT CHECKED or NOT DONE (reason given); `[-]` not applicable (reason given).

## Status on 31 Dec 2026 (read this first)
- Checked: git HEAD 7bf920e on home-bar-qa (the default branch); CI run 52897543185 (push) succeeded on that head; public pages checked over HTTP on 31 Dec 2026.
- Not checked: walkthroughs on the live site, signed-in flows, deployment records, the register.
- Known conflict: README says live is 2.6.20 (commit ceea686); the live version.json says 2.6.26 (commit 6bdb772). The README is stale and is not edited here.
- CI on 7bf920e: the job named 'outside links answer (information only)' failed; the run as a whole succeeded. Not investigated here.
- Rows A-N follow the games' master go-live checklist (corporate-bingo/docs/GO_LIVE_CHECKLIST.md). Rows are kept here even when they do not apply, so each has a reason.

## A. Identity and lists
- [-] A1 Employee ID cleaner: NFKC, uppercase, A-Z 0-9 only, 30-character cap, empty refused in plain words
  - not applicable: no ID or list entry on this site; its README says Sign in and Start only link to the one console
- [-] A2 ID cleaner used on every path that takes an ID
  - not applicable: no ID or list entry on this site; its README says Sign in and Start only link to the one console
- [-] A3 Email cleaner: NFKC, trim, inner spaces removed, lowercase; ID cleaner never applied to an email
  - not applicable: no ID or list entry on this site; its README says Sign in and Start only link to the one console
- [-] A4 Duplicates that appear only after cleaning are flagged, never silently dropped
  - not applicable: no ID or list entry on this site; its README says Sign in and Start only link to the one console
- [-] A5 Hint text on screen: 'The system will read this as ...'
  - not applicable: no ID or list entry on this site; its README says Sign in and Start only link to the one console
- [-] A6 Games created before the deploy instant keep their old behaviour
  - not applicable: no ID or list entry on this site; its README says Sign in and Start only link to the one console
- [-] A7 Criterion choice: Employee ID or Email ID (one criterion per game)
  - not applicable: no ID or list entry on this site; its README says Sign in and Start only link to the one console
- [-] A8 Test addresses only demoN@demo-test.invalid; test games tagged TEST-RUN
  - not applicable: no ID or list entry on this site; its README says Sign in and Start only link to the one console

## B. Organizer
- [-] B1 Step 1: date and time, occasion, time zone, how the game starts, who calls the numbers
  - not applicable: no organizer steps on this site; the organizer flow is in the console and game repos
- [-] B2 Step 2: audience, validation, criterion, list upload or paste, optional list check
  - not applicable: no organizer steps on this site; the organizer flow is in the console and game repos
- [-] B3 Step 3: tickets, prizes, win counts and per-game prize rules
  - not applicable: no organizer steps on this site; the organizer flow is in the console and game repos
- [-] B4 Step 4: brand and breaks (logo, breaks, public link)
  - not applicable: no organizer steps on this site; the organizer flow is in the console and game repos
- [-] B5 Step 5: check and publish with warning and read-back; role emails; payment; rehearsals
  - not applicable: no organizer steps on this site; the organizer flow is in the console and game repos
- [-] B6 Game dashboard: Game ID, status pills with plain banners, share card, ready check, payment, prizes
  - not applicable: no organizer steps on this site; the organizer flow is in the console and game repos
- [-] B7 Links back to previous screens, remembered per browser
  - not applicable: no organizer steps on this site; the organizer flow is in the console and game repos
- [-] B8 Games opened in the new console behave (drafts resume, live games keep the old console)
  - not applicable: no organizer steps on this site; the organizer flow is in the console and game repos

## C. Roles
- [-] C1 Host: sign-in, same game link, limit, can change like the organizer
  - not applicable: no role screens on this site; roles are set in the console and the games
- [-] C2 Co-host: sign-in, limit set by organizer or Host, invites, admits only own people, no payment
  - not applicable: no role screens on this site; roles are set in the console and the games
- [-] C3 Family Passes: host card, member needs no ID or passcode, approval, 15-minute cutoff
  - not applicable: no role screens on this site; roles are set in the console and the games
- [-] C4 Every role screen says who approves whom; role chips
  - not applicable: no role screens on this site; roles are set in the console and the games
- [-] C5 Authorization: nobody approves themselves; approver cannot act on another game; negative tests
  - not applicable: no role screens on this site; roles are set in the console and the games

## D. Join and approvals
- [-] D1 Listed ID or email join: no extra information asked
  - not applicable: no join or approval screens on this site
- [-] D2 Open join: name, mobile, email, referral ID, cap; a duplicate returns the same ticket
  - not applicable: no join or approval screens on this site
- [-] D3 Not on list: approval by role; first decision wins; 30-minute limit; polite decline; re-ask
  - not applicable: no join or approval screens on this site
- [-] D4 Consent (version safe, stale page asks to reload), check-in, rehearsal join
  - not applicable: no join or approval screens on this site

## E. Before the game (participant)
- [-] E1 Landing, not-listed, waiting, ticket before start, family waiting, rehearsal, reconnect
  - not applicable: no participant screens before a game on this site

## F. During the game
- [-] F1 Timer cadence, no repeats, same numbers on every device, last numbers, 'X of 90 called'
  - not applicable: no live game play on this site
- [-] F2 Crossing numbers, Ticket A/B switch, Retro and Modern look, phone, tablet and laptop
  - not applicable: no live game play on this site
- [-] F3 Claims: claim, bogey question, checking, correct, wrong, late, simultaneous claims, auto pause and resume
  - not applicable: no live game play on this site
- [-] F4 Super Bumper and Super Ticket; game ends when all prizes are claimed
  - not applicable: no live game play on this site

## G. After the game
- [-] G1 Thank-you page (share), you won, game completed, 30-minute message, completed report email, delete
  - not applicable: no after-game pages on this site

## H. Messages and language
- [~] H1 Plain English; 'the system' not 'we'; 'close group' never 'private'; guide entry for every refusal; no raw error codes
  - evidence (partly): CI job 'typecheck, build, link check, tests' succeeded on 7bf920e (run 52897543185); its steps include tests/refund-words.mjs and tests/legal-document-2026-12-24.mjs. A read of every page for plain English, 'the system' wording and error codes: NOT CHECKED.

## I. Look and feel
- [~] I1 Same look as the approved mock; brand header and footer; version and release date/time (IST) on every page
  - evidence (partly): The footer carries the version marker (index.html); CI on 7bf920e ran tests/live-version-line.mjs. Same look as the approved mock: NOT CHECKED. Live stamp is 2.6.26 at commit 6bdb772, which is not the current head.
- [ ] I2 Side-by-side comparison against the mock for every screen; gap report
  - NOT CHECKED: A side-by-side comparison with the approved mock was not made in this check.

## J. Payment and data
- [ ] J1 Payee and payment rules; TEST games take no live payment; pay-later link works
  - NOT CHECKED: The repo mentions the payment provider in 25 files (pricing and help pages among them). Payee wording and TEST-game rules were not checked.
- [~] J2 Personal data erased within 24 h; game log kept 365 days; consent, privacy, terms and DPA pages truthful
  - evidence (partly): CI on 7bf920e ran tests/legal-document-2026-12-24.mjs and it passed. Whether the privacy and terms text matches the real data flow was not checked.

## K. Tests (every release)
- [x] K1 Unit, logic, wire and smoke tests
  - evidence: CI job 'typecheck, build, link check, tests' succeeded on the head 7bf920e (run 52897543185); npm test is one of its steps.
- [~] K2 Regression of all earlier features
  - evidence (partly): The same CI job runs the npm test suite on 7bf920e. Coverage of earlier features was not reviewed.
- [-] K3 Streamed scenario matrix of at least 1,000,000 distinct scenarios
  - not applicable: no game play on a static site; the scenario matrix is a game-play row
- [~] K4 One deliberate break per new rule (red, then green)
  - evidence (partly): CI jobs 'break it and see red' and 'break it, part 1/6' to '6/6' succeeded on 7bf920e. What each break covers was not read.
- [ ] K5 Full suites on the cloud (results branch read)
  - NOT CHECKED: No cloud suite run is recorded for this head.
- [x] K6 Typecheck: 0 errors
  - evidence: CI step 'npm run typecheck' is inside the job that succeeded on 7bf920e (run 52897543185).
- [ ] K7 One-browser check at 360, 768 and 1280 px, light and dark
  - NOT CHECKED: No 360/768/1280 light and dark browser check was found as a named CI step; not run here.
- [ ] K8 Skeptic audit with no open confirmed problem
  - NOT CHECKED: Skeptic audit not run in this check.
- [-] K9 Live-game gate: 0 live games and no campaign window
  - not applicable: no live game runs from this site
- [ ] K10 Deploy with rollback id noted
  - NOT DONE: HEAD 7bf920e is not live (live stamp 6bdb772). No deploy or rollback id is recorded in this repo.
- [~] K11 Live smoke test on the real site
  - evidence (partly): HTTP check on 31 Dec 2026: / 200, /robots.txt 200, /sitemap.xml 200. /privacy.html and /terms.html returned 308 (redirect not followed, content not read).
- [~] K12 version.json equals the deployed commit
  - evidence (partly): Live version.json: version 2.6.26, commit 6bdb772 (present in repo history). The README says live is 2.6.20 at ceea686, which is stale. Head 7bf920e is not live.
- [ ] K13 Register row and checklist updated
  - NOT CHECKED: Register rows in ops-register were not checked from this repo.

## L. Master console
- [-] L1 Same look as the games; games bar; per-game rows from the game configuration
  - not applicable: master console rows belong to corporate-console
- [-] L2 Sign-in: code valid 30 minutes; stays signed in until sign-out; case-insensitive email
  - not applicable: master console rows belong to corporate-console
- [-] L3 'Data deletion' claim true per game, or softened; Lucky Draw 'coming soon' until built
  - not applicable: master console rows belong to corporate-console
- [-] L4 Billing per game; bridge to games only after keys are set (owner step)
  - not applicable: master console rows belong to corporate-console

## M. Campaign (Tambola, then each game)
- [-] M1 Layer A: 1,000 games x 10 players
  - not applicable: no campaign runs on this site; campaign rows belong to the game repos
- [-] M2 Layer B: 100 use cases in local Chromium
  - not applicable: no campaign runs on this site; campaign rows belong to the game repos
- [-] M3 Layer C: 25 cases on the real site, then cleanup of TEST-RUN games
  - not applicable: no campaign runs on this site; campaign rows belong to the game repos

## N. Lucky Draw
- [-] N1 Lucky Draw: own site, rules, lifecycle, payment, roles, claims, prizes, console row, and all of A-K
  - not applicable: Lucky Draw rows belong to corporate-luckydraw

