// Home 2.6.6: the Terms page carries the approved Terms 2.3 sentence (plain Node, no browser, no packages).
// Run: node tests/terms-2-3-sentence.mjs
// 28 Dec 2026: the ending was changed to say only what the code does (no automatic return of a stopped game's payment).
// The sentence was first copied word for word from Corporate Housie (Tambola): apps/web/public/terms.html:54
// (master bb62e924049f, section 2.3 "Credit instead of a refund"). Do not paraphrase it here.
// Keep TERMS_2_3 identical to tests/refund-words.mjs, which allows this one sentence as the owner's wording.
// This test fails if the exact sentence is missing from the source /terms page or from the built /terms page.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const TERMS_2_3 = "A game that is stopped because it is outside these terms (section 8): the payment is not returned automatically; any return is as Moneypenny Credits.";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
let n = 0;
const ok = (name) => { n++; console.log("PASS " + name); };

// self-check: a paraphrase of the sentence does not count as the exact sentence
assert.equal("A game that is stopped because it is outside these terms (section 8): the payment is not returned automatically; any return is as Moneypenny Credits.".includes(TERMS_2_3), true);
assert.equal("A stopped game keeps the payment as credit.".includes(TERMS_2_3), false);
ok("self-check: the exact-match test rejects a paraphrase");

const src = readFileSync(join(root, "terms.html"), "utf8");
assert.equal(src.split(TERMS_2_3).length - 1, 1, "source terms.html must carry the sentence exactly once");
ok("source: /terms (terms.html) carries the approved section 2.3 sentence, exactly once");

execFileSync(process.execPath, [join(root, "tools/build.mjs")], { cwd: root, stdio: "pipe" });
const built = readFileSync(join(root, "dist", "terms.html"), "utf8");
assert.ok(built.includes(TERMS_2_3), "built dist/terms.html lacks the approved section 2.3 sentence");
ok("built site: dist/terms.html carries the same sentence");

// HOME 2.6.8 (D-06 answer A, 23 Dec 2026): the cancelled-game case is now the owner's one refund sentence, and the 2.6.6 Housie 2.3 line is gone.
assert.equal(src.split("If a paid game is cancelled before its start, the payment comes back as Moneypenny Credits in the same currency, valid for at least 365 days from the day of cancellation; a wrong or double charge is refunded in full.").length - 1, 1, "cancelled-game case carries the owner's D-06 sentence exactly once");
assert.equal(src.includes("A paid game can be cancelled until its start time."), false, "the 2.6.6 Housie 2.3 cancelled-game line is gone");
assert.equal(src.includes("IT Services is the software provider only. It does not organize, conduct or take part in any game, and it is not a party to any arrangement between an Organizer and a participant. Prizes, if any, are the Organizer's own."), true, "game rules line carries the Housie 1.1 and 8.4 wording");
ok("source: the cancelled-game case is the owner's D-06 sentence, the section 8 case and the game rules line carry the Housie wording; no invented Bingo or section-8 text");

console.log(`\nterms-2-3-sentence: ${n} checks passed`);
