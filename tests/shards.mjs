// node tests/shards.mjs
// Cheap proof (no browser) that the CI split of "break it and see red" loses nothing:
//  - the shards written in .github/workflows/ci.yml, run through the real shard code of tests/falsify.mjs, cover every
//    (case id, mutation) pair exactly once, and none is empty;
//  - the matrix is complete (1/N .. N/N, one N), fail-fast is off, each leg runs --shard with its own matrix value;
//  - the language falsification runs once; the summary job "break it and see red" needs every leg and runs always().
//  - bad shard values are refused.
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { MUTATIONS, allPairs, parseShard, shardPairs } from "./falsify.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const yml = readFileSync(resolve(ROOT, ".github/workflows/ci.yml"), "utf8").replace(/\r\n/g, "\n");
const bad = [];
const check = (ok, msg) => { if (!ok) bad.push(msg); };

// split the jobs section into "  id:" blocks
const jobs = {};
const body = yml.slice(yml.indexOf("\njobs:\n") + 7);
for (const blk of body.split(/\n(?=  [A-Za-z0-9_-]+:\n)/)) { const id = /^\s*([A-Za-z0-9_-]+):/.exec(blk)?.[1]; if (id) jobs[id] = blk; }

const leg = Object.values(jobs).find((j) => /matrix:/.test(j) && /falsify\.mjs --shard/.test(j));
check(!!leg, "no job in ci.yml runs tests/falsify.mjs --shard with a matrix");
let N = 0;
if (leg) {
  const m = /shard:\s*\[([^\]]*)\]/.exec(leg);
  check(!!m, "the falsify job has no `shard: [ ... ]` matrix list");
  const vals = m ? m[1].split(",").map((s) => s.trim().replace(/^["']|["']$/g, "")).filter(Boolean) : [];
  const parsed = [];
  for (const v of vals) { try { parsed.push(parseShard(v)); } catch (e) { bad.push("matrix value " + v + ": " + e.message); } }
  N = parsed[0]?.n || 0;
  check(parsed.length === vals.length && vals.length > 0, "matrix is empty or has a bad value");
  check(parsed.every((p) => p.n === N), "matrix values disagree on the shard count");
  check(new Set(vals).size === vals.length, "matrix has a repeated shard");
  check(vals.length === N, `matrix has ${vals.length} legs but the count is ${N}`);
  for (let i = 1; i <= N; i++) check(vals.includes(`${i}/${N}`), `matrix lacks ${i}/${N}`);
  check(/fail-fast:\s*false/.test(leg), "the falsify matrix must set fail-fast: false");
  check(/--shard \$\{\{ matrix\.shard \}\}/.test(leg), "the falsify leg must pass --shard ${{ matrix.shard }}");
  check(/timeout-minutes:\s*\d+/.test(leg), "the falsify leg has no timeout");
}

// every pair exactly once across the shards
const pairs = allPairs();
const total = Object.values(MUTATIONS).reduce((n, a) => n + a.length, 0);
check(pairs.length === total && total > 0, "allPairs() does not list every mutation");
const seen = new Map(); let empty = 0;
for (let i = 1; i <= N; i++) {
  const part = shardPairs(pairs, { i, n: N });
  if (!part.length) empty++;
  for (const p of part) { const k = p.id + "#" + p.k; seen.set(k, (seen.get(k) || 0) + 1); }
}
check(empty === 0, `${empty} shard(s) are empty`);
for (const p of pairs) { const c = seen.get(p.id + "#" + p.k) || 0; if (c !== 1) bad.push(`pair ${p.id}#${p.k} runs ${c} times`); }
check(seen.size === pairs.length, "shards run a pair that does not exist");

// bad values must be refused
for (const v of ["0/4", "5/4", "1/0", "x", "", "1", "1/", "/4", "-1/4", "1.5/4", undefined, null]) {
  let threw = false; try { parseShard(v); } catch { threw = true; }
  check(threw, `parseShard accepted ${JSON.stringify(v)}`);
}

// the language falsification runs once, and the summary job gates on everything
const langs = Object.values(jobs).filter((j) => /language\.mjs --falsify/.test(j));
check(langs.length === 1, `language falsification must run in exactly one job (found ${langs.length})`);
check(!/npm run falsify/.test(yml.replace(/^\s*#.*$/gm, "")), "ci.yml must not run the unsharded `npm run falsify`");
const sum = Object.entries(jobs).find(([, j]) => /^\s*[\w-]+:\n\s+name:\s*break it and see red\s*\n/.test(j));
check(!!sum, 'no job is named exactly "break it and see red"');
if (sum) {
  const [sid, j] = sum;
  check(/if:\s*always\(\)/.test(j), "the summary job must use if: always()");
  for (const [id, jj] of Object.entries(jobs)) if (id !== sid && (jj === leg || langs.includes(jj))) check(new RegExp("needs:[^\\n]*\\b" + id + "\\b").test(j), `the summary job does not need ${id}`);
  check(/needs\.[\w-]+\.result/.test(j) && /success/.test(j), "the summary job must check every result is success");
}

if (bad.length) { console.log("FAIL shards:\n  " + bad.join("\n  ")); process.exit(1); }
console.log(`PASS shards: ${pairs.length} breaks, ${N} shards (${[...Array(N)].map((_, i) => shardPairs(pairs, { i: i + 1, n: N }).length).join("+")}), each break runs exactly once; summary job gates every leg`);
