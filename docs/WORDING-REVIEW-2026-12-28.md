# Home wording review, 28 December 2026 (REG-S1355)

Project CORP_TAMBOLA, home 2.6.13. Purpose: list each blunt line a visitor can read on this site, with a gentler rewrite.
Outcome of 28 December 2026 (2.6.15, default A) is at the end of this file; the other lines are unchanged. This file is not published (the build does not copy `docs/`).

Scope: the pages, the cookie question and the not-found page of this repository. Not covered: the games bar (`gamesbar.js`, a shared copy that is not edited here), e-mails, console screens, PDFs, the AI manual and `brochure.pdf` (they are not in this repository).

Notes on the "Kind" column: **legal** lines are copied from approved legal text, so a rewrite needs the owner's yes and the same change in the games. **pinned** lines are checked word for word by a test or an owner order.

| # | Where | Line now | Suggested rewrite | Kind |
|---|---|---|---|---|
| 1 | pricing | Nobody else is paid through Corporate Games. | Payment goes only to IT Services by Rajat Agarwal. | pinned |
| 2 | pricing, terms 2.2 | The only way to pay is Razorpay. | Payment is made through Razorpay. | pinned |
| 3 | pricing, terms 2.2 | The only payee is IT Services by Rajat Agarwal. | Payment goes to IT Services by Rajat Agarwal. | pinned |
| 4 | pricing, how it works | The game only starts when you pay. / The game starts only when you pay. | A bigger game starts as soon as it is paid for. | pinned |
| 5 | pricing | Participants never stake money. | Participants join without paying. | pinned |
| 6 | home, how it works, terms 1.3 | Participants never pay. / Participants never pay or stake money. | Participants join without paying. | pinned, legal |
| 7 | pricing, how it works | You don't have to buy software or a subscription or download anything. | Each game is paid for on its own, with nothing to download. | pinned (owner's sentence) |
| 8 | games | There is no yearly plan. | Each game is paid for on its own. | |
| 9 | how it works | There is no subscription and nothing to download. | Each game is paid for on its own, and it runs in the browser. | |
| 10 | pricing, privacy | This website takes no payment and has no sign-in. | Sign-in and payment happen in your console. | pinned |
| 11 | terms 1.1 and 9 | It does not organize, conduct or take part in any game, and it is not a party to any arrangement between an Organizer and a participant. | The Organizer runs the game and makes any arrangement with participants. | legal |
| 12 | terms 1.3 | IT Services does not collect, hold or give any money or prize. | Money and prizes stay with the Organizer. | legal |
| 13 | terms 2.1 | A game that is not paid for simply does not begin, and nothing is charged. | A game begins once it is paid for; until then there is no charge. | legal |
| 14 | terms 3.4 | Co-hosts do not. | The report goes to the Organizer and the Hosts. (drop the second line) | legal |
| 15 | terms 5.2, privacy | Visit records are cleared by a clean-up that runs from time to time; no fixed period is promised. | Visit records are cleared from time to time. | legal |
| 16 | terms 8.3 | IT Services does not decide who plays. | The Organizer decides who plays. | legal |
| 17 | terms 8.5 | It is offered without a promise of uninterrupted use. IT Services is not responsible for interruptions of the internet, of a device or of a company that helps run the service, or for events beyond its control. | Use depends on the internet, the device and the helping companies, so short breaks can happen. | legal |
| 18 | terms 8.4 | IT Services is not the payer, deductor or collector for any prize. | The Organizer pays each prize and handles any tax on it. | legal |
| 19 | terms 8.7 | Nobody may copy, change, resell or reverse-engineer the software, use automated access, or feed the pages ... to an AI system ... | Please do not copy, change, resell or reverse-engineer the software, or feed it to an AI system. | legal |
| 20 | home, privacy | Participants are never e-mailed. | E-mail goes to Organizers and Hosts only. | pinned |
| 21 | home, privacy | Personal data is never sold. | Personal data stays with the service and is not for sale. | pinned (owner wording) |
| 22 | privacy | A participant's mobile number is never shown to other participants. | A participant's mobile number stays hidden from other participants. | |
| 23 | 404 | That page has wandered off. (title text: This page does not exist.) | This page could not be found. | |
| 24 | cookie question | No advertising, no tracking, no visit counting. | This site is free of advertising, tracking and visit counting. | |

## Said twice in nearly the same words (not changed; each needs the owner's choice)

- Home says the 24-hour deletion rule three times (the list under "What you can count on", the data deletion heading and the compliance list), each worded a little differently.
- `/terms` 2.2 says who is paid twice ("Payments go only to ..." and "The only payee is ...").
- `/privacy` repeats the retention table and the visit-record paragraph of `/terms`. A test holds the two tables equal.

## Outcome, 28 December 2026 (version 2.6.15, default A: only unpinned, non-legal lines)

- Applied: rows 8, 9 (also in `llms.txt`) and 23 (the three description tags of the not-found page; the heading "That page has wandered off." is pinned by a test and stays).
- Rows 5 and 6, marketing lines only (REG-S1334): the stake words are gone from the home compliance list, `llms.txt` and the price page. The price page sentence was removed, not rewritten. `/terms` keeps its wording.
- `/terms` 2.2 now names the payee once less (REG-S1328).
- Not changed: every other legal or pinned row, and row 22 (REG-S1346), which was not built: "data is not shown to other participants" is not true for two hidden games.
