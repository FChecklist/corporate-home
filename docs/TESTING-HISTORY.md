# Testing history: corporate-home (home.corporatetambola.com)

Last updated 17 Dec 2026.

Product: P05 Games (the one page that lists all Corporate Games products). Repository `FChecklist/corporate-home`. Default branch `home-bar-qa`. Live site: `home.corporatetambola.com` (registry live checks).

This file is a record only. It does not change any code, test or release. It was written from the sources listed in section 1 and no test suite was run to produce it.

## 1. Scope and sources

- **Window:** 18 Oct 2026 to 17 Dec 2026. GitHub run dates are UTC dates, as in the master collation.
- **Master note (source of truth for this window):** https://github.com/FChecklist/ops-register/blob/docs/testing-60-days-2026-12-17/portfolio/TESTING-COMMON-2026-12-17.md (registry pull request FChecklist/ops-register#286, not merged). Sections used here: 6 (P05 Games), 15 (known failures), 19 (owner steps), 20 (gaps).
- **Registry rows:** `tests.csv` in the ops register, cited as "registry row N" (CSV line N). Where a row cites a file that was not opened for this record (for example `side-session notes p05-home-266-reports-7e873b1.md`), that is said in the row.
- **CI source:** per-repository run data collated 17 Dec 2026 from `gh run list`.
- **Repository's own test commands:** `package.json` scripts and README, listed in section 7. Not run for this record.

## 2. Dated table of test and check runs

Layers: unit, integration, e2e, browser/UI, API, security, performance, independent audit, live smoke check. The registry records the layers below for this repository. Unit, e2e, security and performance runs are listed as "none recorded" in section 6.

| Date | Layer | What | Count or result | Commit | Source |
|---|---|---|---|---|---|
| 2026-12-05 | live smoke check (after deploy) | version 2.6.3 (`version.json`); `/`, `/pricing`, `/privacy`, `/games`, `/terms` return 200 with the 139 mark; no "not open yet" text; Lucky Draw named; apex redirects 308 to home | PASS. 6 checks | bbdc210 | registry row 31 (`NOW.md` 10:40, not opened here) |
| 2026-12-12 | CI (required job, run 48945971297) and light tests on the release head | required CI job success. Light tests: terms-2-3-sentence 4 of 4; refund-words 6 of 6. Independent audit A (changed lines) PASS; audit B PASS | PASS for the required job and the listed light tests. Known reds are in section 5 | 7e873b1 | registry row 72 (`projects/P05/` and `side-session-notes/p05-home-266-reports-7e873b1.md`, not opened here); https://github.com/FChecklist/corporate-home/actions/runs/48945971297 |
| 2026-12-12 | CI evidence (P05 Games step 76) | typecheck and build jobs (run 48945971297) | success (jobs) | 7e873b1 | registry row 86 (`projects/P05/GROUP_C_EVIDENCE.md`, not opened here) |
| 2026-11-20 | CI (`home-smoke`, run 44746124561) | home smoke workflow, branch claude/inspiring-rubin-ab78bs | success (latest in window). Test counts not recorded | 3333c8b3af27110f572012457c90febef8576599 | https://github.com/FChecklist/corporate-home/actions/runs/44746124561 (repository run data) |

Notes on this table:

- Registry row 72 is recorded as a 12 Dec 2026 release-head check (home 2.6.6). The independent audits named in that row are not in the master note's audit table (section 16), so their verdicts are as the registry row records them.
- The 12 Dec CI run in row 72 is on a different commit (7e873b1) from the latest CI run in window (079d6eedc, section 4). Both are recorded as the sources give them.

## 3. CI runs per workflow in window

Source: repository run data collated 17 Dec 2026. Counts are GitHub Actions runs, not test cases.

| Workflow | In window | Success | Failure | Cancelled or skipped | Oldest to newest (UTC) |
|---|---|---|---|---|---|
| CI | 85 | 18 | 37 | 30 | 2026-11-20 to 2026-12-12 |
| home-smoke | 8 | 2 | 6 | 0 | 2026-11-20 to 2026-11-20 |
| **Total** | **93** | **20** | **43** | **30** | |

The master note section 6 gives the `CI` figures (18 success, 37 failure, 30 cancelled).

## 4. Latest run per workflow

| Workflow | Date (UTC) | Commit | Branch | Result | Run URL |
|---|---|---|---|---|---|
| CI | 2026-12-12 17:21 | 079d6eedc273229023d7f82f4ad975bb7ecbcfc6 | docs/usb-registers-home | failure | https://github.com/FChecklist/corporate-home/actions/runs/49003221581 |
| home-smoke | 2026-11-20 13:38 | 3333c8b3af27110f572012457c90febef8576599 | claude/inspiring-rubin-ab78bs | success | https://github.com/FChecklist/corporate-home/actions/runs/44746124561 |

The latest `CI` run failed at three steps: "outside links answer (information only)" (runs `node tests/live-links.mjs`), "break it, part 5/6", and "break it and see red" (the summary step reports that every part must have succeeded).

The default branch `home-bar-qa` is at commit d00fb37d8 (merge of PR 24, 12 Dec 2026 20:47 IST). Its CI result is not in the collation, so it is `unverified` here.

## 5. Known failures and flaky results

**Owner-named failures (master note section 15):** none name this repository.

**Recurring red runs in window (not named by the owner):**

- `CI`: 37 of 85 runs failed in window, and 30 were cancelled. The latest run is the 12 Dec 2026 failure in section 4.
- `home-smoke`: 6 of 8 runs failed in window. The latest run is a success.

**Known reds recorded by the registry (row 72, 12 Dec 2026):**

- "outside links" (run `node tests/live-links.mjs`): fails with 403 from CI. Recorded as pre-existing.
- "break it and see red" and "break it, part 5/6": recorded as pre-existing reds. The row also says test T21 stays green. The registry does not say which other parts of the "break it" group were run.

**Flaky results recorded in the registry:** none for this repository.

## 6. Gaps and open owner steps

**Never tested or not recorded in the registry:**

- Unit-level test counts for each test file: not recorded. The `test` script (section 7) has no recorded count.
- End-to-end and browser/UI runs beyond the live checks: none recorded in window.
- Security: no SAST, DAST or penetration test is recorded for any product (master note section 20).
- Performance: none recorded for this repository.
- Real-device phone test: none recorded (master note sections 6 and 20).
- Live links: the outside-links check fails from CI (403, section 5). Whether the live site links were checked from a laptop run is not recorded.

**Owner items still open (master note sections 19 and 20):**

- None is named for this repository in section 19.
- M2 to M7 (legal wording, payee sentence, retention periods, per-product pricing, payee rule and go-live per product) are open in section 19. The note does not map them to a repository, so whether they cover this site is `unverified`.

**Source problem:** `README.md` says the Cloudflare Pages deploy is "not done yet". The registry records live checks of `home.corporatetambola.com` on 5 and 12 Dec 2026 (rows 31 and 72). Which statement is current is `unverified`.

## 7. How to run each suite

These are the scripts in `package.json` and the commands in `README.md`. They are listed here only and were not run for this record. The build step writes `dist/`.

| Purpose | Command (from repository root) |
|---|---|
| Full test suite (script `test`) | `node tools/build.mjs && node tests/run.mjs && node tests/visible-games.mjs && node tests/apex-redirect.mjs && node tests/language.mjs && node tests/refund-words.mjs` |
| Link checks (script `links`) | `node tools/build.mjs && node tests/run.mjs --only T01,T02` |
| Falsification (script `falsify`) | `node tests/falsify.mjs && node tests/language.mjs --falsify` |
| Live link check (README) | `node tests/run.mjs --live` |
| Type check (script `typecheck`) | `tsc -p tsconfig.json && tsc -p tsconfig.tools.json` |
| Contrast check (script `contrast`) | `node tools/contrast-pairs.mjs` |
| Build only (script `build`) | `node tools/build.mjs` |
| Local server for a manual look (script `serve`) | `node tests/serve.mjs` (README uses port 8788) |
| One-at-a-time run on the laptop (README and script `test:laptop`) | `node C:/ct/test-sites/console/tools/heavy-run.mjs -- node tests/run.mjs` |

The README says the Playwright and axe-core tools are read from two laptop folders named in `tests/lib.mjs`. That is a laptop setup, not part of the repository.

## 8. Master note

Full collation for all products, including this repository: https://github.com/FChecklist/ops-register/blob/docs/testing-60-days-2026-12-17/portfolio/TESTING-COMMON-2026-12-17.md
