// Project CORP_TAMBOLA, home 2.6.25, 29 Dec 2026 (REG-S1389). Tells search engines that pages changed (IndexNow), after a release.
// Run after a deploy:  node tools/indexnow.mjs            (add --dry-run to see what would be sent)
// The key is NOT a secret: IndexNow asks for it to be readable at the site itself, in the file <key>.txt, to prove the sender owns the site.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const HOST = "home.corporatetambola.com";
const KEY = "74bc6f914ebe68b712f5b5cb163ffc70";

// the addresses are exactly the ones in sitemap.xml, so a page left out of the sitemap is never sent
const urlList = [...readFileSync(join(root, "sitemap.xml"), "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((u) => u.startsWith("https://" + HOST + "/"));
if (!urlList.length) throw new Error("no address found in sitemap.xml");
if (readFileSync(join(root, KEY + ".txt"), "utf8").trim() !== KEY) throw new Error("the key file does not hold the key");
const body = { host: HOST, key: KEY, keyLocation: "https://" + HOST + "/" + KEY + ".txt", urlList };
if (process.argv.includes("--dry-run")) { console.log(JSON.stringify(body, null, 1)); process.exit(0); }
const r = await fetch("https://api.indexnow.org/indexnow", { method: "POST", headers: { "content-type": "application/json; charset=utf-8" }, body: JSON.stringify(body) });
console.log("IndexNow answered " + r.status + " for " + urlList.length + " addresses");
process.exit(r.status === 200 || r.status === 202 ? 0 : 1);
