// HOME 2.6.7 (CHG-HOME-20261223-001, 23 Dec 2026). The rows an independent audit marked FAIL at a3427830 and that this version fixes,
// re-applied on the live line (2.6.6, 7e873b11) after it was merged into the default branch.
// Plain Node, no browser, no packages. Run: node tests/audit-fails-2026-12-23.mjs   (it builds dist/ first, like the other plain checks)
// What it proves, in plain words:
//   REG-S0587, REG-S0653, REG-S0588, REG-S0465 (bar part): this site's games bar is the canonical bar v6, byte for byte the copy the three game
//     sites carry (Housie, Bingo, Lucky Draw). Run as a page runs it, on home it lists only Housie (Tambola), Bingo and Lucky Draw, and every one
//     of them goes through the console with from=home. Tic Tac Toe, Snakes and Ladders and Luck by Chance are not listed and not linked.
//   REG-S0450: the fairness line says the numbers come from a public random value that is digitally signed (the code uses drand), never "encrypted".
//   REG-S1501: no line about adults, age (18+) or gambling on any page or in llms.txt.
//   REG-S1496: three very small reading links sit under the main button of the front page (Terms and Conditions, Privacy and Data, Game rules);
//     all three open the one Terms document (/terms), at its own part.
//   Gate B item 7 (live finding, 23 Dec 2026): the small mark १३९ on every page (source and build) has lang="hi", translate="no" and the class
//     notranslate, so no browser machine-translates the Hindi numerals.
// Each check also proves it can see a planted break (self-check), so a blind check fails loudly.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { renderBar } from "./bar-render.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const read = (d, f) => readFileSync(join(d, f), "utf8");
const sha = (t) => createHash("sha256").update(t.split("\r").join("")).digest("hex");
// the words a visitor reads: tags out, entities plain
const shown = (html) => html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&rsquo;/g, "’").replace(/\s+/g, " ");
let n = 0, failed = 0;
/** one group of checks: PASS, or FAIL with the reason (every group runs, so a run shows every row that is still wrong) */
const group = (name, fn) => { try { fn(); n++; console.log("PASS " + name); } catch (e) { failed++; console.log("FAIL " + name + "\n     " + String(e && e.message).split("\n")[0]); } };

execFileSync(process.execPath, [join(root, "tools/build.mjs")], { cwd: root, stdio: "pipe" }); // dist/ as shipped (hidden games hidden)

// ---------- the games bar (REG-S0587, REG-S0653, REG-S0588, REG-S0465) ----------
// SHA-256 (line endings ignored) of the canonical bar v6, as carried unchanged by corporate-bingo, corporate-tambola and corporate-luckydraw
// (apps/web/public/gamesbar.js and gamesbar.css, read 23 Dec 2026 at bingo 31e2fbb, tambola 1c2d10e, luckydraw 449cebf).
export const BAR_V6 = { "gamesbar.js": "bb18b686ffe41feab374b94c472ed1de45790d5de55ce5404ac29114e20cc8a5", "gamesbar.css": "d65bc37004de56b0bc1511b21116ccadf36bff27e0fcdb4f0301623d66976355" };
const CONSOLE = (g) => "https://console.corporatetambola.com/?from=home&visit=first&demo=" + g;
const HOME = "https://home.corporatetambola.com/";
const WANT = [["tambola", CONSOLE("tambola")], ["bingo", CONSOLE("bingo")], ["draw", CONSOLE("luckydraw")]];
const HIDDEN = /tictactoe|snakes|luck\.corporatetambola|Tic Tac Toe|Snakes and Ladders|Luck by Chance/i;
/** what is wrong with a bar, run as the home page runs it; [] when it is right */
export function barProblems(src) {
  const bad = [];
  const r = renderBar(src, { game: "home" });
  if (!r.bar) return ["the bar does not draw itself"];
  if (JSON.stringify(r.rowGames) !== JSON.stringify(WANT.map((w) => w[0]))) bad.push("listed games are " + r.rowGames.join(",") + ", not tambola,bingo,draw");
  for (const l of r.links) {
    if (l.game === null) { if (l.href !== HOME) bad.push("a home link goes to " + l.href); continue; }
    const w = WANT.find((x) => x[0] === l.game);
    if (!w) bad.push("a link for a game that is not listed: " + l.game);
    else if (l.href !== w[1]) bad.push(l.game + " goes to " + l.href + ", not the console");
  }
  if (HIDDEN.test(r.words) || r.links.some((l) => HIDDEN.test(l.href))) bad.push("a hidden game is named or linked");
  if (/coming soon/i.test(r.words)) bad.push("the bar shows coming soon");
  return bad;
}
const v6 = read(root, "gamesbar.js");
group("games bar: canonical v6 (same bytes as the three game sites), only Housie, Bingo, Lucky Draw, all through the console from home; hidden games not listed", () => {
  for (const d of [root, dist]) {
    const js = read(d, "gamesbar.js");
    assert.deepEqual(barProblems(js), [], (d === root ? "source" : "dist") + " gamesbar.js");
  }
  assert.match(read(root, "gamesbar.js"), /^\/\*! Corporate Games bar v6 /); assert.match(read(root, "gamesbar.js"), /var VERSION = "6";/);
  for (const f of ["gamesbar.js", "gamesbar.css"]) { assert.equal(sha(read(root, f)), BAR_V6[f], f + " is not the canonical v6 copy"); assert.equal(read(dist, f), read(root, f), f + ": the shipped copy is the source copy (nothing taken out)"); }
  // self-check: the old v2 way (Tic Tac Toe to its own site) and a Bingo link to its own site are both caught
  assert.ok(barProblems(v6.replace("var url = g.console && g.id !== CUR ? consoleUrl(g.id) : g.url;", "var url = g.url;")).length > 0, "blind: own-site links not caught");
  assert.ok(barProblems(v6.replace('{ id: "draw",', '{ id: "tictactoe", name: "Tic Tac Toe", url: "https://tictactoe.corporatetambola.com/", badge: "cgb-ttt" },\n    { id: "draw",')).length > 0, "blind: a hidden game not caught");
});
// ---------- the fairness line (REG-S0450) ----------
export const FAIR = "No one knows the next number: not the organizer, not the host, not even the software.";
export const SIGNED = "Each number comes from a public random value that is digitally signed, unique to that game and created for that moment only.";
const fairOk = (t) => t.includes("Corporate Housie (Tambola) and Bingo. " + FAIR + " " + SIGNED) && !/encrypt/i.test(t.slice(t.indexOf(FAIR), t.indexOf(FAIR) + FAIR.length + SIGNED.length + 2));
group("fairness line: digitally signed, never encrypted (front page and llms.txt)", () => {
  for (const d of [root, dist]) assert.ok(fairOk(shown(read(d, "index.html"))), "index.html: the fairness line with the digitally signed sentence");
  assert.ok(fairOk(read(root, "llms.txt").replace(/\s+/g, " ")), "llms.txt: the fairness line with the digitally signed sentence");
  assert.ok(!fairOk("Corporate Housie (Tambola) and Bingo. " + FAIR) && !fairOk("Corporate Housie (Tambola) and Bingo. " + FAIR + " " + SIGNED.replace("digitally signed", "encrypted")), "blind: fairness check");
});
// ---------- no adult, age or gambling lines (REG-S1501) ----------
export const AGE = /\badults?\b|\b18\s*\+|\b18 or older\b|\b18 years\b|\bgambl\w*/i;
const pages = (d) => readdirSync(d).filter((f) => f.endsWith(".html"));
group("no adult, age or gambling line on any page (source and build) or in llms.txt", () => {
  for (const d of [root, dist]) for (const f of pages(d)) { const t = shown(read(d, f)); assert.doesNotMatch(t, AGE, (d === root ? "" : "dist/") + f + ": " + ((t.match(new RegExp(".{0,60}" + AGE.source + ".{0,40}", "i")) || [""])[0])); }
  assert.doesNotMatch(read(root, "llms.txt"), AGE, "llms.txt");
  assert.ok(["Adult family members can come if you allow it.", "Players must be 18+.", "This is not gambling."].every((s) => AGE.test(s)), "blind: age check");
});
// ---------- three reading links under the main button (REG-S1496) ----------
export const READ_LINKS = '<p class="read-links"><a href="/terms#terms">Terms and Conditions</a> <span aria-hidden="true">&middot;</span> <a href="/terms#privacy">Privacy and Data</a> <span aria-hidden="true">&middot;</span> <a href="/terms#game-rules">Game rules</a></p>';
const readLinksOk = (html) => { const i = html.indexOf('data-gate data-demo>Free up to 10 people</a>'); const row = i < 0 ? -1 : html.indexOf("</div>", i); return row > 0 && html.slice(row + 6).trimStart().startsWith(READ_LINKS); }; // the very next thing after the button row
group("three very small reading links under the main button, all opening the one Terms document at its own part", () => {
  for (const d of [root, dist]) assert.ok(readLinksOk(read(d, "index.html")), "index.html: the three reading links right under the main button");
  for (const id of ["terms", "privacy", "game-rules"]) assert.match(read(root, "terms.html"), new RegExp('<h2 id="' + id + '"'), "/terms has the part #" + id);
  assert.equal((read(root, "index.html").match(/class="read-links"/g) || []).length, 1, "the reading links are there once");
  assert.ok(!readLinksOk(read(root, "index.html").replace(READ_LINKS, "")), "blind: reading links check");
});

// ---------- the small mark १३९ is never machine-translated (Gate B item 7) ----------
/** what is wrong with the mark on one page; [] when it is right */
export function markProblems(html) {
  const tags = html.match(/<div class="mark139[ "][^>]*>/g) || [];
  if (tags.length !== 1) return [tags.length + " marks, not 1"];
  const t = tags[0], bad = [];
  if (!/\slang="hi"/.test(t)) bad.push("no lang=hi");
  if (!/\stranslate="no"/.test(t)) bad.push("no translate=no");
  if (!/\sclass="[^"]*\bnotranslate\b/.test(t)) bad.push("no class notranslate");
  return bad;
}
group("the mark १३९ on every page has lang=hi, translate=no and class notranslate (source and build)", () => {
  for (const d of [root, dist]) for (const f of pages(d)) assert.deepEqual(markProblems(read(d, f)), [], (d === root ? "" : "dist/") + f);
  assert.equal(pages(root).length, 11, "11 source pages");
  // self-check: the live 2.6.6 markup (no translate=no, no notranslate) is caught
  assert.ok(markProblems('<div class="mark139" lang="hi" aria-hidden="true"><span>१३९</span></div>').length === 2, "blind: mark check");
});

console.log(`\n${n} groups passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
