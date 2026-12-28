// The shared Corporate Games bar: this site's copy must equal the canonical files (SHA-256 from corporate-games-bar/src/build.py). Never edit the copy here.
// HOME 2.6.7 (CHG-HOME-20261223-001, 23 Dec 2026): the pins are the canonical bar v6, the same bytes the Housie, Bingo and Lucky Draw sites carry
// (their apps/web/public/gamesbar.js and gamesbar.css). Before, this site kept an older v2 copy of its own.
import { createHash } from "node:crypto"; import { readFileSync } from "node:fs";
const sha = (f) => createHash("sha256").update(readFileSync(new URL("../" + f, import.meta.url), "utf8").split("\r").join("")).digest("hex");
const want = { "gamesbar.js": "bb18b686ffe41feab374b94c472ed1de45790d5de55ce5404ac29114e20cc8a5", "gamesbar.css": "d65bc37004de56b0bc1511b21116ccadf36bff27e0fcdb4f0301623d66976355" };
let bad = 0; for (const [f, h] of Object.entries(want)) { const ok = sha(f) === h; console.log((ok ? "PASS " : "FAIL ") + f); if (!ok) bad++; }
// REG-S0587: the source folder kept in this repo (games-bar-source/, never published) holds the same two files as the site ships
const text = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8").split("\r").join("");
for (const f of Object.keys(want)) { const ok = text("games-bar-source/" + f) === text(f); console.log((ok ? "PASS " : "FAIL ") + "games-bar-source/" + f + " equals " + f); if (!ok) bad++; }
process.exit(bad ? 1 : 0);
