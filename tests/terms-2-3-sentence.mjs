// Home 2.6.6: the Terms page carries the approved Terms 2.3 sentence (plain Node, no browser, no packages).
// Run: node tests/terms-2-3-sentence.mjs
// The sentence is copied word for word from Corporate Housie (Tambola): apps/web/public/terms.html:54
// (master bb62e924049f, section 2.3 "Credit instead of a refund"). Do not paraphrase it here.
// Keep TERMS_2_3 identical to tests/refund-words.mjs, which allows this one sentence as the owner's wording.
// This test fails if the exact sentence is missing from the source /terms page or from the built /terms page.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const TERMS_2_3 = "A game that is stopped because it is outside these terms (section 8): the payment stays as credit.";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
let n = 0;
const ok = (name) => { n++; console.log("PASS " + name); };

// self-check: a paraphrase of the sentence does not count as the exact sentence
assert.equal("A game that is stopped because it is outside these terms (section 8): the payment stays as credit.".includes(TERMS_2_3), true);
assert.equal("A stopped game keeps the payment as credit.".includes(TERMS_2_3), false);
ok("self-check: the exact-match test rejects a paraphrase");

const src = readFileSync(join(root, "terms.html"), "utf8");
assert.equal(src.split(TERMS_2_3).length - 1, 1, "source terms.html must carry the sentence exactly once");
ok("source: /terms (terms.html) carries the approved section 2.3 sentence, exactly once");

execFileSync(process.execPath, [join(root, "tools/build.mjs")], { cwd: root, stdio: "pipe" });
const built = readFileSync(join(root, "dist", "terms.html"), "utf8");
assert.ok(built.includes(TERMS_2_3), "built dist/terms.html lacks the approved section 2.3 sentence");
ok("built site: dist/terms.html carries the same sentence");

// Home 2.6.6 (audit round 2): the two cases are separate sentences, the section 8 pointer names the Housie Terms with a link,
// and Bingo is named as covered. Checked in the source page only (the built page is generated from it).
assert.equal(src.includes('href="https://housie.corporatetambola.com/terms">Housie Terms</a>'), true, "source must link the Housie Terms for section 8");
assert.equal(src.split("The same applies to Bingo.").length - 1, 2, "source must say twice that the same applies to Bingo (cancelled and stopped cases)");
assert.equal(src.includes("A paid game can be cancelled until its start time. It then stays with the Organizer as Moneypenny Credits for a new game of the same kind, in the same currency, within the same 365 days from the date of payment. Unused Moneypenny Credits lapse at the end of day 365, and an e-mail is sent before it lapses."), true, "cancelled-game case carries the Housie 2.3 wording");
assert.equal(src.includes("IT Services is the software provider only. It does not organize, conduct or take part in any game. Prizes, if any, are the Organizer's own."), true, "game rules line carries the Housie 1.1 and 8.4 wording");
ok("source: two cases separate, section 8 linked to the Housie Terms, Bingo named");

console.log(`\nterms-2-3-sentence: ${n} checks passed`);
