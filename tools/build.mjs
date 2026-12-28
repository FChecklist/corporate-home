// Build for home.corporatetambola.com: node tools/build.mjs  ->  dist/
// What it does (no framework, no download, no outside request):
//   1. copies the site files into dist/ (not tests, tools, docs, package files)
//   2. writes dist/version.json from the hand-kept version.json (product, version, changes) plus commit, dirty and builtAt
//   3. puts vX.Y.Z in the footer of every page (between <!--ver--> and <!--/ver-->, links to /changes) and fills the /changes page with the last 10 changes
//   4. makes sure every page loads the shared Corporate Games bar (gamesbar.css + gamesbar.js data-game="home"), adding the two tags if a page lacks them
//   4b. notify me (corporate-push opt-in), built and OFF: push-config.json holds ONE value, "api". Empty = the marked blocks, push-optin.js and
//       push-optin.css are left out of dist/ completely. A plain https address = the blocks are shown and the two files are loaded on the front page,
//       and the build refuses unless _headers connect-src lists that address.
//   4c. Help chat (tools/chat-flag.mjs, OFF): on = every page but offline loads the Moneypenny chat, _headers allows that one host, /privacy and /terms say so
//   5. checks: version agrees in version.json, package.json and CHANGELOG.md; _redirects never touches /version.json or leaves the site; every page is in sitemap.xml (except 404 and offline); no obfuscated e-mail; docs/ and tests/ are not published
//   5b. llms.txt (version 2.4.1): the short summary for AI assistants is copied to dist/llms.txt; the build FAILS if it is missing or empty
//   6. language system (version 2.4.0): only when the switch in tools/language-flag.mjs is on (LANG_ON=1): adds the language row, i18n.js, i18n.css and lang/ to dist/; off = none of it is published
// Cloudflare Pages: build command  node tools/build.mjs   build output directory  dist
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync, statSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { langOn, LANG_FILES, addLanguageToHtml, addLanguageToPrivacy, patchServiceWorker, patchHeaders } from "./language-flag.mjs";
import { chatOn, addChatToHtml, addChatToHeaders, CHAT_CSS } from "./chat-flag.mjs";
import { HIDDEN_GAMES, hideInHtml, hideInGamesBar, barHas, hiddenOf, leftovers, TEXT_SWAPS } from "./visible-games.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "dist");
const SKIP = new Set([".git", ".gitignore", ".github", "node_modules", "dist", "tests", "tools", "docs", "functions", "games-bar-source", "package.json", "package-lock.json", "README.md", "KNOWLEDGE-MAP.md", "KNOWLEDGE.md", "CHANGELOG.md", "tsconfig.json", "tsconfig.tools.json", "types.d.ts", "version.json", "push-config.json"]);
const LANG_ON = langOn(); // the language switch (tools/language-flag.mjs): OFF by default; off means dist/ is the site without the language system, byte for byte
const fail = (m) => { console.error("BUILD FAILED: " + m); process.exit(1); };
const CHAT_ON = chatOn(); // the Help chat switch: off = dist/ is the site without the chat
const git = (...a) => { try { return execFileSync("git", a, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return null; } };

// notify me: the one switch, read before anything is copied (REG-S0656: built, switched off)
let pushApi = "";
if (existsSync(join(root, "push-config.json"))) {
  let pc;
  try { pc = JSON.parse(readFileSync(join(root, "push-config.json"), "utf8")); } catch { fail("push-config.json is not valid JSON"); }
  if (!pc || typeof pc.api !== "string") fail('push-config.json must look like { "api": "" }');
  pushApi = pc.api.trim().toLowerCase();
}
if (pushApi && !/^https:\/\/[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+(:\d{1,5})?$/.test(pushApi)) fail('push-config.json "api" must be empty (off) or a plain https address such as https://push.example.com (no path, no slash at the end)');
if (pushApi) {
  const connect = ((readFileSync(join(root, "_headers"), "utf8").match(/connect-src([^;]*)/) || [])[1] || "").split(/\s+/).filter(Boolean);
  if (!connect.includes(pushApi)) fail('push-config.json sets "' + pushApi + '" but _headers connect-src does not list it. Add that one address to connect-src first (see KNOWLEDGE.md, Notify me)');
}
const PUSH_BLOCK = /<!--push-optin-->[\s\S]*?<!--\/push-optin-->\r?\n?/g; // the marked blocks in index.html and privacy.html

// 1. copy
if (!pushApi) for (const f of ["push-optin.js", "push-optin.css"]) SKIP.add(f); // off: the two files are not published
if (!LANG_ON) for (const f of LANG_FILES) SKIP.add(f); // switch off: the language files are not published
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const name of readdirSync(root)) if (!SKIP.has(name)) cpSync(join(root, name), join(out, name), { recursive: true });

// 2. version
const src = JSON.parse(readFileSync(join(root, "version.json"), "utf8"));
if (!/^\d+\.\d+\.\d+$/.test(src.version || "")) fail("version.json: version must look like 1.2.3");
if (!Array.isArray(src.changes) || !src.changes.length || src.changes.length > 20) fail("version.json: changes must hold 1 to 20 entries");
for (const c of src.changes) for (const k of ["id", "what", "where", "pr"]) if (!c[k]) fail("version.json: a change has no " + k);
if (new Set(src.changes.map((c) => c.id)).size !== src.changes.length) fail("version.json: change ids must be unique");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
if (pkg.version !== src.version) fail(`package.json version ${pkg.version} is not version.json version ${src.version}`);
const changelog = existsSync(join(root, "CHANGELOG.md")) ? readFileSync(join(root, "CHANGELOG.md"), "utf8") : "";
if (!new RegExp("^## " + src.version.replace(/\./g, "\\.") + "\\b", "m").test(changelog)) fail(`CHANGELOG.md has no "## ${src.version}" entry`);
const commit = process.env.CF_PAGES_COMMIT_SHA || git("rev-parse", "HEAD") || "unknown";
const status = git("status", "--porcelain", "--untracked-files=normal");
const dirty = status === null ? true : status.split("\n").filter((l) => l && !/^\?\? (dist|node_modules)\/?$/.test(l)).length > 0;
const epoch = process.env.SOURCE_DATE_EPOCH ? Number(process.env.SOURCE_DATE_EPOCH) * 1000 : Date.now();
const shown = src.changes.filter((c) => !c.onlyWhen || (c.onlyWhen === "LANG_ON" && LANG_ON)); // a change marked onlyWhen LANG_ON is told to visitors only while the language switch is on (off = what they see is unchanged)
if (!shown.length) fail("version.json: no change is left to show");
const version = { product: src.product, version: src.version, releasedIST: src.releasedIST, commit, dirty, builtAt: new Date(epoch).toISOString(), game: "corporate-games-home", changes: shown };
writeFileSync(join(out, "version.json"), JSON.stringify(version, null, 2) + "\n");
const shortV = "v" + src.version;
// the footer line (owner rule, 27 Dec 2026): "Version X.Y.Z, released <date IST>"; the date is hand-kept in version.json
if (!/^\d{1,2} [A-Z][a-z]{2} \d{4}( |, \d\d:\d\d )IST$/.test(src.releasedIST || "")) fail("version.json: releasedIST must look like 27 Dec 2026 IST");
const footerV = src.version + ", released " + src.releasedIST;
const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const changesHtml = '<ul class="plainlist">' + shown.slice(0, 10).map((c) => "<li>" + esc(c.what) + "</li>").join("") + "</ul>";

// 2b. hidden games (boss decision 27 Nov 2026): tools/visible-games.mjs holds the one switch; the copy in dist/ loses the hidden games, the source pages stay whole
const hidden = process.env.HOME_HIDDEN_GAMES === undefined ? HIDDEN_GAMES : process.env.HOME_HIDDEN_GAMES.split(",").map((x) => x.trim()).filter(Boolean); // the env value is for the test that builds both ways
for (const f of ["og-image-3.png", "og-image-3.svg"]) { // the share picture for three games replaces og-image.* only while games are hidden; it is never published under its own name
  if (hidden.length) { if (existsSync(join(out, f))) cpSync(join(out, f), join(out, f.replace("-3", ""))); else fail(f + " is missing: with games hidden the share picture would still name all six (render it from og-image-3.svg)"); }
  rmSync(join(out, f), { force: true });
}
// HOME 2.6.7: the canonical bar v6 already leaves the hidden games out; only an entry the bar still has is taken out (a bar that has none is copied as it is)
const barSrc = readFileSync(join(out, "gamesbar.js"), "utf8"), inBar = hiddenOf(hidden).filter((id) => barHas(barSrc, id));
if (inBar.length) writeFileSync(join(out, "gamesbar.js"), hideInGamesBar(barSrc, inBar));

// 3 + 4. pages
const pages = readdirSync(out).filter((f) => f.endsWith(".html"));
for (const f of pages) {
  let s = readFileSync(join(out, f), "utf8");
  s = hideInHtml(s, hidden, f);
  // notify me: off = the marked block leaves no trace; on = it is shown, and the front page alone loads the two files
  if (!pushApi) s = s.replace(PUSH_BLOCK, "");
  else {
    if ((f === "index.html" || f === "privacy.html") && !s.includes("<!--push-optin-->")) fail(f + " has no <!--push-optin--> block");
    s = s.replace(/<!--\/?push-optin-->/g, "").replace("@PUSH_API@", () => pushApi).replace(/(<section id="notify"[^>]*?) hidden>/, "$1>");
    if (f === "index.html") s = s.replace("</head>", () => '<link rel="stylesheet" href="/push-optin.css?v=1">\n</head>').replace("</body>", () => '<script src="/push-optin.js?v=1" defer></script>\n</body>');
  }
  if (!/<!--ver-->[^<]*<!--\/ver-->/.test(s)) fail(f + " has no <!--ver--> marker in the footer");
  // the footer link gets version and release date; any other marker (the /changes intro) keeps the short number
  s = s.replace(/(<a href="\/changes">)<!--ver-->[^<]*<!--\/ver-->/g, "$1<!--ver-->" + footerV + "<!--/ver-->").replace(/<!--ver-->v0\.0\.0<!--\/ver-->/g, "<!--ver-->" + shortV + "<!--/ver-->");
  if (f === "changes.html") { if (!/<!--changes-->[\s\S]*<!--\/changes-->/.test(s)) fail("changes.html has no <!--changes--> marker"); s = s.replace(/<!--changes-->[\s\S]*<!--\/changes-->/, "<!--changes-->" + changesHtml + "<!--/changes-->"); }
  if (!/<link[^>]+href="\/gamesbar\.css[^"]*"/.test(s)) s = s.replace("</head>", '<link rel="stylesheet" href="/gamesbar.css">\n</head>');
  if (!/<script[^>]+src="\/gamesbar\.js[^"]*"[^>]*data-game="home"/.test(s)) s = s.replace("</body>", '<script src="/gamesbar.js" data-game="home" defer></script>\n</body>');
  if ((s.match(/src="\/gamesbar\.js/g) || []).length !== 1) fail(f + " must load gamesbar.js exactly once");
  if (LANG_ON) { try { s = addLanguageToHtml(s, f); if (f === "privacy.html") s = addLanguageToPrivacy(s); } catch (e) { fail(e.message); } }
  if (CHAT_ON) { try { s = addChatToHtml(s, f); } catch (e) { fail(e.message); } }
  if (/cdn-cgi\/l\/email-protection|data-cfemail/.test(s)) fail(f + " has an obfuscated e-mail");
  writeFileSync(join(out, f), s);
}
if (LANG_ON) { // language switch ON: the offline helper skips the country answer, the new files are never served stale; the content policy line is not touched
  try { writeFileSync(join(out, "sw.js"), patchServiceWorker(readFileSync(join(out, "sw.js"), "utf8"))); writeFileSync(join(out, "_headers"), patchHeaders(readFileSync(join(out, "_headers"), "utf8"))); } catch (e) { fail(e.message); }
  for (const f of ["i18n.js", "i18n.css", "lang/en.json"]) if (!existsSync(join(out, f))) fail(f + " is missing from the output");
}
if (CHAT_ON) { // the one chat host, and the place of its button
  try { writeFileSync(join(out, "_headers"), addChatToHeaders(readFileSync(join(out, "_headers"), "utf8"))); } catch (e) { fail(e.message); }
  writeFileSync(join(out, "site.css"), readFileSync(join(out, "site.css"), "utf8") + CHAT_CSS);
}
for (const f of ["gamesbar.js", "gamesbar.css"]) if (!existsSync(join(out, f))) fail(f + " is missing from the output");

// 5. checks
if (hidden.length) {
  for (const [from] of TEXT_SWAPS) if (!readFileSync(join(root, "games.html"), "utf8").includes(from) && !readFileSync(join(root, "index.html"), "utf8").includes(from)) fail("visible-games: wording to swap is no longer in the pages: " + from.slice(0, 50));
  const walk = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));
  for (const p of walk(out)) {
    if (!/\.(html|js|xml|txt|svg|webmanifest|json)$/.test(p) || /version\.json$/.test(p)) continue;
    const bad = leftovers(readFileSync(p, "utf8"), hidden).filter((b) => !(p.endsWith("gamesbar.js") && /its badge drawing/.test(b)));
    if (bad.length) fail(p.slice(out.length + 1) + " still shows a hidden game (" + bad.join("; ") + ")");
  }
}
const redirects = existsSync(join(root, "_redirects")) ? readFileSync(join(root, "_redirects"), "utf8") : "";
for (const line of redirects.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#")))
  if (/version\.json/.test(line) || /https?:\/\//.test(line)) fail("_redirects rule not allowed: " + line);
const sitemap = readFileSync(join(out, "sitemap.xml"), "utf8");
for (const f of pages) {
  if (f === "404.html" || f === "offline.html") continue;
  const loc = f === "index.html" ? "https://home.corporatetambola.com/" : "https://home.corporatetambola.com/" + f.replace(/\.html$/, "");
  if (!sitemap.includes("<loc>" + loc + "</loc>")) fail("sitemap.xml does not list " + loc);
}
if (!statSync(join(out, "version.json")).size) fail("version.json is empty");
if (!existsSync(join(out, "llms.txt")) || !statSync(join(out, "llms.txt")).size) fail("llms.txt is missing or empty in the output (the summary file for AI assistants)");
for (const bad of ["docs", "tests", "tools", "functions", "games-bar-source", "KNOWLEDGE.md", "CHANGELOG.md", "node_modules"]) if (existsSync(join(out, bad))) fail(bad + " must not be published");
if (!LANG_ON) for (const f of LANG_FILES) if (existsSync(join(out, f))) fail(f + " must not be published while the language switch is off");
console.log("built " + pages.length + " pages -> dist/   version " + shortV + " (" + commit.slice(0, 7) + ")" + (dirty ? " (working copy has changes)" : "") + (LANG_ON ? "   LANGUAGE SWITCH ON" : "") + "   " + version.builtAt);
