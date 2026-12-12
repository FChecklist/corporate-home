# Requirement traceability matrix: Corporate Games home (12 Dec 2026)

| Requirement (plain) | Evidence (link, not copy) | Status |
|---|---|---|
| Terms clause 2.3 uses the Housie wording | tests/terms-2-3-sentence.mjs; tests/refund-words.mjs; ops-register DEC-P05-004/005/006 | LIVE (2.6.6) |
| The site does not store anything before Yes | tests/cases-v2.mjs (consent cases) | LIVE |
| Sign-in state asks the console once and stores nothing | tests/run.mjs (T24) | LIVE (run recorded for head 97e1a37) |
| Free up to 10 people everywhere | tests/cases-v2.mjs | LIVE |
| Pages render with no console errors | browser console check 12 Dec 2026 | NOT MET: Cloudflare JavaScript detection script blocked by CSP (owner accepted, DEC-P05-014) |
| Version and footers agree | tests/ version checks; version.json | LIVE |
| Tests for the break-it cases | break-it CI parts 1-6 | PARTIAL: T21 stays green (pre-existing) |

Open: step 77 (console errors) accepted NO by owner; T21 gap.
