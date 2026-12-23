// Refund words (version 2.6.4, owner ruling 5 Dec 2026; BOSS wording decision 5 Dec 2026).
// Home 2.6.6 (live, DEC-P05-004, 12 Dec 2026): the cancelled-game sentences are the live Housie 2.3 wording, word for word.
// Merge 23 Dec 2026: the live line wins over the 21 Dec non-refund wording (PR 27), which was never deployed.
// HOME 2.6.8 (CHG-HOME-20261223-002, owner answer A on D-06, 23 Dec 2026): ONE refund sentence on every site. The three Housie 2.3
// cancelled-game sentences of 2.6.6 are replaced by the owner's fixed sentence (REFUND_LINE below), and are now banned like the older wordings.
// No browser, no packages: plain Node.
// Run: node tests/refund-words.mjs
// The owner's chain for games: any website / any product -> console -> Moneypenny -> IT Services by Rajat Agarwal -> Razorpay.
// A cancelled paid game comes back as Moneypenny Credits (the only allowed name, 4 Dec order, T20/T31), valid for 365 days,
// ending at the end of the 365th day.
// This test fails if:
//  - the owner's sentence is missing from the Payments part of /terms (source and built);
//  - the old "stays with the game as credit" wording is back in any source or built text file;
//  - ANY sentence on any page, in llms.txt or in a version.json note speaks of a refund, money back, cancelling, expiry,
//    validity or credit(s) (other than the plain name "Moneypenny Credits") and is not the owner's sentence or one of the
//    few listed pointer sentences (links to the refund policy, the /changes note that points to /terms).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** the approved Terms 2.3 sentence, copied from Corporate Housie (Tambola) apps/web/public/terms.html:54; kept identical to tests/terms-2-3-sentence.mjs */
export const TERMS_2_3 = "A game that is stopped because it is outside these terms (section 8): the payment stays as credit.";
/** the owner's fixed refund sentence (decision pack D-06, answer A, 23 Dec 2026), word for word; home is a game site, so "with the game" */
export const REFUND_LINE = "A cancelled or unused amount stays with the game as credit for 365 days; a wrong or double charge is refunded in full.";
// merge 23 Dec 2026: the two older 5 Dec phrases stay banned too (they were added on the default branch on 21 Dec and do not clash with the live 2.6.6 text)
// HOME 2.6.8: the owner's D-06 sentence itself says "stays with the game as credit for 365 days", so the two 21 Dec bans on those words are
// narrowed to the 5 Dec line they were written for ("A cancelled paid game stays with the game ..."), and the 2.6.6 Housie 2.3 sentences are banned.
export const OLD_WORDS = [/cancelled paid game stays with the game/i, /Moneypenny games credit/i, /comes back as Moneypenny Credits/i, /Unused credits end at the end/i,
  /can be cancelled until its start time/i, /stays with the Organizer as Moneypenny Credits/i, /lapse at the end of day 365/i];
/** words that make a sentence a refund or credit sentence */
export const REFUND_TALK = /\b(refund\w*|money back|repaid|repay\w*|reimburs\w*|cancel\w*|expir\w*|unused|valid for|returned to you|comes? back as|credits?)\b/i;
/** sentences that only point to where the refund rule lives; they make no refund or credit promise of their own */
export const POINTERS = [
  "Refunds and terms",
  "The refund policy is kept on the Corporate Housie (Tambola) site.",
  "Refund policy",
  "See the prices or read the refund policy.",
  "The Terms page now says in plain words what happens to your payment if you cancel a paid game before it starts.",
  // HOME 2.6.9 (CHG-HOME-20261224-001, WO-06, owner answer A on D-14): /terms is now the ONE legal document. Its part names (copied from the
  // Housie 1.17.0 document "Terms, Policies and Game Rules") name the place of the payment rule; they make no promise of their own.
  "Payments and Credit", // the part heading "2. Payments and Credit" and its line in the contents (the reader cuts after "2.")
  "2.3 Credit instead of a refund",
];
/** HOME 2.6.9: the two Housie 1.17.0 section 2.4 sentences on /terms that say HOW a payment that failed is handled and HOW the owner's refund
 *  ("a wrong or double charge is refunded in full") is asked for and started. They add no refund case of their own. Allowed only on terms.html. */
export const TERMS_2_4 = [
  "If a payment fails or is cancelled, nothing is charged, the game stays unpaid and can be paid for again later.",
  "An approved refund is started within 7 working days to the original payment method.",
];

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const TEXT = /\.(html|js|xml|txt|svg|webmanifest|json)$/;
const SKIP = new Set([".git", "node_modules", "tests", "docs", "tools", "dist"]);
const walk = (d) => readdirSync(d).flatMap((n) => (SKIP.has(n) ? [] : statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));
const shown = (html) => html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<\/?(a|span|strong|em|b|i|abbr)\b[^>]*>/gi, "").replace(/<(h[1-6]|li|p|td|th|tr|div|section|ul)\b[^>]*>/gi, "\n").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
const payments = (html) => { const m = html.match(/<h2 id="payments">[\s\S]*?<\/section>/); return m ? shown(m[0]).replace(/\s+/g, " ") : ""; };
/** split text into sentences, keeping the owner's two-sentence line whole */
const sentences = (text) => text.split(REFUND_LINE).flatMap((part, i, all) => [...part.split(/\n+|(?<=[.!?])\s+/), ...(i < all.length - 1 ? [REFUND_LINE] : [])]).map((s) => s.replace(/\s+/g, " ").trim()).filter(Boolean);
/** the refund or credit sentences in a text that are neither the owner's line nor a listed pointer */
// HOME 2.6.8 (D-06): the 2.6.6 Housie 2.3 cancelled-game sentences are gone; only the owner's one sentence (and the section 8 line) is allowed.
export const strayRefundSentences = (text) => sentences(text).filter((s) => s !== REFUND_LINE && s !== TERMS_2_3 && !POINTERS.includes(s) && REFUND_TALK.test(s.split("Moneypenny Credits").join(" ")));
let n = 0; const ok = (name) => { n++; console.log("PASS " + name); };

/** problems in one folder (source root or dist) */
export function problems(dir) {
  const out = [];
  const termsPath = join(dir, "terms.html");
  if (!existsSync(termsPath)) out.push("terms.html missing");
  else if (!payments(readFileSync(termsPath, "utf8")).includes(REFUND_LINE)) out.push("terms.html Payments part lacks the owner's refund sentence");
  for (const p of walk(dir)) {
    if (!TEXT.test(p) || /package(-lock)?\.json$/.test(p)) continue;
    const rel = p.slice(dir.length + 1).replace(/\\/g, "/");
    const raw = readFileSync(p, "utf8");
    for (const re of OLD_WORDS) if (re.test(raw)) out.push(rel + ": old wording " + re);
    let texts = [];
    if (rel.endsWith(".html")) texts = [shown(raw)];
    else if (rel === "llms.txt") texts = [raw];
    else if (rel === "version.json") texts = (JSON.parse(raw).changes || []).map((c) => c.what);
    // HOME 2.6.9: the two section 2.4 "how" sentences are allowed on the legal document only, nowhere else
    for (const t of texts) for (const s of strayRefundSentences(t)) if (!(rel === "terms.html" && TERMS_2_4.includes(s))) out.push(rel + ": a refund or credit sentence that is not the owner's: " + JSON.stringify(s));
  }
  return out;
}

// self-checks: the checkers go red on planted wordings, and stay quiet on the allowed ones
{
  const terms = readFileSync(join(root, "terms.html"), "utf8");
  assert.ok(!payments(terms.replace(REFUND_LINE, "A cancelled paid game stays with the game as credit for 365 days.")).includes(REFUND_LINE)); ok("self-check: the Payments reader sees a missing sentence");
  assert.ok(OLD_WORDS.some((re) => re.test("A cancelled paid game stays with the game as credit for 365 days."))); ok("self-check: the old wording is caught");
  for (const bad of ["Refunds are made within 7 days.", "You get your money back if the game does not start.", "A cancelled game keeps its credit.", "Unused Moneypenny Credits expire after a year.", "Moneypenny Credits are valid for 180 days."])
    assert.equal(strayRefundSentences("Some text. " + bad + " More text.").length, 1, bad);
  ok("self-check: five planted refund or credit sentences (refund, money back, cancelled credit, expiry, validity) are each caught");
  assert.deepEqual(strayRefundSentences("Bigger games are paid in the console with Moneypenny Credits. " + REFUND_LINE + " Refund policy"), []); ok("self-check: the pay line, the owner's line and a pointer pass");
  // HOME 2.6.8: the 2.6.6 Housie 2.3 cancelled-game line (on live 2.6.6) is caught, so the old line cannot come back unseen
  const LIVE_266 = "A paid game can be cancelled until its start time. It then stays with the Organizer as Moneypenny Credits for a new game of the same kind, in the same currency, within the same 365 days from the date of payment. Unused Moneypenny Credits lapse at the end of day 365, and an e-mail is sent before it lapses.";
  assert.ok(OLD_WORDS.some((re) => re.test(LIVE_266)), "blind: the 2.6.6 line is not an old wording"); assert.equal(strayRefundSentences(LIVE_266).length, 2, "blind: the 2.6.6 cancel and lapse sentences are not caught as stray"); // the middle one is caught by OLD_WORDS
  assert.ok(!OLD_WORDS.some((re) => re.test(REFUND_LINE)), "the owner's sentence must not be banned by an old-words pattern");
  // HOME 2.6.9: the two section 2.4 sentences are still caught as stray everywhere; only problems() lets them pass, and only on terms.html
  for (const s of TERMS_2_4) assert.equal(strayRefundSentences(s).length, 1, "blind: a section 2.4 sentence is not seen: " + s);
  ok("self-check: the 2.6.6 cancelled-game line is caught (old words, and its cancel and lapse sentences as stray); the owner's D-06 sentence is not");
}

const src = problems(root);
assert.deepEqual(src, [], "source:\n" + src.join("\n")); ok("source: /terms Payments carries the owner's sentence; no other refund or credit sentence in any page, llms.txt or version.json note");

execFileSync(process.execPath, [join(root, "tools/build.mjs")], { cwd: root, stdio: "pipe" });
const built = problems(dist);
assert.deepEqual(built, [], "dist:\n" + built.join("\n")); ok("built site: the same, including /changes and /version.json");

console.log(`\nrefund-words: ${n} checks passed`);
