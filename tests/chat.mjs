// @ts-nocheck (browser probes)
// node tests/chat.mjs : the Help chat switch (tools/chat-flag.mjs), built both ways from a copy of the site.
// OFF: no trace of the chat. ON: the exact tag, the one host in three policy lines, the words, and in a real browser
// (with copies of the chat's own files, tests/fixtures/mpc/) nothing typed leaves the device or is stored.
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { openPage, startServer, launchChrome, checker, ME_URL } from "./lib.mjs";
import { CHAT_HOST, CHAT_TAG, CHAT_WORDS, OLD_SENDS, NEW_SENDS } from "../tools/chat-flag.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), SITE = resolve(HERE, "..");
const build = (on) => {
  const tmp = mkdtempSync(join(tmpdir(), "home-chat-"));
  cpSync(SITE, tmp, { recursive: true, filter: (s) => !/[\\/](\.git|tests|node_modules|dist)([\\/]|$)/.test(s.slice(SITE.length)) });
  execFileSync(process.execPath, [join(tmp, "tools", "build.mjs")], { cwd: tmp, env: { ...process.env, HOME_CHAT: on ? "1" : "0" }, stdio: ["ignore", "ignore", "inherit"] });
  return { tmp, dist: join(tmp, "dist") };
};
const off = build(false), on = build(true), c = checker();
const read = (d, f) => readFileSync(join(d, f), "utf8");
const csp = (d) => read(d, "_headers").match(/Content-Security-Policy:[^\r\n]*/)[0];
const pages = readdirSync(on.dist).filter((f) => f.endsWith(".html"));

for (const f of [...pages, "_headers", "site.css"]) c.check(`off: ${f} has no trace of the chat`, !/moneypenny\.corporatetambola|Help chat|\.mpc/.test(read(off.dist, f)), f);
for (const f of pages) c.check(`on: ${f} loads the chat ${f === "offline.html" ? "not at all" : "exactly once"}`, read(on.dist, f).split(CHAT_TAG).length - 1 === (f === "offline.html" ? 0 : 1), f);
for (const d of csp(off.dist).replace("Content-Security-Policy: ", "").split("; ")) {
  const name = d.split(" ")[0], want = ["script-src", "style-src", "connect-src"].includes(name) ? d + " " + CHAT_HOST : d;
  c.check(`on: policy ${name}`, csp(on.dist).replace("Content-Security-Policy: ", "").split("; ").includes(want), csp(on.dist));
}
for (const f of ["privacy.html", "terms.html"]) {
  const s = read(on.dist, f);
  c.check(`on: ${f} says the chat exists and no longer says the old sentence`, s.includes(CHAT_WORDS) && s.includes(NEW_SENDS) && !s.includes(OLD_SENDS), f);
}

const TYPES = { ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };
const chrome = await launchChrome(), srv = await startServer(on.dist);
try {
  for (const w of [360, 1280]) {
    const seen = [];
    const o = await openPage(chrome.browser, srv.base + "/privacy", { w, setup: (ctx) => ctx.route(CHAT_HOST + "/**", (r) => {
      const name = new URL(r.request().url()).pathname.replace("/mpc/", "");
      seen.push(r.request().method() + " " + name);
      return r.fulfill({ status: 200, headers: { "Access-Control-Allow-Origin": "*" }, contentType: TYPES[extname(name)], body: readFileSync(join(HERE, "fixtures", "mpc", name), "utf8") });
    }) });
    const p = o.page;
    await p.waitForSelector(".mpc-fab");
    if (w < 900) {
      const clear = await p.evaluate(() => document.querySelector(".mpc-fab").getBoundingClientRect().bottom <= document.querySelector(".tabbar").getBoundingClientRect().top);
      c.check(`${w}: the Help button is above the bottom bar`, clear, "covers the bar");
    }
    const before = o.events.requests.length;
    await p.click(".mpc-fab");
    await p.fill(".mpc-in", "what is the price zzqqx");
    await p.click(".mpc-go");
    await p.fill(".mpc-in", "qqzzv wwkkj");
    await p.click(".mpc-go");
    await p.waitForTimeout(300);
    c.check(`${w}: Ask a person leads to the contact page`, (await p.getAttribute(".mpc-person", "href")) === "/contact", "other address");
    c.check(`${w}: only the four chat files are fetched`, seen.slice().sort().join() === "GET kb.json,GET mpc-embed.js,GET widget.css,GET widget.js", seen.join());
    c.check(`${w}: typing and asking makes no request at all`, o.events.requests.length === before, o.events.requests.slice(before).join(" "));
    const outside = o.events.requests.filter((u) => !u.startsWith(srv.base) && !u.startsWith("data:") && u !== ME_URL && !u.startsWith(CHAT_HOST + "/mpc/"));
    c.check(`${w}: nothing else leaves the site`, outside.length === 0, outside.join(" "));
    const kept = await p.evaluate(() => Object.keys(localStorage).filter((k) => k !== "ctz-consent").join() + "|" + sessionStorage.length + "|" + document.cookie);
    c.check(`${w}: nothing is stored and no cookie is set`, kept === "|0|" && (await o.ctx.cookies()).length === 0, kept);
    c.check(`${w}: no error, so the policy blocks nothing`, o.events.console.length === 0, o.events.console.join(" | "));
    await o.close();
  }
} finally {
  await srv.close(); await chrome.close();
  for (const b of [off, on]) rmSync(b.tmp, { recursive: true, force: true });
}
for (const f of c.failed) console.log("FAIL " + f.name + ": " + f.detail);
console.log(`Help chat: ${c.count} checks, ${c.failed.length} failed`);
process.exit(c.failed.length ? 1 : 0);
