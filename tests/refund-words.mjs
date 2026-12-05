// Refund words (version 2.6.4, owner ruling 5 Dec 2026). No browser, no packages: plain Node.  Run: node tests/refund-words.mjs
// The owner's chain for games: any website / any product -> console -> Moneypenny -> IT Services by Rajat Agarwal -> Razorpay.
// A cancelled paid game comes back as Moneypenny games credit, valid for 365 days, ending at the end of the 365th day.
// This test fails if the owner's sentence is missing from the Payments part of /terms (source and built), if the old
// "stays with the game as credit" wording is back in any source or built text file (pages, llms.txt, version.json notes),
// or if any page or llms.txt talks about a cancelled game and credit without the owner's sentence.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const REFUND_LINE = "If you cancel a paid game before it starts, your payment comes back as Moneypenny games credit, valid for 365 days. Unused credit ends at the end of the 365th day.";
export const OLD_WORDS = [/stays with the game as credit/i, /as credit for 365 days/i];

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const TEXT = /\.(html|js|xml|txt|svg|webmanifest|json)$/;
const SKIP = new Set([".git", "node_modules", "tests", "docs", "tools"]);
const walk = (d) => readdirSync(d).flatMap((n) => (SKIP.has(n) ? [] : statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));
const shown = (html) => html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ");
const payments = (html) => { const m = html.match(/<h2 id="payments">[\s\S]*?<\/section>/); return m ? shown(m[0]) : ""; };
let n = 0; const ok = (name) => { n++; console.log("PASS " + name); };

/** problems in one folder (source root or dist) */
export function problems(dir) {
  const out = [];
  const termsPath = join(dir, "terms.html");
  if (!existsSync(termsPath)) out.push("terms.html missing");
  else if (!payments(readFileSync(termsPath, "utf8")).includes(REFUND_LINE)) out.push("terms.html Payments part lacks the owner's refund sentence");
  for (const p of walk(dir)) {
    if (!TEXT.test(p) || /package(-lock)?\.json$/.test(p)) continue;
    const raw = readFileSync(p, "utf8");
    for (const re of OLD_WORDS) if (re.test(raw)) out.push(p.slice(dir.length + 1) + ": old wording " + re);
    if (/\.(html|txt)$/.test(p)) {
      const t = p.endsWith(".html") ? shown(raw) : raw.replace(/\s+/g, " ");
      if (/cancel/i.test(t) && /\bcredit\b/i.test(t.replace(/Moneypenny Credits/g, "")) && !t.includes(REFUND_LINE)) out.push(p.slice(dir.length + 1) + ": talks of cancel and credit without the owner's sentence");
    }
  }
  return out;
}

// self-check: the checker goes red on planted wordings
{
  const terms = readFileSync(join(root, "terms.html"), "utf8");
  assert.ok(!payments(terms.replace(REFUND_LINE, "A cancelled paid game stays with the game as credit for 365 days.")).includes(REFUND_LINE)); ok("self-check: the Payments reader sees a missing sentence");
  assert.ok(OLD_WORDS.some((re) => re.test("A cancelled paid game stays with the game as credit for 365 days."))); ok("self-check: the old wording is caught");
}

const src = problems(root);
assert.deepEqual(src, [], "source:\n" + src.join("\n")); ok("source: /terms Payments carries the owner's sentence; no old credit wording in any page, llms.txt or version.json");

execFileSync(process.execPath, [join(root, "tools/build.mjs")], { cwd: root, stdio: "pipe" });
const built = problems(dist);
assert.deepEqual(built, [], "dist:\n" + built.join("\n")); ok("built site: the same, including /changes and /version.json");

console.log(`\nrefund-words: ${n} checks passed`);
