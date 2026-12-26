# home.corporatetambola.com

The one page that shows all Corporate Games products. Plain HTML, CSS and a little JavaScript. One small build step (`tools/build.mjs`, plain Node, no packages) copies the site to `dist/` and writes `version.json`. No framework, no outside request, no cookie unless the visitor says yes (cookie choice, `consent.js`). Design brief and the list of every claim with its source: `C:\ct\test-sites\docs-games\HOME_SITE_DESIGN.md`.

Current version: 2.6.11 (26 Dec 2026, not deployed: legal links open the one document at /terms). Live: 2.6.10 (commit `5b5d556`, read from /version.json on 26 Dec 2026). 2.6.10 (25 Dec 2026, version number only; PR #33 and PR #34 both used 2.6.9). Before it, 2.6.9 (24 Dec 2026, not deployed: /terms is the ONE legal document for every Corporate Games site, with its nine parts at stable addresses, and the old legal addresses answer 301 to their part, work order WO-06; plain checks: `node tests/legal-document-2026-12-24.mjs`). Before it, 2.6.8 (23 Dec 2026, not deployed: the owner's one refund sentence on /terms, the mobile only on the contact page; stacked on 2.6.7: games bar v6, fairness line, reading links, the mark never translated; live is 2.6.6; see version.json and CHANGELOG.md). Plain checks for the 23 Dec 2026 audit rows: `node tests/audit-fails-2026-12-23.mjs`.

## Files
- `index.html`, `games.html`, `how-it-works.html`, `for-hr.html`, `pricing.html`, `privacy.html`, `contact.html`, `404.html`, `offline.html`
- `site.css` (one stylesheet; two looks, Retro and Modern, each light and dark, as token sets at the top; phone design below 900 px with a tablet layer at 600-899 px, laptop design from 900 px), `theme.js` (runs first: look and light/dark), `site.js` (menu, light/dark button, look button, offline copy), `consent.js` (cookie choice), `gate.js` (Sign in / Start links to the one console), `version.json` (hand-kept version and what's new; `changes.html` is filled from it), `gamesbar.js/css` (the shared Corporate Games bar: never edit here, copy from the canonical folder), `sw.js` (offline copy)
- `fonts/` Fraunces and Inter, the same files the other Corporate sites carry
- `_headers` (strict content policy, same file Cloudflare Pages reads), `robots.txt`, `sitemap.xml`, `favicon.svg`, `site.webmanifest`, `og-image.svg/png`, icons (`tools/make-assets.mjs` redraws the PNGs)

The pages are written by hand; to change the top bar or the footer, change it in every page (the footer carries `<!--ver-->...<!--/ver-->`, which the build fills with the version).

## Build
```
node tools/build.mjs        # writes dist/ (pages, assets, version.json)
node tools/contrast-pairs.mjs   # text contrast of every look x light/dark, from site.css
```

## Language system (version 2.4.0, off by default)
`i18n.js`, `i18n.css`, `lang/en.json` and `functions/lang-country.js` are a small module meant to be copied unchanged to other Corporate Games sites: a language dropdown at the top right of every page (saved choice, then visitor country, then English; only English is real so far). It is behind one switch that is OFF: `LANG_ON=1` (a Cloudflare Pages variable, or `LANG_ON=1 node tools/build.mjs`) switches it on; see `tools/language-flag.mjs` and `docs/KNOWLEDGE.md`. Test: `node tests/language.mjs` (and `--falsify`).

## Look at it
```
node tests/serve.mjs 8788
```
then open http://127.0.0.1:8788/ (clean URLs and a 404 page, like Cloudflare Pages).

## Tests (real Chrome, one at a time because the laptop has little RAM)
```
node C:/ct/test-sites/console/tools/heavy-run.mjs -- node tests/run.mjs        # the 14 cases
node C:/ct/test-sites/console/tools/heavy-run.mjs -- node tests/falsify.mjs    # breaks a copy of the site 14 ways; every case must go red
node tests/run.mjs --live                                                      # also checks that every outside link answers (needs internet)
```
Playwright and axe-core are read from `C:\ct\ct\dpdp-app` and `C:\ct\tambola` (see `tests/lib.mjs`).

## Deploy (free plan only; not done yet)
Cloudflare Pages project `corporate-home`, build command `node tools/build.mjs`, output folder `dist`, custom domain `home.corporatetambola.com`. Keep Cloudflare Web Analytics OFF for this project (the privacy page says there are no trackers). Also switch Email Address Obfuscation OFF (Security > Settings); the pages already carry `<!--email_off-->` around every address as a second guard. There must be no redirect for `/version.json` (`_redirects` has none; the build fails if one is added).

See [KNOWLEDGE-MAP.md](KNOWLEDGE-MAP.md) for what this repository is for and what the other repositories are for (updated 14 Nov 2026).

## Owner rules, 20 Nov 2026

The owner's decisions for every Corporate Games product. Full text: `plans/ID-INVITE-AND-ARCHITECTURE-RULES-2026-11-20.md` in the private `marketing-ledger` repository (FChecklist/marketing-ledger). If this README and that file disagree, that file wins.

- **One login.** home.corporatetambola.com is the only login gate. No game or page has its own login: if one exists it is hidden or redirects there. Players joining by game link are not "logged in".
- **One console for all games.** console.corporatetambola.com, for organizers and hosts only: set up, invite, pay, approve, monitor. Settings flow console to game by API; the game keeps no copy of the rules.
- **One credit and payment system, one chatbot.** Payment and credits through moneypenny.corporatetambola.com; chat through moneypennychat.corporatetambola.com. All systems are independent and joined by API. An AI helper uses only the limited AI key and never confirms an irreversible step itself.
- **Console and game are separate.** The console is for set-up and running; the game is for playing, each game with its own website and rules.
- **Invite by ID only.** The ID is ONE alphanumeric field (employee, associate, vendor or customer ID are the same thing, wording only), with no choice menu and no names or mobile numbers. The organizer pastes or uploads one ID per line; a person who opens the game link and enters a listed ID joins and plays; an unlisted ID waits for the organizer or host to approve or decline. "Anyone with the link" is not offered. Family invite is optional (each listed person may invite 1 to 10, default 4, with approval). Only the organizer and hosts see the list, the invite chain and the log of joins, approvals and declines.
- **ID normalisation and deletion.** Every character that is not a letter or digit is removed and the rest is upper case, so A-1101, A 1101 and A/1101 are all A1101, at upload, join, approval and matching. The list and all IDs are deleted within 24 hours after the game ends.
- **Console voice.** The organizer console speaks to the organizer as "you", never "I" or "my", in simple words. Start wording: "The game starts by itself" / "You start the game"; numbers (Tambola and Bingo only): "Numbers come by themselves" / "You call the numbers". Rules and examples: the console repo file docs/CONSOLE_VOICE.md. Ledger notes: `plans/ID-INVITE-AND-ARCHITECTURE-RULES-2026-11-20.md` in the private `marketing-ledger` repo.


suiteRulesVersion: 1.1 (20 Nov 2026). Owner rules copy: docs/SUITE_RULES.md. Source: marketing-ledger plans/SUITE-RULES-VERSION-2026-11-20.md.

## Checks (version 2.2.0)
```
npm ci && npx playwright install chromium
npm run typecheck   # TypeScript checks the site's JavaScript
npm run build       # refuses a wrong version, missing page, page missing from sitemap
npm run contrast    # every text colour pair, every look and scheme
npm run links       # every link, anchor and file; outside links only on the allowed list
npm test            # T01-T32 in real Chromium, on dist/ (T31, version 2.6.3: paying is open, the one pay line, only "Free up to 10 people", no Rs, prices = the games' price table)
npm run falsify     # breaks each behaviour on purpose; each test must go red
```
CI: `.github/workflows/ci.yml`. Knowledge file for the next person: `docs/KNOWLEDGE.md`. Sign-in is on console.corporatetambola.com only; this site links there and has no login or payment.
