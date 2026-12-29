// CORP_TAMBOLA home 2.6.9 (CHG-HOME-20261224-001, work order WO-06, 24 Dec 2026). Purpose: prove that /terms is the ONE legal document.
// Owner answers A of 23 Dec 2026: D-14 (one document at home /terms, old pages redirected), D-15 (retention table), D-06 (one refund
// sentence), D-18 (invoice line "GST is not applicable"), D-19 (betting clause kept; court seat "New Delhi, India" in the legal document only).
// Plain Node, no browser, no packages. Run: node tests/legal-document-2026-12-24.mjs   (it builds dist/ first, like the other plain checks)
// What it proves, in plain words (each group also proves it sees a planted break, so a blind check fails loudly):
//   REG-S1323, REG-S0494: /terms answers 200 in the test server and carries the nine parts, in order, each at its stable address (#id).
//   REG-S1339: the privacy part is headed exactly "Privacy and Data".
//   REG-S1324: every old legal address in _redirects answers 301 to a part of /terms that exists; /terms and /privacy are never redirected.
//   REG-S0907: the anchors the game sites link to (terms, privacy, payments, processors, game-rules, acceptable-use, and the Housie part names) exist.
//   REG-S0502: the companies part names Cloudflare, Resend, Razorpay and the public source of random values used for draws.
//   REG-S0466: the retention table is the owner's D-15 table: participants 24 hours, winners and who-played record 365 days, payer and invoices
//     as the law requires, and the timer word is "auto-deleted".
//   REG-S1335, REG-S1336, REG-S1329, REG-S1330, REG-S0500: the betting clause, the court seat, the protective clauses, the Acts and the
//     judgments with their citations, and "GST is not applicable", each word for word; "New Delhi" is in the legal document only, in 1.5 only.
//   The mark १३९ is on /terms with lang=hi, translate=no and class notranslate; no tick box or Accept button is on /terms.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { startServer } from "./lib.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const read = (d, f) => readFileSync(join(d, f), "utf8");
// the words a visitor reads: comments and tags out, entities plain
const shown = (html) => html.replace(/<!--[\s\S]*?-->/g, " ").replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&rsquo;/g, "’").replace(/&ldquo;|&rdquo;/g, '"').replace(/\s+/g, " ");
let n = 0, failed = 0;
const group = (name, fn) => { try { fn(); n++; console.log("PASS " + name); } catch (e) { failed++; console.log("FAIL " + name + "\n     " + String(e && e.message).split("\n")[0]); } };

/** what is wrong with the mark on one page (the same rule as tests/audit-fails-2026-12-23.mjs, which cannot be imported: it runs on import) */
const markProblems = (html) => { const tags = html.match(/<div class="mark139[ "][^>]*>/g) || []; if (tags.length !== 1) return [tags.length + " marks"]; return [/\slang="hi"/, /\stranslate="no"/, /\sclass="[^"]*\bnotranslate\b/].filter((re) => !re.test(tags[0])).map(String); };
/** the nine parts of the one document, in order: [id, heading] (the Housie 1.17.0 part names) */
export const PARTS = [["terms", "1. Terms and Conditions"], ["payments", "2. Payments and Credit"], ["privacy", "3. Privacy and Data"], ["retention", "4. Data retention"], ["cookies", "5. Cookies and navigation data"], ["processors", "6. Companies that help run the service"], ["grievance", "7. Grievance and contact"], ["acceptable-use", "8. Acceptable use and Legal Disclaimer"], ["game-rules", "9. Game rules"]];
/** the smaller parts (h3), the same addresses as the Housie 1.17.0 document where the part exists there; the game sites may link to any of them */
export const SUBPARTS = ["terms-what", "terms-who-plays", "terms-free-play", "terms-agree", "terms-law", "payments-what", "payments-who", "payments-credit", "payments-wrong", "privacy-short", "privacy-kept", "privacy-use", "privacy-after", "privacy-rights", "privacy-laws", "retention-table", "cookies-storage", "cookies-navigation", "cookies-this-website", "processors-companies", "processors-terms", "grievance-officer", "acceptable-use-use", "acceptable-use-stop", "acceptable-use-provider", "acceptable-use-prizes", "acceptable-use-availability", "acceptable-use-liability", "acceptable-use-ip", "game-rules-common", "game-rules-tambola", "game-rules-bingo", "game-rules-luckydraw"];
/** the old legal addresses (both spellings) and the part each one forwards to (the same map as the game sites' own redirects) */
export const OLD = { "/legal": "terms", "/legal-position": "acceptable-use", "/refund-policy": "payments", "/cookies": "cookies", "/retention": "retention", "/dpa": "processors", "/subprocessors": "processors", "/trust": "terms" };
/** sentences that must be on /terms word for word (owner's fixed lines and the approved Housie 1.17.0 clauses) */
export const EXACT = {
  refund: "If a paid game is cancelled before its start, the payment comes back as Moneypenny Credits in the same currency, valid for at least 365 days from the day of cancellation; a wrong or double charge is refunded in full.",
  section8: "A game that is stopped because it is outside these terms (section 8): no payment comes back automatically; any return is as Moneypenny Credits.",
  gst: "An invoice is issued for each payment. GST is not applicable.",
  betting: "The Organizer follows the law that applies to the game, charges no participant anything, links no game to betting, pooling of money or side bets, shares game links only with the people invited, and does not interfere with the fairness, randomness or sealed data of the software.",
  seat: "Indian law applies. A dispute is first raised with the Grievance Officer (section 7). If it is not settled within 30 days, it goes to a sole arbitrator seated in New Delhi, India, in English, under the Arbitration and Conciliation Act, 1996. The courts in New Delhi, India have exclusive jurisdiction.",
  provider: "IT Services is the software provider only. It does not organize, conduct or take part in any game, and it is not a party to any arrangement between an Organizer and a participant.",
  liability: "To the extent the law permits, the total liability of Rajat Agarwal and IT Services by Rajat Agarwal to an Organizer for any claim about a game is limited to the fee paid for that game.",
  shreya: "This follows section 79 of the Information Technology Act, 2000 as read in Shreya Singhal v. Union of India, (2015) 5 SCC 1.",
  puttaswamy: "in line with Justice K.S. Puttaswamy (Retd.) v. Union of India, (2017) 10 SCC 1.",
  tax: "under section 393(3), Table Sl. No. 1 of the Income-tax Act, 2025 (formerly section 194B of the Income-tax Act, 1961)",
  copyright: "The software (a computer programme under section 2(ffc) of the Copyright Act, 1957)",
  agree: "The agreement is electronic and is valid as such under section 10A of the Information Technology Act, 2000.",
  helpers: "Cloudflare hosts the website and keeps the database in its Asia-Pacific region. Resend sends the service's e-mail: to Organizers, Hosts and Co-hosts, a Lucky Draw result to a winner, and messages to Refer & earn partners and Help Desk invitees. Cloudflare's e-mail service may be used as a back-up. Razorpay takes the Organizer's payment, and the IT Services payment service records each payment for the invoice.",
  beacon: "A public source of random values is used for draws",
  // audit round 1 of PR 33 (24 Dec 2026): the merged Lucky Draw 1.7.2 sentences, word for word
  report: "An e-mail with a link to the game report is sent to the Organizer and the Hosts within 3 hours after the game.",
  indemnity: "The Organizer holds IT Services and Rajat Agarwal harmless from any claim, loss or cost that arises from the Organizer's content, invitation lists, prizes, tax or use that is outside these terms, to the extent permitted by the Indian Contract Act, 1872.",
};
/** statements the games' code does not keep, or extra refund statements beside the owner's one sentence (audit of PR 33, round 1): never on /terms */
export const NOT_TRUE = ["No other participant details are asked for", "No mobile number or e-mail address is taken or kept", "All information about participants is deleted within 24 hours", "and is not stored", "the report is not stored", "no row for any individual participant", "24, 36 and 72 hours", "after a bounce", "Game settings, prizes, time and the result summary", "Game pages are never tracked", "before paying", "played with only an employee ID", "joins with an employee ID", "Only the people invited can join", "join with an employee ID only", "The who-played record", "Credit instead of a refund", "An approved refund is started", "keeps its time", "section 2 applies", "You can change your answer"];
/** the owner's retention table (D-15 answer A, rule v1.2): [what, how long, then] rows that must be in the table */
export const D15 = [["Participant data, codes, invitation records and requests", "Within 24 hours after the game ends", "Auto-deleted"], ["The winners' record: who won which prize place", "365 days", "Auto-deleted"], ["A winner's joining details, and any the winner corrects or confirms", "365 days", "Auto-deleted"], ["The game log, by ticket or card number, with no names or mobile numbers", "365 days", "Auto-deleted"], ["Payer details and invoices", "As the law requires", "Billing records are kept as the law requires."], ["Bounced or blocked address, shortened and scrambled", "Up to 365 days", "Auto-deleted"]];

/** what is wrong with one /terms page; [] when it is right */
export function termsProblems(html) {
  const bad = [];
  const h2 = [...html.matchAll(/<h2 id="([^"]+)">([^<]*)<\/h2>/g)].map((m) => [m[1], m[2]]);
  if (JSON.stringify(h2) !== JSON.stringify(PARTS)) bad.push("the parts are " + JSON.stringify(h2));
  for (const id of SUBPARTS) if (!new RegExp('<h3 id="' + id + '">').test(html)) bad.push("no part #" + id);
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  if (new Set(ids).size !== ids.length) bad.push("an id is used twice");
  if (/Data and privacy<\/h|Privacy and data<\/h/.test(html)) bad.push('a heading says "Data and privacy" or "Privacy and data"');
  const t = shown(html);
  for (const [k, s] of Object.entries(EXACT)) if (!t.includes(s)) bad.push("missing, word for word: " + k);
  if (t.split(EXACT.refund).length !== 2) bad.push("the refund sentence is not there exactly once");
  for (const w of NOT_TRUE) if (t.includes(w)) bad.push("a statement the code does not keep, or an extra refund statement: " + w);
  if (!/<h3 id="payments-credit">2\.3 Credit<\/h3>/.test(html)) bad.push('the 2.3 heading is not "2.3 Credit" (merged Bingo 1.9.3)');
  const part = (id) => { const m = html.match(new RegExp('<h2 id="' + id + '">[\\s\\S]*?</section>')); return m ? shown(m[0]) : ""; };
  if (!part("payments").includes(EXACT.refund) || !part("payments").includes(EXACT.gst)) bad.push("the refund or GST line is not in Payments and Credit");
  if (!part("acceptable-use").includes(EXACT.betting)) bad.push("the betting clause is not in Acceptable use");
  if (!["Cloudflare", "Resend", "Razorpay", EXACT.beacon].every((w) => part("processors").includes(w))) bad.push("a company is missing from Companies that help run the service");
  // the D-15 table
  const table = (html.match(/<h2 id="retention">[\s\S]*?<\/table>/) || [""])[0];
  const rows = [...table.matchAll(/<tr><td>([\s\S]*?)<\/tr>/g)].map((m) => [...("<td>" + m[1]).matchAll(/<td>(?:<span class="lab">[^<]*<\/span>)?([^<]*)<\/td>/g)].map((x) => x[1]));
  for (const r of D15) if (!rows.some((x) => JSON.stringify(x) === JSON.stringify(r))) bad.push("retention row missing: " + r[0]);
  if (/\bWithin 24 hours\b/.test(rows.filter((x) => /winner|game log/i.test(x[0])).map((x) => x[1]).join(" "))) bad.push("a winners or who-played row says 24 hours");
  if (!rows.length || rows.some((x) => x[2] !== "Auto-deleted" && x[2] !== "Deleted" && x[2] !== "Billing records are kept as the law requires." && x[2] !== "Kept with the Game ID")) bad.push("a row ends in a word other than Auto-deleted or Deleted");
  // the seat only in 1.5
  const law = (html.match(/<h3 id="terms-law">[\s\S]*?<h2 /) || [""])[0];
  if ((t.match(/New Delhi/g) || []).length !== 2 || (shown(law).match(/New Delhi/g) || []).length !== 2) bad.push('"New Delhi" is not exactly in 1.5 Law and disputes');
  if (/type="checkbox"|\btick\b|\bI accept\b|>Accept</i.test(html.replace(/<!--[\s\S]*?-->/g, ""))) bad.push("a tick box or Accept button");
  if (/\+91|tel:/.test(html)) bad.push("a phone number on /terms (the mobile is only on /contact; owner answer A on D-16)");
  return bad;
}
/** what is wrong with _redirects; [] when it is right */
export function redirectProblems(text, termsHtml) {
  const bad = [], lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#")).map((l) => l.split(/\s+/));
  const ids = new Set([...termsHtml.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  for (const [from, sec] of Object.entries(OLD)) for (const p of [from, from + ".html"]) {
    const l = lines.find((x) => x[0] === p);
    if (!l) bad.push(p + " has no redirect");
    else if (l[1] !== "/terms#" + sec || l[2] !== "301") bad.push(p + " goes to " + l.slice(1).join(" ") + ", not /terms#" + sec + " 301");
  }
  for (const l of lines) {
    const id = (l[1] || "").split("#")[1];
    if (!/^\/terms#/.test(l[1] || "") || !ids.has(id)) bad.push(l[0] + ": target " + l[1] + " is not a part of /terms");
    if (["/terms", "/terms.html", "/privacy", "/privacy.html", "/", "/index.html"].includes(l[0])) bad.push(l[0] + " must not be redirected");
  }
  return bad;
}

execFileSync(process.execPath, [join(root, "tools/build.mjs")], { cwd: root, stdio: "pipe" }); // dist/ as shipped

group("the one document: nine parts in order at stable addresses, every smaller part, the exact owner and Housie lines, the D-15 table, the seat in 1.5 only, no tick box, no phone (source and build)", () => {
  for (const d of [root, dist]) assert.deepEqual(termsProblems(read(d, "terms.html")), [], d === root ? "source" : "dist");
  // self-check: the 2.6.8 page (old heading "Privacy and data", no retention part) and planted breaks are each caught
  const t = read(root, "terms.html");
  assert.ok(termsProblems(t.replace('<h2 id="privacy">3. Privacy and Data</h2>', '<h2 id="privacy">3. Privacy and data</h2>')).length >= 1, "blind: heading");
  assert.ok(termsProblems(t.replace('id="game-rules-bingo"', 'id="bingo"')).length >= 1, "blind: a part address");
  assert.ok(termsProblems(t.replace("pooling of money or side bets", "pooling of money")).length >= 1, "blind: betting clause");
  assert.ok(termsProblems(t.replace("<td><span class=\"lab\">How long</span>365 days</td><td><span class=\"lab\">Then</span>Auto-deleted</td></tr>\n<tr><td><span class=\"lab\">What</span>Payer", "<td><span class=\"lab\">How long</span>Within 24 hours after the game ends</td><td><span class=\"lab\">Then</span>Auto-deleted</td></tr>\n<tr><td><span class=\"lab\">What</span>Payer")).length >= 1, "blind: who-played row at 24 hours");
  assert.ok(termsProblems(t.replace("<h3 id=\"terms-what\">", "<p>The seat is New Delhi.</p><h3 id=\"terms-what\">")).length >= 1, "blind: New Delhi outside 1.5");
  assert.ok(termsProblems(t.replace("GST is not applicable.", "No GST.")).length >= 1, "blind: GST line");
  assert.ok(termsProblems(t.replace("<p>The Organizer can delete", "<p>Game pages are never tracked. The Organizer can delete")).length >= 1, "blind: a withdrawn statement");
  assert.ok(termsProblems(t.replace("A winner's joining details, and any the winner corrects or confirms", "Winner details")).length >= 1, "blind: the winner-details row");
  assert.ok(termsProblems(t.replace("</main>", '<input type="checkbox"></main>')).length >= 1, "blind: tick box");
});
// 24 Dec 2026: /privacy is not a second legal document. Its table is the /terms table, row for row, and it names /terms as the one document.
const tableRows = (html) => (html.match(/<tbody>[\s\S]*?<\/tbody>/) || [""])[0];
const privacyProblems = (priv, terms) => [
  ...(tableRows(priv) && tableRows(priv) === tableRows(terms) ? [] : ["the /privacy table is not the /terms retention table"]),
  ...(priv.includes('href="/terms#privacy"') ? [] : ["/privacy does not point to the one legal document"]),
  ...["48 hours", "answered within 30 days", "full privacy notice", "is the full text"].filter((w) => shown(priv).includes(w)).map((w) => "/privacy disagrees with /terms: " + w),
];
group("/privacy agrees with /terms: the same retention rows, /terms named as the one document, no second time limit (source and build)", () => {
  for (const d of [root, dist]) assert.deepEqual(privacyProblems(read(d, "privacy.html"), read(d, "terms.html")), [], d === root ? "source" : "dist");
  assert.ok(privacyProblems(read(root, "privacy.html").replace("No end date", "365 days"), read(root, "terms.html")).length === 1, "blind: one row differs");
});
group('"New Delhi" (the court seat, D-19) is on no other page, nor in llms.txt or a version note', () => {
  for (const d of [root, dist]) for (const f of readdirSync(d).filter((x) => x.endsWith(".html") && x !== "terms.html")) assert.doesNotMatch(read(d, f), /Delhi/i, f);
  assert.doesNotMatch(read(root, "llms.txt"), /Delhi/i, "llms.txt");
  assert.doesNotMatch(JSON.stringify(JSON.parse(read(root, "version.json")).changes), /Delhi/i, "version.json");
});
group("old legal addresses: each answers 301 to an existing part of /terms (both spellings); /terms and /privacy are pages, never redirected", () => {
  for (const d of [root, dist]) assert.deepEqual(redirectProblems(read(d, "_redirects"), read(d, "terms.html")), [], d === root ? "source" : "dist");
  assert.ok(redirectProblems("# none\n", read(root, "terms.html")).length === Object.keys(OLD).length * 2, "blind: no redirects");
  assert.ok(redirectProblems(read(root, "_redirects") + "\n/privacy /terms#privacy 301\n", read(root, "terms.html")).length === 1, "blind: /privacy redirected");
  assert.ok(redirectProblems(read(root, "_redirects").replace("/dpa /terms#processors 301", "/dpa /terms#dpa 301"), read(root, "terms.html")).length === 2, "blind: a target that is not a part");
});
group("the mark १३९ on /terms has lang=hi, translate=no and class notranslate (source and build)", () => {
  for (const d of [root, dist]) assert.deepEqual(markProblems(read(d, "terms.html")), [], d === root ? "source" : "dist");
});

// the test server answers like Cloudflare Pages: /terms is 200, an old address is 301 to its part
const srv = await startServer(dist);
try {
  const ok = await fetch(srv.base + "/terms", { redirect: "manual" });
  const body = await ok.text();
  group("test server: /terms answers 200 with the one document", () => { assert.equal(ok.status, 200); assert.ok(body.includes('<h2 id="privacy">3. Privacy and Data</h2>')); });
  const answers = [];
  for (const [from, sec] of Object.entries(OLD)) for (const p of [from, from + ".html"]) { const r = await fetch(srv.base + p, { redirect: "manual" }); answers.push([p, r.status, r.headers.get("location"), sec]); }
  group("test server: every old legal address answers 301 to its part of /terms", () => { for (const [p, st, loc, sec] of answers) { assert.equal(st, 301, p); assert.equal(loc, "/terms#" + sec, p); } });
  const priv = await fetch(srv.base + "/privacy", { redirect: "manual" });
  group("test server: /privacy is still a page (200), not redirected", () => assert.equal(priv.status, 200));
} finally { await srv.close(); }

console.log(`\n${n} groups passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
