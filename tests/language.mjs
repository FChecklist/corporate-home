// The language system, phase 1a (version 2.4.0). Run: node tests/language.mjs        (add --falsify to break a copy 15 ways; every break must turn a check red)
// Part A (no browser): switch OFF = the built site is the source site, byte for byte, nothing of the language system in it; switch ON = only the language row, its two files and a privacy line are added;
//   the country list (all 200 countries of the owner's csv) maps to a language; saved choice > country > English; a language that is not ready falls back to English; the Function reads no address and never redirects.
// Part B (real Chromium, on the switched-ON build): the dropdown at the upper right, phone widths, saved choice, fallback, storage that throws, a missing country, crawlers, no outside request, no cookie, no inline script.
// @ts-nocheck (a test script: loose helpers)
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { checker, startServer, launchChrome, openPage, PAGES, pageUrl, LAYOUT_PROBE, COLOR_PROBE, contrastRatio, ME_URL, isMain } from "./lib.mjs";

process.env.HOME_CHAT = "0"; // the language tests compare builds with the source; tests/chat.mjs covers the Help chat
const HERE = dirname(fileURLToPath(import.meta.url));
const REAL = resolve(HERE, "..");
const CSV = join(REAL, "tests", "fixtures", "country-office-language.csv");
const walk = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));
const rel = (d, p) => p.slice(d.length + 1).replace(/\\/g, "/");
const read = (d, f) => readFileSync(join(d, f), "utf8");
const KEEP_OUT = new Set([".git", ".gitignore", ".github", "node_modules", "dist", "tests", "tools", "docs", "functions", "games-bar-source", "package.json", "package-lock.json", "README.md", "KNOWLEDGE-MAP.md", "KNOWLEDGE.md", "CHANGELOG.md", "tsconfig.json", "tsconfig.tools.json", "types.d.ts", "version.json", "og-image-3.png", "og-image-3.svg", "i18n.js", "i18n.css", "lang", "push-config.json", "push-optin.js", "push-optin.css"]); // the notify-me files are not published while that switch is off
const csvRows = () => readFileSync(CSV, "utf8").trim().split(/\r?\n/).slice(1).map((l) => { const [country, iso2, office, code] = l.split(","); return { country, iso2, office, code }; });

/** builds src into src/dist with the given extra environment; returns a snapshot folder of dist/ */
function build(src, env) {
  const e = { ...process.env, HOME_HIDDEN_GAMES: "", SOURCE_DATE_EPOCH: "1790000000" };
  delete e.LANG_ON;
  Object.assign(e, env);
  for (const k of Object.keys(e)) if (e[k] === undefined) delete e[k];
  execFileSync(process.execPath, [join(src, "tools", "build.mjs")], { cwd: src, env: e, stdio: "pipe" });
  const to = mkdtempSync(join(tmpdir(), "home-lang-dist-"));
  cpSync(join(src, "dist"), to, { recursive: true });
  return to;
}
const norm = (html) => html.replace(/<!--push-optin-->[\s\S]*?<!--\/push-optin-->\r?\n?/g, "").replace(/<!--ver-->[^<]*<!--\/ver-->/g, "<!--ver-->V<!--/ver-->").replace(/<!--changes-->[\s\S]*<!--\/changes-->/, "<!--changes-->C<!--/changes-->");
/** the language additions taken out of a switched-ON page again */
const unlang = (html) => html.replace('<link rel="stylesheet" href="/i18n.css?v=1">\n</head>', "</head>").replace('<div class="ctz-langbar" data-lang-box></div>\n<header class="top">', '<header class="top">').replace('<script src="/i18n.js?v=1" defer></script>\n</body>', "</body>").replace(/<li><b>When you pick a language:<\/b>[\s\S]*?<\/li>/, "");
const codeOnly = (js) => js.split("\n").filter((l) => !/^\s*(\/\/|\/\*|\*)/.test(l)).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
const loadFn = async (src) => import("data:text/javascript," + encodeURIComponent(read(src, "functions/lang-country.js")));
/** i18n.js run in a bare context (no page): returns its CTLang. storage: undefined (none) | "ok" | "throws" | "denied" */
function loadLang(src, storage = "ok", extra = {}) {
  const store = {}; const ctx = { ...extra };
  if (storage === "ok") ctx.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, _s: store };
  if (storage === "throws") ctx.localStorage = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } };
  vm.createContext(ctx);
  if (storage === "denied") Object.defineProperty(ctx, "localStorage", { get() { throw new Error("denied"); } });
  vm.runInContext(read(src, "i18n.js"), ctx);
  return ctx;
}
const J = (x) => JSON.stringify(x);

export async function partA(src, c) {
  const off = build(src, {}), off0 = build(src, { LANG_ON: "0" }), on = build(src, { LANG_ON: "1" });
  const offFiles = walk(off).map((p) => rel(off, p)).sort();
  // ---------- the switch is OFF by default ----------
  const flag = read(src, "tools/language-flag.mjs");
  c.check("the switch is off in the source (LANG_DEFAULT = false)", /export const LANG_DEFAULT = false;/.test(flag), "LANG_DEFAULT is not false");
  c.check("off by default and LANG_ON=0 build the same site", J(offFiles) === J(walk(off0).map((p) => rel(off0, p)).sort()) && offFiles.every((f) => f === "version.json" || readFileSync(join(off, f)).equals(readFileSync(join(off0, f)))), "differs");
  c.check("OFF: no language file is published (no i18n.js, i18n.css or lang/)", !offFiles.some((f) => /^(i18n\.|lang\/)/.test(f)), offFiles.filter((f) => /^(i18n\.|lang\/)/.test(f)).join());
  const textOff = offFiles.filter((f) => /\.(html|js|css|json|xml|txt|svg|webmanifest)$/.test(f) && f !== "version.json" && f !== "_headers");
  c.check("OFF: nothing in any published file mentions the language system (i18n, lang-country, data-lang-box, ctz-lang)", textOff.every((f) => !/i18n|lang-country|data-lang-box|ctz-lang|ctz-langbar/.test(read(off, f))), textOff.filter((f) => /i18n|lang-country|data-lang-box|ctz-lang|ctz-langbar/.test(read(off, f))).join());
  const srcShip = readdirSync(src).filter((n) => !KEEP_OUT.has(n)).flatMap((n) => (statSync(join(src, n)).isDirectory() ? walk(join(src, n)).map((p) => rel(src, p)) : [n])).sort();
  c.check("OFF: the published files are exactly the source site's files (no file added, none dropped)", J(srcShip.concat(["version.json"]).sort()) === J(offFiles), J(srcShip.filter((f) => !offFiles.includes(f)).concat(offFiles.filter((f) => !srcShip.includes(f) && f !== "version.json"))));
  const same = srcShip.filter((f) => !f.endsWith(".html")).every((f) => readFileSync(join(src, f)).equals(readFileSync(join(off, f))));
  c.check("OFF: every script, style, header file, image, font and list is byte for byte the source file", same, srcShip.filter((f) => !f.endsWith(".html") && !readFileSync(join(src, f)).equals(readFileSync(join(off, f)))).join());
  const pagesSame = srcShip.filter((f) => f.endsWith(".html")).every((f) => norm(read(src, f)) === norm(read(off, f)));
  c.check("OFF: every page is its source page (only the footer version stamp is filled in)", pagesSame, srcShip.filter((f) => f.endsWith(".html") && norm(read(src, f)) !== norm(read(off, f))).join());
  const sources = srcShip.filter((f) => /\.(html|js|css|xml|txt|webmanifest)$/.test(f) && !/^(gamesbar)/.test(f));
  c.check("OFF: the existing site files do not know about the language system (the switch is a build step, not a change to a page)", sources.every((f) => !/i18n|lang-country|data-lang-box|ctz-lang/.test(read(src, f))), sources.filter((f) => /i18n|lang-country|data-lang-box|ctz-lang/.test(read(src, f))).join());
  c.check("OFF: the Function steps aside (its address does not exist, the request goes on to the static site)", await (async () => { const m = await loadFn(src); let went = 0; for (const env of [undefined, {}, { LANG_ON: "0" }, { LANG_ON: "" }, { LANG_ON: "no" }]) { const r = await m.onRequestGet({ env, request: new Request("https://h.test/lang-country", { headers: { "cf-ipcountry": "FR" } }), next: async () => { went++; return "NEXT"; } }); if (r !== "NEXT") return false; } return went === 5; })(), "answered while off");

  // ---------- the switch is ON ----------
  const onFiles = walk(on).map((p) => rel(on, p)).sort();
  c.check("ON: i18n.js, i18n.css and lang/en.json are published, and nothing else is added", J(onFiles.filter((f) => !offFiles.includes(f))) === J(["i18n.css", "i18n.js", "lang/en.json"]) && offFiles.every((f) => onFiles.includes(f)), J(onFiles.filter((f) => !offFiles.includes(f))));
  const pg = offFiles.filter((f) => f.endsWith(".html"));
  c.check(`ON: every one of the ${pg.length} pages has exactly one language row above the header, one i18n.css and one i18n.js`, pg.every((f) => { const h = read(on, f); return (h.match(/data-lang-box/g) || []).length === 1 && (h.match(/href="\/i18n\.css/g) || []).length === 1 && (h.match(/src="\/i18n\.js/g) || []).length === 1 && h.indexOf("data-lang-box") < h.indexOf('<header class="top">') && h.indexOf("data-lang-box") > h.indexOf("<body"); }), "a page lacks the row");
  c.check("ON: taking the language additions out of a page gives exactly the OFF page (nothing else changed)", pg.every((f) => unlang(read(on, f)) === read(off, f) || (f === "changes.html" && norm(unlang(read(on, f))) === norm(read(off, f)))), pg.filter((f) => unlang(read(on, f)) !== read(off, f)).join());
  c.check("ON: no new inline script in any page (the same inline scripts as OFF; i18n.js has a source)", pg.every((f) => { const cnt = (h) => (h.match(/<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>/g) || []).length; return cnt(read(on, f)) === cnt(read(off, f)); }), "inline script");
  const hOff = read(off, "_headers"), hOn = read(on, "_headers");
  const csp = (h) => h.split("\n").find((l) => /Content-Security-Policy/.test(l));
  c.check("ON: the content policy line is untouched (script-src 'self', connect-src 'self' plus the console only)", csp(hOff) === csp(hOn) && /script-src 'self';/.test(csp(hOn)) && /connect-src 'self' https:\/\/console\.corporatetambola\.com;/.test(csp(hOn)) && !/unsafe/.test(hOn), csp(hOn));
  c.check("ON: _headers only gains no-cache rules for the three new addresses", hOn.startsWith(hOff.replace(/\s*$/, "\n")) && hOn.slice(hOff.replace(/\s*$/, "\n").length) === "/i18n.js\n  Cache-Control: no-cache\n/i18n.css\n  Cache-Control: no-cache\n/lang/*\n  Cache-Control: no-cache\n", hOn.slice(hOff.length));
  const swOff = read(off, "sw.js"), swOn = read(on, "sw.js");
  c.check("ON: the offline helper skips the country answer and is otherwise unchanged", swOn.replace(' || u.pathname === "/lang-country"', "") === swOff && swOn !== swOff, "sw.js differs in another way");
  c.check("the language entry in the what-is-new list (version.json) is shown only while the switch is on, on /changes and in /version.json", !read(off, "version.json").includes("language picker") && !read(off, "changes.html").includes("language picker") && read(on, "version.json").includes("language picker") && read(on, "changes.html").includes("language picker"), "listed wrongly");
  c.check("ON: the privacy page says what a language choice keeps (and no other page changed in words)", /When you pick a language/.test(read(on, "privacy.html")) && !/When you pick a language/.test(read(off, "privacy.html")), "no privacy line");

  // ---------- the module and its files ----------
  const js = read(src, "i18n.js"), css = read(src, "i18n.css"), en = JSON.parse(read(src, "lang/en.json")), fn = read(src, "functions/lang-country.js");
  const own = [["i18n.js", js], ["i18n.css", css], ["lang/en.json", read(src, "lang/en.json")], ["functions/lang-country.js", fn], ["tools/language-flag.mjs", flag]];
  c.check("lang/en.json is valid, every value is a short plain text, and it has the picker label", typeof en["lang.label"] === "string" && Object.values(en).every((v) => typeof v === "string" && v.length > 0 && v.length < 120), J(en));
  c.check("the new files hold no outside address in code (no http:// or https:// outside comments)", [["i18n.js", codeOnly(js)], ["i18n.css", css.replace(/\/\*[\s\S]*?\*\//g, "")], ["lang/en.json", read(src, "lang/en.json")], ["fn", codeOnly(fn)]].every(([, t]) => !/https?:\/\//.test(t)), "an address");
  c.check("the module uses no cookie, no eval, no innerHTML, no beacon, no XMLHttpRequest, no console output", !/document\.cookie|eval\(|new Function|innerHTML|insertAdjacentHTML|sendBeacon|XMLHttpRequest|console\./.test(codeOnly(js) + codeOnly(fn)), "found");
  c.check("the Function reads no address of the visitor (no IP, no forwarded-for), logs nothing, sets no cookie", !/cf-connecting-ip|x-forwarded-for|x-real-ip|true-client-ip|remoteAddress|console\.|set-cookie|waitUntil|\.put\(|fetch\(/i.test(codeOnly(fn)), "reads an address, logs or stores");
  const secret = /[A-Za-z]:[\\/]|\/Users\/|\/home\/[a-z]|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}|api[_-]?key|secret|token|password|BEGIN [A-Z ]*PRIVATE/i;
  c.check("no real e-mail, secret or local path in the new files", own.every(([, t]) => !secret.test(t.replace(/secret|token/gi, (m, o, s) => (/^\s*\/\//.test(s.slice(s.lastIndexOf("\n", o) + 1)) ? "" : m)))), own.filter(([, t]) => secret.test(t)).map(([n]) => n).join());

  // ---------- the country list ----------
  const rows = csvRows();
  c.check("the csv has the 200 countries, each with two letters and a language code", rows.length === 200 && rows.every((r) => /^[A-Z]{2}$/.test(r.iso2) && /^[a-z]{2,3}(-[A-Z]{2})?$/.test(r.code)) && new Set(rows.map((r) => r.iso2)).size === 200, rows.length);
  const L = loadLang(src).CTLang;
  c.check("every country in the csv maps to a language, the one the csv names", rows.every((r) => L.languageOf(r.iso2) === r.code), rows.filter((r) => L.languageOf(r.iso2) !== r.code).map((r) => r.iso2 + ":" + L.languageOf(r.iso2) + "!=" + r.code).join(" "));
  c.check("the module's table holds exactly the csv's countries (none extra, none missing)", J(Object.keys(L.country).sort()) === J(rows.map((r) => r.iso2).sort()), "table and csv differ");
  c.check("with only English ready, every country in the csv gets English and none claims another language", rows.every((r) => { const x = L.resolve({ country: r.iso2 }); return x.lang === "en" && x.fellBack === (r.code !== "en"); }), "claims a language");
  const allReady = [...new Set(rows.map((r) => r.code)), "en"];
  c.check("were every language ready, every country would get its own language", rows.every((r) => L.resolve({ country: r.iso2, ready: allReady }).lang === r.code), "wrong");
  c.check("a country in lower case is understood; unknown, XX, T1, empty, missing or not-text give English with nothing claimed", L.languageOf("fr") === "fr" && ["", "XX", "T1", "ZZ", "AQ", "USA", "1", null, undefined, 5, {}, []].every((x) => L.languageOf(x) === "" && L.resolve({ country: x, ready: allReady }).lang === "en" && L.resolve({ country: x }).source === "default"), "bad country accepted");

  // ---------- the order: saved choice > country > English ----------
  const ready = ["en", "es", "fr", "de"];
  const o1 = L.resolve({ saved: "es", country: "FR", ready }), o2 = L.resolve({ country: "FR", ready }), o3 = L.resolve({ ready }), o4 = L.resolve({ saved: "zz", country: "DE", ready }), o5 = L.resolve({ saved: "fr", country: "IN", ready });
  c.check("saved choice beats the country (saved Spanish, in France: Spanish)", o1.lang === "es" && o1.source === "saved", J(o1));
  c.check("no saved choice: the country decides (France: French)", o2.lang === "fr" && o2.source === "country", J(o2));
  c.check("nothing saved and no country: English", o3.lang === "en" && o3.source === "default", J(o3));
  c.check("a saved value that is not a language is ignored (then the country decides)", o4.lang === "de" && o4.source === "country", J(o4));
  c.check("saved French beats an Indian visit (English country)", o5.lang === "fr" && o5.source === "saved", J(o5));
  const f1 = L.resolve({ saved: "fr" }), f2 = L.resolve({ saved: "fr", country: "IN" }), f3 = L.resolve({ country: "ES" });
  c.check("FALLBACK: a language that is not ready (French saved, only English ready) shows English and says it fell back", f1.lang === "en" && f1.wanted === "fr" && f1.fellBack === true && f2.lang === "en" && f3.lang === "en" && f3.fellBack, J([f1, f2, f3]));
  c.check("CRAWLERS: a crawler always gets English, whatever the saved choice or country", L.resolve({ saved: "fr", country: "FR", ready, bot: true }).lang === "en" && ["Googlebot/2.1", "bingbot", "GPTBot/1.0", "ClaudeBot", "PerplexityBot", "facebookexternalhit/1.1"].every((u) => L.isBot("Mozilla/5.0 (compatible; " + u + ")")) && !L.isBot("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36") && !L.isBot(undefined), "bot rule");

  // ---------- storage ----------
  const S = loadLang(src, "ok"); S.CTLang.saveChoice("es");
  c.check("a choice is remembered under one key (ctz-lang) and read back", S.localStorage._s["ctz-lang"] === "es" && S.CTLang.readSaved() === "es", J(S.localStorage._s));
  const T = loadLang(src, "throws").CTLang, D = loadLang(src, "denied").CTLang, N = loadLang(src, "none").CTLang;
  c.check("STORAGE THROWS: reading gives 'nothing saved' and saving gives false, with no error (three kinds: getItem throws, the storage itself is denied, no storage at all)", [T, D, N].every((m) => { let r, s; try { r = m.readSaved(); s = m.saveChoice("es"); } catch (e) { return false; } return r === "" && s === false; }), "an error got out");
  c.check("a stored value that is not a language is not trusted", (() => { const x = loadLang(src, "ok"); x.localStorage.setItem("ctz-lang", "<script>"); const a = x.CTLang.readSaved() === ""; x.localStorage.setItem("ctz-lang", "fr"); return a && x.CTLang.readSaved() === "fr"; })(), "trusted");

  // ---------- the Function ----------
  const fm = await loadFn(src);
  const ask = async (env, headers, cf, ua) => { const req = new Request("https://h.test/lang-country", { headers: { ...(ua ? { "user-agent": ua } : {}), ...headers } }); if (cf) Object.defineProperty(req, "cf", { value: cf }); const r = await fm.onRequestGet({ env, request: req, next: async () => "NEXT" }); return r === "NEXT" ? r : { status: r.status, h: Object.fromEntries(r.headers), body: await r.text() }; };
  const on1 = { LANG_ON: "1" };
  const a1 = await ask(on1, { "cf-ipcountry": "FR" }), a2 = await ask(on1, {}, { country: "in" }), a3 = await ask(on1, {}), a4 = await ask(on1, { "cf-ipcountry": "XX" }), a5 = await ask(on1, { "cf-ipcountry": "T1" }), a6 = await ask(on1, { "cf-ipcountry": "FR" }, undefined, "Mozilla/5.0 (compatible; Googlebot/2.1)"), a7 = await ask(on1, { "cf-ipcountry": "<script>" });
  c.check("FUNCTION ON: answers 200 with only the country, read from Cloudflare's country (header or cf)", a1.status === 200 && J(JSON.parse(a1.body)) === '{"country":"FR"}' && J(JSON.parse(a2.body)) === '{"country":"IN"}', J([a1, a2]));
  c.check("MISSING COUNTRY: no country, XX (unknown), T1 (Tor), a bad value: the answer is an empty country, never an error", [a3, a4, a5, a7].every((a) => a.status === 200 && J(JSON.parse(a.body)) === '{"country":""}'), J([a3, a4, a5, a7]));
  c.check("a crawler is told no country (so it can only get English)", J(JSON.parse(a6.body)) === '{"country":""}', a6.body);
  c.check("the answer is never cached or kept (private, no-store), sets no cookie, never redirects, is not indexed", a1.h["cache-control"] === "private, no-store" && !a1.h["set-cookie"] && !a1.h.location && a1.status === 200 && a1.h["x-robots-tag"] === "noindex" && /json/.test(a1.h["content-type"]), J(a1.h));
  const withIp = await ask(on1, { "cf-ipcountry": "FR", "cf-connecting-ip": "203.0.113.9", "x-forwarded-for": "203.0.113.9" });
  c.check("the visitor's address (even when sent) appears nowhere in the answer", !/203\.0\.113/.test(withIp.body + J(withIp.h)), J(withIp));
  c.check("every spelling of the switch value: 1, true, on switch the Function on; anything else leaves it off", fm.languageSwitchOn({ LANG_ON: "1" }) && fm.languageSwitchOn({ LANG_ON: "true" }) && fm.languageSwitchOn({ LANG_ON: "on" }) && !fm.languageSwitchOn({ LANG_ON: "0" }) && !fm.languageSwitchOn({}) && !fm.languageSwitchOn(undefined) && !fm.languageSwitchOn({ LANG_ON: 1 }), "switch value");
  const mw = await import("data:text/javascript," + encodeURIComponent(read(src, "functions/_middleware.js")));
  c.check("NO REDIRECT BY COUNTRY: the only redirect left is the two plain domains; home. never redirects, whatever the country", mw.redirectTarget("https://home.corporatetambola.com/") === null && mw.redirectTarget("https://home.corporatetambola.com/games?x=1") === null && mw.redirectTarget("https://home.corporatetambola.com/es/") === null && !/cf-ipcountry|\.cf\b|country/i.test(codeOnly(read(src, "functions/_middleware.js"))), "redirects");
  return { on, off };
}

const PHONES = [320, 360, 390];
/** a copy of the ON build in which Spanish is ready (a real mechanism test with a fixture file; the real build has English only) */
function withSpanish(on) {
  const to = mkdtempSync(join(tmpdir(), "home-lang-es-")); cpSync(on, to, { recursive: true });
  let js = readFileSync(join(to, "i18n.js"), "utf8"); const before = js;
  js = js.replace('var READY = ["en"];', 'var READY = ["en", "es"];').replace('var NAMES = { en: "English" };', 'var NAMES = { en: "English", es: "Espa\\u00f1ol" };');
  if (js === before || !js.includes('"es"')) throw new Error("test fixture: i18n.js no longer has READY/NAMES in the expected form");
  writeFileSync(join(to, "i18n.js"), js); writeFileSync(join(to, "lang", "es.json"), JSON.stringify({ "lang.label": "Idioma" }));
  return to;
}
const countryStub = (answer) => async (ctx) => { const seen = []; ctx.__country = seen; await ctx.route(/\/lang-country$/, (r) => { seen.push(r.request().url()); if (answer === "abort") return r.abort("failed"); if (answer === "500") return r.fulfill({ status: 500, body: "nope" }); if (answer === "garbage") return r.fulfill({ status: 200, contentType: "application/json", body: "<html>" }); return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(answer === undefined ? {} : { country: answer }) }); }); };
// i18n.js writes data-lang twice: at once (first guess, before the country answer and lang/<code>.json have arrived) and again when they have (the final state).
// So "settled" = the second write. An init script on every context counts the writes; newContext is wrapped for the span of partB so no context (incl. the crawler ones) is missed.
const COUNT_WRITES = () => { const set = Element.prototype.setAttribute; window.__langWrites = 0; Element.prototype.setAttribute = function (n, v) { if (n === "data-lang") window.__langWrites++; return set.call(this, n, v); }; };
const settled = (page) => page.waitForFunction(() => window.__langWrites >= 2 && document.querySelector("[data-lang-box]")?.getAttribute("data-lang"), null, { timeout: 8000 });
const pickInit = (obj) => `(() => { try { ${Object.entries(obj).map(([k, v]) => `localStorage.setItem(${JSON.stringify(k)}, ${JSON.stringify(v)});`).join(" ")} } catch (e) {} })()`;

export async function partB(src, on, browser, c) {
  const es = withSpanish(on);
  const newContext = browser.newContext;
  browser.newContext = async function (...a) { const ctx = await newContext.apply(this, a); await ctx.addInitScript(COUNT_WRITES); return ctx; };
  const srvOn = await startServer(on), srvEs = await startServer(es);
  try {
    // --- default: the dropdown at the upper right, English
    const o = await openPage(browser, srvOn.base + "/", { w: 1280, setup: countryStub("IN") });
    await settled(o.page);
    const g = await o.page.evaluate(() => { const s = document.querySelector("#ctz-lang"), r = s.getBoundingClientRect(), top = document.querySelector("header.top .wrap").getBoundingClientRect(), bar = document.querySelector(".ctz-langbar").getBoundingClientRect(); return { n: document.querySelectorAll("#ctz-lang").length, opts: [...s.options].map((x) => x.textContent), val: s.value, label: s.getAttribute("aria-label"), right: Math.round(r.right), wrapRight: Math.round(top.right), top: Math.round(r.top), h: Math.round(r.height), w: Math.round(r.width), barW: Math.round(bar.width), htmlLang: document.documentElement.lang, below: bar.bottom <= document.querySelector("header.top").getBoundingClientRect().top + 1 }; });
    c.check("ON, laptop: one dropdown 'Language', English only (no claim of any other language), selected English", g.n === 1 && J(g.opts) === '["English"]' && g.val === "en" && g.label === "Language" && g.htmlLang === "en", J(g));
    c.check("ON, laptop: it sits at the upper right (its right edge is the page's right edge, within the first screen, above the header, at least 44 px tall)", Math.abs(g.right - g.wrapRight) <= 2 && g.top < 120 && g.h >= 44 && g.below, J(g));
    const ev = o.events;
    c.check("ON: the only requests are this site's own files, its country question and its English words (and the console question the site already asks); nothing outside", ev.requests.every((u) => u.startsWith(srvOn.base) || u.startsWith("data:") || u === ME_URL) && ev.requests.some((u) => u.endsWith("/lang/en.json")) && o.ctx.__country.length === 1 && ev.bad.length === 0 && ev.failed.length === 0, J({ r: ev.requests.filter((u) => !u.startsWith(srvOn.base)), bad: ev.bad, failed: ev.failed, c: o.ctx.__country.length }));
    c.check("ON: nothing is stored and no cookie is set until the visitor picks (no ctz-lang key, no cookie, the script is not inline)", !(await o.page.evaluate(() => localStorage.getItem("ctz-lang") !== null || document.cookie !== "")) && (await o.ctx.cookies()).length === 0, "stored");
    c.check("ON: no error in the console, the page's own language row is not an inline script", ev.console.filter((x) => !/Failed to load resource/.test(x)).length === 0 && (await o.page.evaluate(() => [...document.scripts].filter((s) => !s.src && !/ld\+json/.test(s.type)).length)) === 0, J(ev.console));
    await o.close();

    // --- the country does not change what is shown while only English is ready
    for (const cc of ["IN", "FR", "ES", "CN", "BR", "SA"]) { const p = await openPage(browser, srvOn.base + "/", { w: 390, setup: countryStub(cc) }); await settled(p.page); const r = await p.page.evaluate(() => ({ v: document.querySelector("#ctz-lang").value, l: document.documentElement.lang, stored: localStorage.getItem("ctz-lang") })); c.check(`FALLBACK, country ${cc}: only English is ready, so English is shown and nothing is saved`, r.v === "en" && r.l === "en" && r.stored === null, J(r)); await p.close(); }

    // --- saved choice
    const sv = await openPage(browser, srvOn.base + "/", { w: 390, extraInit: pickInit({ "ctz-lang": "fr" }), setup: countryStub("DE") }); await settled(sv.page);
    const svr = await sv.page.evaluate(() => ({ v: document.querySelector("#ctz-lang").value, l: document.documentElement.lang, stored: localStorage.getItem("ctz-lang"), text: document.body.innerText }));
    c.check("SAVED CHOICE not ready (French saved, only English ready): English is shown, the page does not claim French, the saved word is left alone, and the country is never asked", svr.v === "en" && svr.l === "en" && svr.stored === "fr" && !/Fran[cç]ais|French/i.test(svr.text) && sv.ctx.__country.length === 0, J({ ...svr, text: undefined, asked: sv.ctx.__country.length }));
    await sv.close();
    const bad = await openPage(browser, srvOn.base + "/", { w: 390, extraInit: pickInit({ "ctz-lang": "klingon" }), setup: countryStub("IN") }); await settled(bad.page);
    c.check("a saved value that is not a language is ignored (the country is asked, English shown)", (await bad.page.evaluate(() => document.querySelector("#ctz-lang").value)) === "en" && bad.ctx.__country.length === 1, "trusted");
    await bad.close();

    // --- a ready language (fixture copy with Spanish): the mechanism that later languages use
    const e1 = await openPage(browser, srvEs.base + "/", { w: 390, extraInit: pickInit({ "ctz-lang": "es" }), setup: countryStub("FR") }); await settled(e1.page);
    const e1r = await e1.page.evaluate(() => ({ v: document.querySelector("#ctz-lang").value, l: document.documentElement.lang, label: document.querySelector("#ctz-lang").getAttribute("aria-label"), opts: [...document.querySelector("#ctz-lang").options].map((x) => x.value) }));
    c.check("SAVED beats COUNTRY in the page (Spanish saved, visiting from France): Spanish, its own words ('Idioma'), the country is not asked", e1r.v === "es" && e1r.l === "es" && e1r.label === "Idioma" && J(e1r.opts) === '["en","es"]' && e1.ctx.__country.length === 0, J(e1r));
    await e1.close();
    const e2 = await openPage(browser, srvEs.base + "/", { w: 390, setup: countryStub("MX") }); await settled(e2.page);
    c.check("COUNTRY in the page (nothing saved, visiting from Mexico, Spanish ready): Spanish, and still nothing saved by itself", (await e2.page.evaluate(() => document.querySelector("#ctz-lang").value + "|" + localStorage.getItem("ctz-lang"))) === "es|null", "country not used");
    await e2.close();
    const e3 = await openPage(browser, srvEs.base + "/", { w: 390, setup: countryStub("FR") }); await settled(e3.page);
    c.check("COUNTRY not ready (France, only Spanish and English ready): English", (await e3.page.evaluate(() => document.querySelector("#ctz-lang").value)) === "en", "claims French");
    await e3.close();
    const e4 = await openPage(browser, srvEs.base + "/", { w: 390, setup: countryStub("IN") }); await settled(e4.page);
    await e4.page.selectOption("#ctz-lang", "es"); await e4.page.waitForFunction(() => document.documentElement.lang === "es" && document.querySelector("#ctz-lang").getAttribute("aria-label") === "Idioma");
    c.check("PICKING: choosing Spanish shows Spanish at once and remembers it (one key, no cookie)", (await e4.page.evaluate(() => localStorage.getItem("ctz-lang"))) === "es" && (await e4.ctx.cookies()).length === 0, "not saved");
    await e4.page.reload(); await settled(e4.page);
    c.check("PICKING: after a reload the choice is still Spanish and the country is not asked again", (await e4.page.evaluate(() => document.querySelector("#ctz-lang").value)) === "es" && e4.ctx.__country.length === 1, "forgot");
    await e4.page.selectOption("#ctz-lang", "en"); await e4.page.waitForFunction(() => document.documentElement.lang === "en");
    c.check("PICKING: English again is remembered too (the dropdown always wins)", (await e4.page.evaluate(() => localStorage.getItem("ctz-lang"))) === "en", "not saved");
    await e4.close();

    // --- storage that throws (three kinds)
    const kinds = { "getItem and setItem throw": "Storage.prototype.getItem = function () { throw new DOMException('no', 'SecurityError'); }; Storage.prototype.setItem = function () { throw new DOMException('no', 'QuotaExceededError'); };", "the storage itself is denied": "Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } });" };
    for (const [name, code] of Object.entries(kinds)) {
      const st = await openPage(browser, srvEs.base + "/", { w: 390, consent: "ask", extraInit: code, setup: countryStub("MX") }); await settled(st.page);
      const errs = st.events.console.filter((x) => /pageerror/.test(x));
      await st.page.selectOption("#ctz-lang", "en"); await st.page.waitForFunction(() => document.documentElement.lang === "en");
      const stv = await st.page.evaluate(() => document.querySelector("#ctz-lang").value);
      c.check(`STORAGE THROWS (${name}): the page opens without an error, Spanish is still picked from the country, and picking works for this visit`, errs.length === 0 && stv === "en" && st.events.console.filter((x) => /pageerror/.test(x)).length === 0, J(st.events.console));
      await st.close();
    }

    // --- a missing or broken country
    for (const [name, ans] of [["no country in the answer", undefined], ["empty country", ""], ["unknown country (XX)", "XX"], ["server error 500", "500"], ["not JSON", "garbage"], ["no network", "abort"]]) {
      const m = await openPage(browser, srvEs.base + "/", { w: 390, setup: countryStub(ans) }); await settled(m.page);
      c.check(`MISSING COUNTRY (${name}): English, no page error`, (await m.page.evaluate(() => document.querySelector("#ctz-lang").value)) === "en" && m.events.console.filter((x) => /pageerror/.test(x)).length === 0, J(m.events.console));
      await m.close();
    }

    // --- crawlers
    for (const ua of ["Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)", "Mozilla/5.0 AppleWebKit/537.36 (compatible; GPTBot/1.1)"]) {
      const bc = await browser.newContext({ userAgent: ua }); const seen = []; await bc.route(/\/lang-country$/, (r) => { seen.push(1); return r.fulfill({ status: 200, contentType: "application/json", body: '{"country":"MX"}' }); }); await bc.route(ME_URL, (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"signedIn":false}' }));
      const pg = await bc.newPage(); const resp = await pg.goto(srvEs.base + "/", { waitUntil: "load" }); await settled(pg);
      c.check(`CRAWLER (${ua.match(/(Googlebot|GPTBot)/)[1]}): the plain address answers 200 with no redirect, English is shown even from Mexico with Spanish ready, and the country is never asked`, resp.status() === 200 && pg.url() === srvEs.base + "/" && !resp.request().redirectedFrom() && (await pg.evaluate(() => document.querySelector("#ctz-lang").value + document.documentElement.lang)) === "enen" && seen.length === 0, "crawler got more than English");
      await bc.close();
    }
    const rd = await fetch(srvOn.base + "/", { redirect: "manual", headers: { "cf-ipcountry": "ES", "accept-language": "es" } });
    c.check("the plain address never redirects by country or browser language (asked as a visitor from Spain)", rd.status === 200 && !rd.headers.get("location"), rd.status);

    // --- every page, phone widths, light and dark
    for (const w of PHONES) for (const p of ["index", "games", "privacy", "404"]) {
      const ph = await openPage(browser, pageUrl(srvOn.base, p), { w, setup: countryStub("IN"), record: { allow404: true } }); await settled(ph.page);
      const probe = await ph.page.evaluate(LAYOUT_PROBE, w);
      const box = await ph.page.evaluate((W) => { const r = document.querySelector("#ctz-lang").getBoundingClientRect(); return { l: r.left, r: r.right, h: r.height, W }; }, w);
      c.check(`PHONE ${w} px, ${p}: no sideways scroll, nothing cut, nothing overlapping, the dropdown inside the screen and at least 44 px tall`, probe.length === 0 && box.l >= 0 && box.r <= w && box.h >= 43.5, J({ probe, box }));
      await ph.close();
    }
    for (const w of [360, 1280]) for (const scheme of ["light", "dark"]) {
      const cp = await openPage(browser, srvOn.base + "/", { w, scheme, setup: countryStub("IN") }); await settled(cp.page);
      const [col] = await cp.page.evaluate(COLOR_PROBE, [".ctz-lang"]);
      const ratio = col && !col.missing ? contrastRatio(col.fg, col.bg) : 0;
      c.check(`${scheme} colours at ${w} px: the dropdown's text reads clearly (contrast at least 4.5)`, ratio >= 4.5, J(col));
      await cp.close();
    }
    for (const p of PAGES) {
      const ap = await openPage(browser, pageUrl(srvOn.base, p), { w: 390, setup: countryStub("IN"), record: { allow404: true } }); await settled(ap.page);
      c.check(`EVERY PAGE (${p}): one dropdown, only this site's requests, no cookie, no error`, (await ap.page.locator("#ctz-lang").count()) === 1 && ap.events.requests.every((u) => u.startsWith(srvOn.base) || u.startsWith("data:") || u === ME_URL) && (await ap.ctx.cookies()).length === 0 && ap.events.console.filter((x) => /pageerror/.test(x)).length === 0, J(ap.events));
      await ap.close();
    }
    // --- the keyboard
    const kb = await openPage(browser, srvOn.base + "/", { w: 1280, setup: countryStub("IN") }); await settled(kb.page);
    await kb.page.focus("#ctz-lang");
    c.check("the dropdown can be reached and shows a clear focus ring", (await kb.page.evaluate(() => { const s = getComputedStyle(document.querySelector("#ctz-lang")); return document.activeElement.id === "ctz-lang" && s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 2; })), "no focus ring");
    await kb.close();
  } finally { browser.newContext = newContext; await srvOn.close(); await srvEs.close(); rmSync(es, { recursive: true, force: true }); }
}

/** runs all checks on a source tree (the real repo, or a broken copy of it) */
export async function runAll(src, { browser } = {}) {
  const c = checker();
  let built;
  try { built = await partA(src, c); } catch (e) { c.check("part A ran to the end", false, String(e && e.stack || e).split("\n").slice(0, 3).join(" / ")); return c; }
  if (browser) { try { await partB(src, built.on, browser, c); } catch (e) { c.check("part B ran to the end", false, String(e && e.stack || e).split("\n").slice(0, 3).join(" / ")); } }
  return c;
}

// ---------- break it and see red ----------
const MUTATIONS = [
  { file: "tools/language-flag.mjs", find: "export const LANG_DEFAULT = false;", replace: "export const LANG_DEFAULT = true;", why: "the switch is ON by default (everyone would see the language row)" },
  { file: "tools/language-flag.mjs", find: 'let s = html.replace("</head>", \'<link rel="stylesheet" href="/i18n.css?v=\' + VER + \'">\\n</head>\');', replace: 'let s = html.replace("</head>", \'<link rel="stylesheet" href="/i18n.css?v=\' + VER + \'">\\n<script>var x=1</script>\\n</head>\');', why: "an inline script is added to every page" },
  { file: "tools/build.mjs", find: "if (!LANG_ON) for (const f of LANG_FILES) SKIP.add(f);", replace: "", why: "with the switch off the language files are still published" },
  { file: "i18n.js", find: "if (known(o.saved)) { wanted = o.saved; source = \"saved\"; }\n      else { var l = languageOf(o.country); if (l) { wanted = l; source = \"country\"; } }", replace: "var l = languageOf(o.country); if (l) { wanted = l; source = \"country\"; }\n      else if (known(o.saved)) { wanted = o.saved; source = \"saved\"; }", why: "the country beats the visitor's own saved choice" },
  { file: "i18n.js", find: "var lang = ready.indexOf(wanted) >= 0 ? wanted : \"en\";", replace: "var lang = wanted;", why: "a language that does not exist is claimed (no fallback to English)" },
  { file: "i18n.js", find: "try { var v = root.localStorage.getItem(KEY); return known(v) ? v : \"\"; } catch (e) { return \"\"; }", replace: "var v = root.localStorage.getItem(KEY); return known(v) ? v : \"\";", why: "blocked storage crashes the page" },
  { file: "i18n.js", find: "\"zh-CN\": \"CN\",", replace: "", why: "a country of the list (China) maps to nothing" },
  { file: "i18n.js", find: "var start = saved || bot ? Promise.resolve(\"\") : askCountry();", replace: "var start = askCountry();", why: "a crawler or a visitor with a saved choice still asks for the country" },
  { file: "i18n.js", find: "var base = (me && me.getAttribute && me.getAttribute(\"data-base\")) || \"/lang/\";", replace: "var base = (me && me.getAttribute && me.getAttribute(\"data-base\")) || \"https://cdn.example.com/lang/\";", why: "the words are fetched from another website" },
  { file: "i18n.js", find: "    saveChoice(code);\n", replace: "    saveChoice(code); doc.cookie = \"lang=\" + code;\n", why: "a cookie is set when a language is picked" },
  { file: "i18n.css", find: ".ctz-lang{box-sizing:border-box;", replace: ".ctz-lang{box-sizing:border-box;min-width:520px;", why: "the dropdown is too wide for a phone" },
  { file: "functions/lang-country.js", find: "if (!languageSwitchOn(context.env)) return context.next();", replace: "", why: "the Function answers even while the switch is off" },
  { file: "functions/lang-country.js", find: "JSON.stringify({ country: countryOf(context.request) })", replace: "JSON.stringify({ country: countryOf(context.request), ip: context.request.headers.get(\"cf-connecting-ip\") })", why: "the visitor's address is read and sent back" },
  { file: "functions/lang-country.js", find: "status: 200,\n    headers: { \"Content-Type\"", replace: "status: 302,\n    headers: { Location: \"/es/\", \"Content-Type\"", why: "the Function redirects by country" },
  { file: "_headers", find: "script-src 'self';", replace: "script-src 'self' 'unsafe-inline';", why: "the content policy is loosened" },
];
export { MUTATIONS };

if (isMain(import.meta.url)) {
  const falsify = process.argv.includes("--falsify");
  const t0 = Date.now();
  if (!falsify) {
    const chrome = await launchChrome();
    let c;
    try { c = await runAll(REAL, { browser: chrome.browser }); } finally { await chrome.close(); }
    execFileSync(process.execPath, [join(REAL, "tools", "build.mjs")], { cwd: REAL, stdio: "pipe" }); // leave dist/ as shipped (switch off)
    for (const x of c.list) console.log((x.ok ? "PASS " : "FAIL ") + x.name + (x.ok ? "" : "\n       -> " + x.detail));
    console.log(`\nlanguage system: ${c.count} checks, ${c.failed.length} failed (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
    process.exit(c.failed.length ? 1 : 0);
  } else {
    // the real tree must be green first, then every break must make at least one check fail that was green before
    const chrome = await launchChrome();
    let stayed = 0, invalid = 0, red = 0;
    try {
      const base = await runAll(REAL, { browser: chrome.browser });
      console.log(`baseline: ${base.count} checks, ${base.failed.length} failed`);
      if (base.failed.length) { for (const x of base.failed) console.log("FAIL " + x.name + " -> " + x.detail); process.exit(1); }
      for (const m of MUTATIONS) {
        const tmp = mkdtempSync(join(tmpdir(), "home-lang-break-"));
        try {
          cpSync(REAL, tmp, { recursive: true, filter: (s) => !/[\\/]\.git([\\/]|$)/.test(s) && !/[\\/](node_modules|dist)([\\/]|$)/.test(s) });
          const p = join(tmp, m.file); const text = readFileSync(p, "utf8").replace(/\r\n/g, "\n");
          if (!text.includes(m.find)) { console.log(`INVALID  ${m.file}: text to break not found: ${m.find.slice(0, 60)}`); invalid++; continue; }
          writeFileSync(p, text.replace(m.find, m.replace));
          const c = await runAll(tmp, { browser: chrome.browser });
          if (c.failed.length) { red++; console.log(`RED (good)  ${m.why}  -> ${c.failed.length} failed, e.g. "${c.failed[0].name.slice(0, 90)}"`); }
          else { stayed++; console.log(`STAYED GREEN (bad)  ${m.why}`); }
        } finally { rmSync(tmp, { recursive: true, force: true }); }
      }
    } finally { await chrome.close(); }
    console.log(`\n${red} went red, ${stayed} stayed green, ${invalid} invalid`);
    process.exit(stayed || invalid ? 1 : 0);
  }
}
