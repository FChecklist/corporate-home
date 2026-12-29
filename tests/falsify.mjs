// node tests/falsify.mjs [--only T05] [--shard 2/4]
// --shard i/n runs only the pairs (case id, mutation) whose position in the full list (counted from 0) leaves remainder i-1 when divided by n.
// The n shards together run every pair exactly once. A bad value (0/4, 5/4, text, missing) exits non-zero; so does a shard with no pair.
// A test that cannot fail proves nothing. For each case this breaks a temporary COPY of the site in the exact way the case
// is meant to catch, runs that one case, and passes only if the case goes RED. The real folder is never touched (checked at the end).
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, readdirSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { launchChrome, isMain } from "./lib.mjs";
import { runCases } from "./run.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), SITE = resolve(HERE, "..");

// the version the T21 breaks target is read from version.json, never typed here
const VERSION_JSON = JSON.parse(readFileSync(join(SITE, "version.json"), "utf8"));
const VERSION = VERSION_JSON.version;
// the newest change is always one of the 10 the /changes page shows; the leak break below must hit that one, not a fixed old entry
const NEWEST_ID = VERSION_JSON.changes[0].id;

export const MUTATIONS = {
  T01: [{ file: "index.html", find: 'href="/for-hr"', replace: 'href="/for-hr-gone"', why: "a menu link points at a page that does not exist" }],
  T02: [{ file: "index.html", find: '<a class="go" href="https://console.corporatetambola.com/?from=home&amp;visit=first&amp;demo=luckydraw" data-gate data-demo aria-label="Try Lucky Draw in the console">', replace: '<a class="go" href="/contact" aria-label="Try Lucky Draw in the console">', why: "the Lucky Draw card link goes back to the contact page" },
         { file: "index.html", find: '<h3>Lucky Draw</h3><p>A live draw that picks the winners in front of everyone.</p>', replace: '<h3>Lucky Draw</h3><p>A live draw that picks the winners in front of everyone.</p><p class="soon">Coming soon</p>', why: "Coming soon comes back on the Lucky Draw card" },
         { file: "index.html", find: '<li><a class="g-bingo" href="https://console.corporatetambola.com/?from=home&amp;visit=first&amp;demo=bingo" data-gate data-demo aria-label="Corporate Bingo">', replace: '<li><a class="g-bingo" aria-label="Corporate Bingo">', why: "a game picture is no longer a link" },
         { file: "index.html", find: '<a class="btn main" href="https://console.corporatetambola.com/?from=home&amp;visit=first" data-gate>Sign in</a>', replace: '<a class="btn main" href="https://housie.corporatetambola.com/zc">Sign in</a>', why: "Sign in goes to a game's own login again" },
         { file: "gamesbar.js", find: 'var HOME = "https://home.corporatetambola.com/";', replace: 'var HOME = "https://games.corporatetambola.com/";', why: "the bar's first item goes to the old hub" },
         { file: "index.html", find: '<a class="go" href="https://console.corporatetambola.com/?from=home&amp;visit=first&amp;demo=tambola" data-gate data-demo aria-label="Try Corporate Housie (Tambola) in the console">', replace: '<a class="go" href="https://housie.corporatetambola.com/" aria-label="Try Corporate Housie (Tambola) in the console">', why: "the Tambola card goes back to the game's own site instead of the console" },
         { file: "index.html", find: '<a class="go" href="https://console.corporatetambola.com/?from=home&amp;visit=first&amp;demo=luckydraw" data-gate data-demo aria-label="Try Lucky Draw in the console">', replace: '<a class="go" href="https://luckydraw.corporatetambola.com/" aria-label="Try Lucky Draw in the console">', why: "the Lucky Draw card goes to its own site instead of the console" },
         { file: "gamesbar.js", find: "var url = g.console && g.id !== CUR ? consoleUrl(g.id) : g.url;", replace: "var url = g.url;", why: "the games bar sends Tambola, Bingo and Lucky Draw to their own sites instead of the console" }],
  T03: [{ file: "index.html", find: '<script src="/theme.js?v=6"></script>', replace: '<script src="/theme.js?v=6"></script><script src="/missing-file.js"></script>', why: "a script file is missing" }],
  T04: [{ file: "site.css", find: "--muted:#DDC4B2", replace: "--muted:#4A2A33", all: true, why: "dark mode grey text becomes unreadable" }],
  T05: [{ file: "gamesbar.js", find: "var skip = skipLink();", replace: "var skip = null;", why: "the bar goes in front of the skip link, so the first Tab lands on the bar" },
         { file: "gamesbar.css", find: ".cgb{position:relative;", replace: ".cgb{position:relative;z-index:900;", why: "the bar covers the skip link when it is focused" },
         { file: "site.css", find: ":focus-visible{outline:3px solid var(--focus);outline-offset:3px;border-radius:8px}", replace: ":focus-visible{outline:none}", why: "the focus ring is removed" }],
  T06: [{ file: "gamesbar.css", find: ".cgb-corp{font-size:12.5px;", replace: ".cgb-corp{font-size:8.5px;", why: "the small CORPORATE line in the bar is tiny again" },
         { file: "site.css", find: ".gn i{font-style:normal;font-size:12.5px;", replace: ".gn i{font-style:normal;font-size:.6em;", why: "the small CORPORATE line on the game badges is tiny again" },
         { file: "site.css", find: ".wrap{width:min(100% - 2*var(--gutter),var(--maxw));margin-inline:auto}", replace: ".wrap{width:min(100% - 2*var(--gutter),var(--maxw));margin-inline:auto;min-width:420px}", why: "one block that is too wide for a phone" }],
  T07: [{ file: "site.css", find: "@media (max-height:480px){\n  .tabbar{display:none}", replace: "@media (max-height:480px){", why: "the bottom bar stays on a phone on its side" }],
  T08: [{ file: "site.css", find: "@media (max-width:899.98px){", replace: "@media (max-width:999.98px){", all: true, why: "the phone design runs up to 999 px, so 900 is still a phone" },
         { file: "site.css", find: "nav.main a,.top .tbtn{padding:0 9px;font-size:15px}", replace: "nav.main a,.top .tbtn{padding:0 24px;font-size:15px}", why: "top bar links too wide between 900 and 1100 px" }],
  T09: [{ file: "index.html", find: "<h2>Ready to start?</h2>", replace: "<h2>100% secure, bank-grade, Rs 999 only</h2>", why: "a big claim and a price appear" },
         { file: "games.html", find: "<i>Corporate</i> Bingo</span></h2>", replace: "<i>Corporate</i> Bingo</span></h2><span class=\"tag\">Live now</span>", why: "a status tag comes back" },
         { file: "index.html", find: "<h2>Ready to start?</h2>", replace: "<h2>Ready to start? Our team is private.</h2>", why: "the word the owner does not want appears" },
         { file: "index.html", find: "<h2>Ready to start?</h2>", replace: "<h2>Ready to start? " + "Many more words that are not needed on this page. ".repeat(40) + "</h2>", why: "the home page grows by hundreds of words" }],
  T10: [{ file: "index.html", find: "<h2>Ready to start?</h2>", replace: "<h1>Ready to start?</h1>", why: "a second h1" },
         { file: "gamesbar.js", find: 'a.setAttribute("aria-current", here(url) ? "page" : "true");', replace: 'a.setAttribute("aria-current", "page");', why: "the bar marks the front page as the current page on every page, next to the menu's own mark" }],
  T11: [{ file: "index.html", find: 'aria-label="Corporate Bingo"><svg class="gb"', replace: 'aria-label="Open Bingo"><svg class="gb"', why: "a link's spoken name no longer contains the words you can see" },
         { file: "site.css", find: "--muted:#5C3B43", replace: "--muted:#C9B7A5", why: "light mode grey text is too pale" }],
  T12: [{ file: "sw.js", find: '"/privacy", ', replace: "", why: "a page is no longer saved for offline" }],
  T13: [{ file: "index.html", find: '<link rel="stylesheet" href="/site.css?v=12">', replace: '<link rel="stylesheet" href="/site.css?v=12"><script src="https://stats.example.com/a.js"></script>', why: "an outside tracker is added" },
        { file: "_headers", find: "connect-src 'self' https://console.corporatetambola.com;", replace: "connect-src 'self' https://*.corporatetambola.com;", why: "the policy lets the page connect to every sub-site, not just the console" }],
  T15: [{ file: "site.css", find: "scroll-padding-top:calc(var(--bar) + 20px)", replace: "scroll-padding-top:0", why: "a heading jumped to hides behind the sticky top bar" }],
  T14: [{ file: "site.js", find: 'localStorage.setItem("cg-theme", next)', replace: "void next", why: "the choice is no longer remembered" }],
  // ---- Home v2.0.0 (T16 to T21) ----
  T16: [{ file: "consent.js", find: "if (!read()) open(false);", replace: "if (!read()) { write(true); open(false); }", why: "the site stores 'yes' before anyone has answered" },
        { file: "consent.js", find: 'el("button", "btn", "Yes, remember me")', replace: 'el("button", "btn main", "Yes, remember me")', why: "the Yes button is made more eye-catching than No (dark pattern)" },
        { file: "consent.js", find: "if (!comfort) { try { localStorage.removeItem(VISIT); } catch (e) { /* nothing to remove */ } }", replace: "", why: "saying No later does not forget the visit note" },
        { file: "consent.js", find: 'if (e.key === "Escape")', replace: 'if (e.key === "F24")', why: "Escape no longer closes the question" },
        { file: "site.css", find: ".consent-row{display:flex;flex-wrap:wrap;gap:10px}", replace: ".consent-row{display:flex;flex-wrap:wrap;gap:10px;padding-bottom:60vh}", why: "the question swallows the phone screen" },
        { file: "index.html", find: '<script src="/theme.js?v=6"></script>', replace: '<script src="/theme.js?v=6"></script><script src="https://stats.example.com/a.js"></script>', why: "a tracker loads before anyone has answered" }],
  T17: [{ file: "index.html", find: '<a class="btn main" href="https://console.corporatetambola.com/?from=home&amp;visit=first" data-gate>Sign in</a>', replace: '<a class="btn main" href="https://housie.corporatetambola.com/zc" data-gate>Sign in</a>', why: "the top Sign in goes to a game's own login" },
        { file: "gate.js", find: "if (a && ok()) {", replace: "if (a) {", why: "a click stores the visit even when you said No" },
        { file: "gate.js", find: "document.addEventListener(\"ctz-consent\", apply);", replace: "document.addEventListener(\"ctz-consent\", apply); if (isRepeat()) location.assign(links()[0].href);", why: "a repeat visitor is pushed to the console without clicking" },
        { file: "gate.js", find: 'var REPEAT_TEXT = { "Sign in": "Your console", "Sign in or start": "Go to your console" };', replace: "var REPEAT_TEXT = {};", why: "a repeat visitor sees the first-visit words" },
        { file: "index.html", find: '<h2>Ready to start?</h2>', replace: '<h2>Ready to start?</h2><input type="password" aria-label="Password">', why: "the home page grows its own password box" },
        { file: "pricing.html", find: 'https://console.corporatetambola.com/?from=home&amp;visit=first&amp;demo=tambola', replace: 'https://console.corporatetambola.com/?from=home&amp;visit=first&amp;demo=tambola&amp;token=abc123', why: "a secret-looking value rides along in the hand-off address" }],
  T18: [{ file: "index.html", find: '<link rel="canonical" href="https://home.corporatetambola.com/">', replace: "", why: "the home page loses its canonical address" },
        { file: "games.html", find: "<h1", replace: "<h1 data-x=1>Second heading</h1><h1", why: "a second H1 on the games page" },
        { file: "contact.html", find: '<meta property="og:image" content="https://home.corporatetambola.com/og-image.png">', replace: "", why: "the share picture is gone from the contact page" },
        { file: "sitemap.xml", find: "<url><loc>https://home.corporatetambola.com/pricing</loc><lastmod>2026-12-28</lastmod></url>\n", replace: "", why: "the pricing page falls out of the sitemap" },
        { file: "index.html", find: '"@type": "Organization",', replace: '"@type": "Organization"', why: "the structured data on the home page is broken (missing comma)" },
        { file: "robots.txt", find: "User-agent: *\nAllow: /", replace: "User-agent: *\nDisallow: /", why: "robots.txt blocks every crawler" },
        { file: "privacy.html", find: '<meta name="description" content="What is auto-deleted and when', replace: '<meta name="description" content="Erased', why: "the privacy description is far too short" }],
  T19: [{ file: "pricing.html", find: "US$51", replace: "US$15", all: true, why: "a cup dollar price is wrong on the page" },
        { file: "pricing.html", find: '"price": 4699,', replace: '"price": 4670,', why: "the structured data price differs from the table" },
        { file: "pricing.html", find: '<li data-participants="10000">', replace: '<li data-participants="10001">', why: "the 10,000 size is missing from the list" },
        { file: "pricing.html", find: "The only way to pay is Razorpay.", replace: "You can pay through Moneypenny.", why: "the payment chain is described wrongly and the backend is named" },
        { file: "pricing.html", find: "no GST is added", replace: "GST is extra", why: "GST appears" }],
  T20: [{ file: "index.html", find: "including each invited Employee, Associate, Vendor or Member ID", replace: "including invited IDs", why: "a bare ID comes back" },
        { file: "index.html", find: "No one knows the next number: not the organizer, a host, a co-host, the AI assistant or even the software.", replace: "Fair play, always.", why: "the fairness line is gone" },
        { file: "index.html", find: "Designed to follow US privacy laws, EU GDPR and India&rsquo;s DPDP.", replace: "Designed to be 100% secure.", why: "an unproven security claim replaces the privacy line" },
        { file: "privacy.html", find: "Billing records are kept as the law requires.", replace: "We keep billing records forever.", why: "the billing sentence says forever" },
        { file: "how-it-works.html", find: "You (the company) give the prizes directly to the winners.", replace: "We never hold or pay prize money.", why: "the old prize sentence comes back" },
        { file: "index.html", find: "The join page shows what a participant is asked for.", replace: "Players tick two boxes before they join.", why: "tick boxes come back, the join line is gone" },
        { file: "index.html", find: "<b>Corporate Housie (Tambola) and Bingo. No one knows the next number:", replace: "<b>No one knows the next number:", why: "the fairness line is claimed for every game again, not only the number games" },
        { file: "how-it-works.html", find: "<h2>Ready to start?</h2>", replace: "<h2>Ready to start?</h2><p>No one knows the next number: not the organizer, a host, a co-host, the AI assistant or even the software.</p>", why: "the fairness line is repeated on a page about games that draw no numbers" },
        { file: "privacy.html", find: "The winners' record: who won which prize place</td>", replace: "Contact details a winner confirms to receive a prize</td>", why: "the 365-day prize-contact line is back" }],
  T21: [{ file: "tools/build.mjs", find: '"$1<!--ver-->" + footerV + "<!--/ver-->")', replace: '"$1<!--ver-->v9.9.9<!--/ver-->")', why: "the footer shows a different version than version.json" },
        { file: "version.json", find: `"version": "${VERSION}",`, replace: `"version": "${VERSION.replace(/\d+$/, (n) => +n + 1)}",`, why: "version bumped in version.json only (build must refuse)" },
        { file: "CHANGELOG.md", find: `## ${VERSION} (`, replace: "## 1.9.9 (", why: "no CHANGELOG entry for this version (build must refuse)" },
        { file: "_headers", find: "/version.json\n  Cache-Control: no-store", replace: "/version.json\n  Cache-Control: public, max-age=86400", why: "version.json may be cached for a day" },
        { file: "changes.html", find: "<!--changes-->", replace: "<!--changes-gone-->", why: "the /changes page loses its list marker (build must refuse)" },
        { file: "version.json", find: `"id": "${NEWEST_ID}", "what": "`, replace: `"id": "${NEWEST_ID}", "what": "Fixed a CSP token leak in gate.js (commit 5df73d2a328e); `, why: "internal details leak into the public What's new list" }],

  // ---- 2.1.0: honest offline copy, privacy signal, 360 px (T22, T23) ----
  T22: [{ file: "sw.js", find: 'self.addEventListener("install", (e) => { e.waitUntil(self.skipWaiting()); });', replace: 'self.addEventListener("install", (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())); });', why: "the helper starts saving by itself when installed, before any Yes" },
        { file: "sw.js", find: "caches.has(V).then((has) => { if (has && !stopped) return", replace: "Promise.resolve().then(() => { if (!stopped) return", why: "the helper makes a new saved copy by itself, so a No cannot keep it away" },
        { file: "site.js", find: "if (sw.controller && !watching) watching = window.setInterval(", replace: "if (false && !watching) watching = window.setInterval(", why: "nobody removes the files an older helper saves after a No" },
        { file: "site.js", find: "rs.forEach(function (r) { [r.active, r.waiting, r.installing].forEach(function (w) { if (w) w.postMessage({ type: \"ctz-stop\" }); }); r.unregister(); });", replace: "void rs;", why: "a No leaves the helper registered" },
        { file: "site.js", find: 'if (r.active && yes()) r.active.postMessage({ type: "ctz-keep" });', replace: "void r;", why: "a Yes never starts the offline copy" },
        { file: "consent.js", find: "if (signal()) { // a privacy signal counts as No: do not ask", replace: "if (false) { // a privacy signal counts as No: do not ask", why: "the question is asked even when the browser sends a privacy signal" },
        { file: "consent.js", find: "if (signal() && (!o || (o.comfort && !o.s))) return { v: VERSION, comfort: false };", replace: "", why: "an old Yes still beats the browser's privacy signal" },
        { file: "consent.js", find: "if (comfort && signal()) o.s = 1;", replace: "", why: "a Yes pressed with the signal on is not recognised as the visitor's own word" },
        { file: "consent.js", find: 'n.globalPrivacyControl === true || n.doNotTrack === "1" || w.doNotTrack === "1" || n.msDoNotTrack === "1"', replace: 'n.doNotTrack === "1"', why: "Global Privacy Control is ignored" },
        { file: "privacy.html", find: "if your browser sends Global Privacy Control (or Do Not Track), it counts as No.", replace: "your browser may send a signal.", why: "the privacy page no longer tells people about the signal" }],
  T23: [{ file: "site.css", find: ".consent-row{display:flex;flex-wrap:wrap;gap:10px}", replace: ".consent-row{display:flex;flex-wrap:wrap;gap:10px;min-width:420px}", why: "the cookie question is wider than a 360 px phone" },
        { file: "site.css", find: ".consent-text{margin:0 auto 12px;font-size:15.5px;line-height:1.5;color:var(--ink)}", replace: ".consent-text{margin:0 auto 12px;font-size:15.5px;line-height:1.5;color:var(--ink);white-space:nowrap}", why: "the cookie question text cannot wrap, so a phone scrolls sideways" }],

  // ---- 2.2.0: staying signed in (T24, and T13 for the policy) ----
  T24: [{ file: "gate.js", find: 'credentials: "include"', replace: 'credentials: "omit"', why: "the page asks without the console cookie, so the console can never say signed in" },
        { file: "gate.js", find: "if (v !== signedIn) { signedIn = v; apply(); }", replace: 'if (v !== signedIn) { signedIn = v; try { localStorage.setItem("ctz-in", v ? "1" : "0"); } catch (e) { /* blocked */ } apply(); }', why: "the signed-in state is saved on the device" },
        { file: "_headers", find: "connect-src 'self' https://console.corporatetambola.com;", replace: "connect-src 'self';", why: "the policy forbids the question to the console, so the browser refuses it" },
        { file: "gate.js", find: "if (j && j.signedIn === true) set(true); else if (j && j.signedIn === false) set(false);", replace: "if (j && j.signedIn) set(true);", why: "any truthy word (the text \"true\") counts as signed in" },
        { file: "gate.js", find: "}, 4000);", replace: "}, 4000000);", why: "no time limit: a console that never answers is waited for forever" },
        { file: "gate.js", find: "if (j && j.signedIn === true) set(true);", replace: "if (j && j.email) document.title = String(j.email); if (j && j.signedIn === true) set(true);", why: "the page reads the visitor's e-mail from the answer" },
        { file: "gate.js", find: ".catch(function () { window.clearTimeout(timer); /* blocked, offline, slow or odd: the page stays as it is */ });", replace: ".catch(function (e) { window.clearTimeout(timer); throw e; });", why: "a blocked or failed answer raises an error in the page" },
        { file: "gate.js", find: "var ME = \"https://console.corporatetambola.com/api/me\";", replace: "var ME = \"https://console.corporatetambola.com/api/me\"; try { document.cookie.length; } catch (e) { /* x */ }", why: "the page reads cookies" },
        { file: "site.css", find: "nav.main a.btn[data-gate]{min-width:10rem;", replace: "nav.main a.btn[data-gate]{min-width:0;", why: "the Sign in button is narrower than Open Console, so the top bar jumps" },
        { file: "site.css", find: "line-height:1.5;height:1.5em;", replace: "line-height:1.5;height:auto;", why: "the Signed in line is not reserved, so the front page jumps down" },
        { file: "index.html", find: '<p class="signed-note" id="signed-note" role="status"></p>', replace: "", why: "the front page has nowhere to say Signed in" },
        { file: "gate.js", find: "if (signedIn) openConsole(a); else a.textContent", replace: "if (false) openConsole(a); else a.textContent", why: "the buttons never change to Open Console" },
        { file: "privacy.html", find: "and Safari may close the door sooner", replace: "and nothing else changes it", why: "the privacy line no longer mentions Safari" },
        { file: "privacy.html", find: "one plain question to your console when a page opens: are you signed in? The answer only changes the Sign in button, and it is never saved on your device.", replace: "nothing.", why: "the privacy page hides that the question is asked" }],

  // ---- 2.6.5: Open Console (T32); each break puts the old bug back ----
  T32: [{ file: "gate.js", find: 'var t = document.createElement("span"); t.className = "oc-t";', replace: 'var t = a; t.className = "";', why: "the two words are flex items again and the trailing-space style comes back: the bar can swallow the space" },
        { file: "gate.js", find: "a.appendChild(t);", replace: 'o.textContent = "Open "; a.appendChild(o); a.appendChild(c);', why: "the 2.6.4 bug back: a trailing space inside the first span, as two flex items, which the bar drops, so it reads Openconsole" },
        { file: "gate.js", find: 'c.textContent = "Console";', replace: 'c.textContent = "console";', why: "the top-bar word is a small c again" },
        { file: "gate.js", find: 'a.textContent = "Open Console"; return;', replace: 'a.textContent = "Open console"; return;', why: "the page and bottom-bar buttons have a small c again" },
        { file: "gate.js", find: 'a.setAttribute("aria-label", "Signed in. Open Console")', replace: 'a.setAttribute("aria-label", "Signed in. Open console")', why: "the spoken name has a small c again" }],

  // ---- 2.4.1: llms.txt (T25) ----
  T25: [{ file: "llms.txt", find: "- Up to 250 participants (most chosen): ₹3,499 / US$51", replace: "- Up to 250 participants (most chosen): ₹3,499 / US$50", why: "a price in llms.txt differs from the table" },
        { file: "llms.txt", find: "https://home.corporatetambola.com/for-hr)", replace: "https://home.corporatetambola.com/for-managers)", why: "a link points at a page that does not exist" },
        { file: "llms.txt", find: "not even the software.", replace: "not even the system.", why: "the fairness line is reworded" },
        { file: "llms.txt", find: "Contact](", replace: "Contact, e-mail your team](", why: "the word your slips in" },
        { file: "llms.txt", find: "- Corporate Lucky Draw:", replace: "- Corporate Snakes and Ladders: a board game.\n- Corporate Lucky Draw:", why: "a hidden game is named" },
        { file: "_headers", find: "/llms.txt\n  Content-Type: text/plain; charset=utf-8\n", replace: "/llms.txt\n  Content-Type: text/html\n", why: "llms.txt is served as a web page, not plain text" }],
  // ---- 2.6.0: wording rules of 2 Dec 2026 (T26); each break puts one old wording back
  T26: [{ file: "index.html", find: '<li><a href="/terms">Terms</a></li>', replace: '<li><a href="https://housie.corporatetambola.com/terms">Terms</a></li>', why: "G-1: a footer Terms link goes off the site again" },
        { file: "terms.html", find: 'id="game-rules"', replace: 'id="rules"', why: "G-1: the #game-rules anchor of the games' consent line is gone" },
        { file: "index.html", find: 'aria-label="Corporate Housie (Tambola)"', replace: 'aria-label="Corporate Tambola, also called Housie"', why: "G-2: the old game name is back on the front page" },
        { file: "gamesbar.js", find: 'name: "Corporate Housie (Tambola)"', replace: 'name: "Tambola"', why: "G-2: the games bar says Tambola again" },
        { file: "index.html", find: "Free up to 10 people</a>", replace: "Try a free game with 10 people</a>", why: "G-3: the old free-offer button is back" },
        { file: "games.html", find: ">Free up to 10 people</a></div></article>", replace: ">A free demo game for 10 people</a></div></article>", all: true, why: "G-3: 'A free demo game for 10 people' is back on the games page" },
        { file: "index.html", find: "<li><b>Participants never pay.</b></li>", replace: "<li><b>Participants never pay.</b></li><li><b>Up to 100,000 people.</b></li>", why: "G-4: a 100,000 people boast appears" },
        { file: "contact.html", find: "<dt>Country</dt><dd>India</dd>", replace: "<dt>Country</dt><dd>Indira\u0070uram, Ghazi\u0061bad, India</dd>", why: "G-7: the city is back on the contact page" },
        { file: "privacy.html", find: "Requests are answered within 7 days.", replace: "Requests are answered within 7 days. Players must be 18 or older.", why: "G-7: the age line is back" },
        { file: "index.html", find: '"addressCountry": "IN"', replace: '"addressLocality": "Ghazi\u0061bad", "addressCountry": "IN"', why: "G-7: the city is back in the structured data" },
        { file: "index.html", find: "<h2>Built with HR teams.</h2>", replace: "<h2>We work closely with HR teams.</h2>", why: "G-8: a 'we' sentence is back" },
        { file: "privacy.html", find: "Auto-deleted</td>", replace: "Erased</td>", all: true, why: "G-8: the word erased is back" },
        { file: "llms.txt", find: "- Up to 100 participants: ₹2,399 / US$34", replace: "- Up to 100 participants: Rs 2,399 / US$34", why: "G-8: Rs instead of the rupee sign" },
        { file: "contact.html", find: "<h1>Contact the team.</h1>", replace: "<h1>Talk to us.</h1>", why: "G-8: 'Talk to us' is back" },
        { file: "pricing.html", find: "&#8377;2,399", replace: "&#8377;2,872", all: true, why: "G-10: the old Small price replaces the 100 cup" },
        { file: "pricing.html", find: '<p class="badge">Most chosen</p>', replace: "", why: "G-10: the 250 cup loses its Most chosen mark" },
        { file: "index.html", find: "<li><b>Participants never pay.</b></li>", replace: "<li><b>Participants never pay.</b></li><li><b>Festive offer: 50% off on every pack.</b></li>", why: "G-10: the festive 50% banner is back" }],
  // ---- 2.6.0: the small mark 139 on every page (T27)
  // ---- 2.6.2: prices (T30)
  T30: [{ file: "pricing.html", find: "&#8377;4,699", replace: "&#8377;4,872", all: true, why: "the 500 cup shows a superseded price" },
        { file: "pricing.html", find: "US$67", replace: "US$76", all: true, why: "the 500 cup dollar price is wrong" },
        { file: "pricing.html", find: "&#8377;5,899", replace: "&#8377;5,989", all: true, why: "a See all sizes price differs from the table" },
        { file: "llms.txt", find: "Eight sizes", replace: "Three sizes. Up to 1,000 participants: ₹7,882. Eight sizes", why: "an old price is published in llms.txt" },
        { file: "sitemap.xml", find: "</urlset>", replace: "<!-- 2,872 --></urlset>", why: "an old price hides in a non-page file" }],
  T27: [{ file: "index.html", find: '<div class="mark139 notranslate" lang="hi" translate="no" aria-hidden="true"><span>\u0967\u0969\u096F</span></div>\n', replace: "", why: "the front page has no mark" },
        { file: "terms.html", find: '<div class="mark139 notranslate" lang="hi" translate="no" aria-hidden="true"><span>\u0967\u0969\u096F</span></div>\n', replace: "", why: "the new terms page has no mark" },
        { file: "pricing.html", find: '<div class="mark139 notranslate" lang="hi" translate="no" aria-hidden="true"><span>\u0967\u0969\u096F</span></div>', replace: '<div class="mark139 notranslate" lang="hi" translate="no" aria-hidden="true"><span>\u0967\u0969\u096F</span></div><div class="mark139 notranslate" lang="hi" translate="no" aria-hidden="true"><span>\u0967\u0969\u096F</span></div>', why: "a page shows the mark twice" },
        { file: "games.html", find: '<div class="mark139 notranslate" lang="hi" translate="no"', replace: '<div class="mark139 notranslate" lang="hi"', why: "a page's mark can be machine-translated again (no translate=no, Gate B item 7)" },
        { file: "privacy.html", find: '<div class="mark139 notranslate" lang="hi"', replace: '<div class="mark139" lang="hi"', why: "a page's mark lacks the notranslate class (Gate B item 7)" },
        { file: "site.css", find: "font-size:6px;font-weight:700;color:#0B2A6B", replace: "font-size:9px;font-weight:700;color:#0B2A6B", why: "the mark is bigger than 6px" },
        { file: "og-image.svg", find: 'fill="#0B2A6B" aria-hidden="true">\u0967\u0969\u096F</text>', replace: 'fill="#0B2A6B" aria-hidden="true"></text>', why: "the share picture has no mark" }],
  // ---- 2.6.0: owner ruling X8, only India (T28); each break puts one forbidden word back
  T28: [{ file: "contact.html", find: "<dt>Country</dt><dd>India</dd>", replace: "<dt>Country</dt><dd>Indira\u0070uram, India</dd>", why: "the area is back on the contact page" },
        { file: "privacy.html", find: "Requests are answered within 7 days.", replace: "Requests are answered within 7 days. B-11\u00305, Shi\u0070ra Suncity.", why: "the building and street are back on the privacy page" },
        { file: "llms.txt", find: "India", replace: "Uttar Pra\u0064esh, India", why: "the state is back in the llms file" },
        { file: "sitemap.xml", find: "<urlset", replace: "<!-- 201\u003014 --><urlset", why: "the PIN is back in a data file" },
        { file: "index.html", find: '"addressCountry": "IN"', replace: '"addressCountry": "IN", "x": "Ghazi\u0061bad"', why: "the city is back in the structured data" },
        { file: "terms.html", find: "<p>IT Services by Rajat Agarwal is the trade name", replace: "<p>Krishna V\u0069sta, Sec\u0074or 14, Guru\u0067ram, Gur\u0067aon. IT Services by Rajat Agarwal is the trade name", why: "the building, the sector and the two city spellings added in 2.6.1 are back on the terms page" }],
  // ---- 2.6.1: the only free wording is 'Free up to 10 people'; participants, never players (T29)
  T29: [{ file: "how-it-works.html", find: "Set the day, the time and the size. Free up to 10 people.</p>", replace: "Set the day, the time and the size. Building a game is free.</p>", why: "'Building a game is free' is back" },
        { file: "pricing.html", find: "Pick the size of your game. Free up to 10 people.</p>", replace: "Pick the size of your game. Building a game is free, and players never pay.</p>", why: "the old pricing lead sentence is back" },
        { file: "llms.txt", find: "Pick the day, the time and the size. Free up to 10 people.", replace: "Pick the day, the time and the size. Try it for free.", why: "'for free' slips into llms.txt" },
        { file: "index.html", find: "data-demo>Free up to 10 people</a>", replace: "data-demo>Start a free game</a>", why: "'free game' is back on a button" },
        { file: "privacy.html", find: "<li>The only automatic e-mail to a participant is a Lucky Draw result sent to a winner.</li>", replace: "<li>Players are never e-mailed.</li>", why: "the word players is back in a page text" },
        { file: "how-it-works.html", find: 'content="Choose a game, invite, play. Participant data', replace: 'content="Choose a game, invite, play. Player data', why: "the word player is back in a description" },
        { file: "index.html", find: "Every ticket on the participant&rsquo;s own phone", replace: "Every ticket on the player&rsquo;s own phone", why: "the old tagline is back" },
        { file: "llms.txt", find: "Every participant gets a ticket", replace: "Every player gets a ticket", why: "the word player is back in llms.txt" }],
  // ---- 2.6.3: paying is open (T31); each break puts one forbidden thing back or breaks the pay line / the price table
  T31: [{ file: "gamesbar.js", find: 'badge: "cgb-draw" }', replace: 'badge: "cgb-draw", soon: true }', why: "the games bar marks Lucky Draw as coming soon" },
        { file: "pricing.html", find: "Bigger games are paid in the console with Moneypenny Credits.", replace: "Paying for bigger games in the console is not open yet.", why: "'not open yet' comes back on the pricing page" },
        { file: "index.html", find: "Bigger games are paid in the console with Moneypenny Credits.", replace: "Paying for bigger games is coming soon.", why: "'coming soon' about paying comes back on the front page" },
        { file: "llms.txt", find: "Bigger games are paid in the console with Moneypenny Credits.", replace: "Paying for bigger games in the console is not yet live.", why: "'not yet live' comes back in llms.txt" },
        { file: "version.json", find: "Corporate Lucky Draw now works like Tambola and Bingo", replace: "Paying for bigger games in the console is not open yet. Corporate Lucky Draw now works like Tambola and Bingo", why: "the old note hides in a what-is-new text" },
        { file: "how-it-works.html", find: "<p>A game of up to 10 people needs no payment: Free up to 10 people. Bigger games are paid in the console with Moneypenny Credits. Payment is received by IT Services by Rajat Agarwal through Razorpay (UPI, card, net banking).</p>", replace: "", why: "the pay line is missing from how-it-works" },
        { file: "terms.html", find: "Payment is received by IT Services by Rajat Agarwal through Razorpay (UPI, card, net banking).", replace: "Payment is received through Razorpay.", why: "the pay line is reworded on the terms page" },
        { file: "games.html", find: "A game of up to 10 people needs no payment: Free up to 10 people.", replace: "Small games are free.", why: "another free wording replaces the one allowed phrase" },
        { file: "pricing.html", find: "Pick the size of your game. Free up to 10 people.</p>", replace: "Pick the size of your game. Free for up to 10 people.</p>", why: "a near-miss of the one allowed free phrase" },
        { file: "index.html", find: "You pay only for the games you run.", replace: "You pay only for the games you run. Rs 3,499 for 250 people.", why: "Rs and a price appear on the front page" },
        { file: "index.html", find: "You pay only for the games you run.", replace: "You pay only for the games you run, from ₹2,399.", why: "a price appears outside pricing and llms.txt" },
        { file: "pricing.html", find: "&#8377;3,499", replace: "&#8377;3,599", all: true, why: "the 250 price differs from the games' price table" },
        { file: "llms.txt", find: "₹4,699 / US$67", replace: "₹4,699 / US$76", why: "a dollar price in llms.txt differs from the table" },
        { file: "pricing.html", find: "<p>Nobody else is paid through Corporate Games.", replace: "<p>Packs from 2,872 to 7,882. Nobody else is paid through Corporate Games.", why: "the old 2,872 / 7,882 figures reappear" },
        { file: "terms.html", find: "with Moneypenny Credits.", replace: "with the Moneypenny wallet.", why: "the backend is named in another way" },
        { file: "privacy.html", find: '<li><a href="https://tictactoe.corporatetambola.com/privacy">', replace: '<li><a href="https://luckydraw.corporatetambola.com/privacy">Lucky Draw</a></li><li><a href="https://tictactoe.corporatetambola.com/privacy">', why: "a forwarding Lucky Draw privacy address is listed again" },
        { file: "privacy.html", find: '<span class="lab">How long</span>As the law requires', replace: '<span class="lab">How long</span>Kept', why: "the billing row no longer says as the law requires" },
        { file: "privacy.html", find: 'who won which prize place</td><td><span class="lab">How long</span>365 days', replace: 'who won which prize place</td><td><span class="lab">How long</span>730 days', why: "the winners and result record is kept longer than 365 days" }],
  // ---- 2.6.13: notify me, built and switched off (T33) ----
  T33: [{ file: "sw.js", find: "self.addEventListener('push', function (event) {", replace: "self.addEventListener('pushed', function (event) {", why: "sw.js loses its push handler" },
        { file: "sw.js", find: "self.addEventListener('notificationclick', function (event) {", replace: "self.addEventListener('notificationclicked', function (event) {", why: "sw.js loses its notificationclick handler" },
        { file: "privacy.html", find: "kept until you tap Stop notifications or your browser drops it", replace: "kept for ever", why: "the privacy page no longer says how long the browser address is kept" },
        { file: "privacy.html", find: "a browser address, not your name, e-mail or phone", replace: "not personal data", why: "the privacy page says the address is not personal data" },
        { file: "push-config.json", find: '"api": ""', replace: '"api": "https://push.example.test"', why: "the address is set while _headers does not list it (the build must refuse)" },
        { file: "tools/build.mjs", find: 'if (!pushApi) s = s.replace(PUSH_BLOCK, "");', replace: 'if (!pushApi) s = s.replace(/<!--\\/?push-optin-->/g, "");', why: "the block is published even though the address is empty" },
        { file: "push-optin.js", find: "function mountAll() {", replace: "function mountAll() { try { Notification.requestPermission(); } catch (e) { /* x */ }", why: "the permission prompt opens on page load" },
        { file: "push-optin.js", find: "function mountAll() {", replace: "function mountAll() { try { fetch(document.querySelector('[data-push-optin]').getAttribute('data-push-api') + '/vapid-public'); } catch (e) { /* x */ }", why: "the page calls the notification service on load" },
        { file: "push-optin.js", find: "stop.hidden = false; // M4: always available, in every state, no condition", replace: "stop.hidden = state === 'idle';", why: "Stop notifications is hidden until the button was used" },
        { file: "index.html", find: 'data-push-site="home"', replace: 'data-push-site="console"', why: "the front page offers the console wording" }],
};

export const allPairs = (ids = Object.keys(MUTATIONS)) => ids.flatMap((id) => MUTATIONS[id].map((m, k) => ({ id, k, m })));
// "i/n" with whole numbers, 1 <= i <= n. Anything else throws.
export const parseShard = (v) => {
  const t = /^([1-9]\d{0,2})\/([1-9]\d{0,2})$/.exec(String(v ?? ""));
  if (!t || +t[1] > +t[2]) throw new Error(`bad --shard value ${JSON.stringify(v)}: use i/n with 1 <= i <= n, for example 2/4`);
  return { i: +t[1], n: +t[2] };
};
export const shardPairs = (pairs, { i, n }) => pairs.filter((_, idx) => idx % n === i - 1);

const hashDir = (d) => { const h = createHash("sha256"); const walk = (p) => { for (const f of readdirSync(p).sort()) { if (f === ".git" || f === "last-run.json" || f === "node_modules" || f === "dist") continue; const q = join(p, f); if (statSync(q).isDirectory()) walk(q); else h.update(f).update(readFileSync(q)); } }; walk(d); return h.digest("hex"); };

if (isMain(import.meta.url)) {
  const a = process.argv.slice(2);
  const only = a.includes("--only") ? a[a.indexOf("--only") + 1].split(",") : Object.keys(MUTATIONS);
  let pairs = allPairs(only);
  if (a.includes("--shard")) {
    let sh; try { sh = parseShard(a[a.indexOf("--shard") + 1]); } catch (e) { console.error(e.message); process.exit(2); }
    pairs = shardPairs(allPairs(), sh);
    if (a.includes("--only")) pairs = pairs.filter((p) => only.includes(p.id));
    console.log(`shard ${sh.i}/${sh.n}: ${pairs.length} of ${allPairs().length} breaks`);
  }
  if (!pairs.length) { console.error("no break to run: refusing to pass with nothing run"); process.exit(2); }
  execFileSync(process.execPath, [join(SITE, "tools", "build.mjs")], { cwd: SITE, stdio: "inherit" });
  const before = hashDir(SITE);
  const chrome = await launchChrome();
  let stayedGreen = 0, invalid = 0, red = 0; const baselines = {};
  try {
    for (const { id, m } of pairs) {
      const tmp = mkdtempSync(join(tmpdir(), "home-falsify-"));
      try {
        cpSync(SITE, tmp, { recursive: true, filter: (s) => !/[\\/]\.git([\\/]|$)/.test(s) && !/[\\/]tests([\\/]|$)/.test(s) && !/[\\/](node_modules|dist)([\\/]|$)/.test(s) });
        const p = join(tmp, m.file); let src = readFileSync(p, "utf8").replace(/\r\n/g, "\n");
        if (!src.includes(m.find)) { console.log(`INVALID ${id}: text to break not found in ${m.file}: ${m.find.slice(0, 50)}`); invalid++; continue; }
        src = m.all ? src.split(m.find).join(m.replace) : src.replace(m.find, m.replace);
        writeFileSync(p, src);
        // build the broken copy the way production does; a build that refuses is a red result too (that is the gate doing its job)
        let refused = "";
        try { execFileSync(process.execPath, [join(tmp, "tools", "build.mjs")], { cwd: tmp, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }); } catch (e) { refused = String(e.stderr || e.message).split("\n")[0]; }
        if (refused) { red++; console.log(`RED (good)  ${id}  ${m.why}  -> the build refused: ${refused}`); continue; }
        if (!baselines[id]) { const [b] = await runCases([id], join(SITE, "dist"), chrome.browser); baselines[id] = new Set(b.failed.map((f) => f.name)); if (b.failed.length) console.log(`note ${id}: the clean site already fails ${b.failed.length} check(s) (${[...baselines[id]].slice(0, 2).join(" ; ")}); a mutation counts only if it adds a NEW failure`); }
        const [r0] = await runCases([id], join(tmp, "dist"), chrome.browser);
        const r = { ...r0, failed: r0.failed.filter((f) => !baselines[id].has(f.name)) };
        if (r.failed.length) { red++; console.log(`RED (good)  ${id}  ${m.why}  -> ${r.failed.length} of ${r.checks} checks failed, e.g. "${r.failed[0].name}"`); }
        else { stayedGreen++; console.log(`STAYED GREEN (bad)  ${id}  ${m.why}`); }
      } finally { rmSync(tmp, { recursive: true, force: true }); }
    }
  } finally { await chrome.close(); }
  const after = hashDir(SITE);
  console.log(`\n${red} went red, ${stayedGreen} stayed green, ${invalid} invalid; real folder untouched: ${before === after}`);
  process.exit(stayedGreen || invalid || before !== after ? 1 : 0);
}
