# Component register: Corporate Games home (12 Dec 2026)

Status values: LIVE (served now), BUILT (in repo, not proven live), PARTIAL, NOT APPLICABLE. Real repo paths.

| # | Component | Path | Status | Notes |
|---|---|---|---|---|
| 1 | Pages middleware (domain redirects, headers) | functions/_middleware.js | LIVE | apex redirect checked by tests/apex-redirect.mjs |
| 2 | Language helper | functions/lang-country.js, i18n.js | BUILT (switched off) | language switch OFF by default |
| 3 | Sign-in state check | gate.js | LIVE | one plain question to the console (GET /api/me); never stores it |
| 4 | Consent (cookie choice) | consent.js | LIVE | comfort storage only after Yes |
| 5 | Offline copy | sw.js, offline.html | LIVE | saves only after Yes; cache name home-v19 |
| 6 | Games bar | gamesbar.js, gamesbar.css | LIVE | links to console demo addresses |
| 7 | Theme | theme.js | LIVE | |
| 8 | Site script | site.js | LIVE | |
| 9 | Home page | index.html | LIVE (200) | |
| 10 | Games page | games.html | LIVE (200) | |
| 11 | Pricing | pricing.html | LIVE (200) | payments OFF; wording states payments are not live (per owner decision (c)) |
| 12 | Terms | terms.html | LIVE (200) | clause 2.3 Housie wording (2.6.6) |
| 13 | Privacy | privacy.html | LIVE (200) | |
| 14 | How it works | how-it-works.html | LIVE | |
| 15 | For HR | for-hr.html | LIVE | |
| 16 | Contact | contact.html | LIVE | |
| 17 | Changes (what's new) | changes.html | LIVE | |
| 18 | Not found | 404.html | LIVE (404, plain message) | |
| 19 | Version file | version.json | LIVE (2.6.6) | |
| 20 | Pages build output | the repo root (deployed as is) | LIVE | no build step; deploys the repo root |

Not in this product: payment, accounts, the game itself (those live in the console and game repos).
