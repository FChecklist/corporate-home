// Audit of PR 64 (31 Dec 2026): KNOWLEDGE.md must not state two different live versions.
import { readFileSync } from "node:fs";

const text = readFileSync(new URL("../KNOWLEDGE.md", import.meta.url), "utf8");
const header = /Live version: \*\*(\d+\.\d+\.\d+)\*\*, commit `([0-9a-f]{7})`/.exec(text);
const note = /version\.json shows \((\d+\.\d+\.\d+), commit `([0-9a-f]{7})`/.exec(text);
if (!header || !note || header[1] !== note[1] || header[2] !== note[2]) {
  console.error("KNOWLEDGE.md states two live versions:", header && header.slice(1), note && note.slice(1));
  process.exit(1);
}
console.log("ok: one live version,", header[1], header[2]);
