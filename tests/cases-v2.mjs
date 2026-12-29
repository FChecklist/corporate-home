// Case T28 (2.6.0): owner ruling X8, only India. Case T27 (2.6.0): the small mark 139 on every page. Case T25 (2.4.1): llms.txt. Cases T16 to T24: the Home v2.0.0 behaviours (T16-T21) and the 2.1.0 honesty fixes (T22 offline copy and privacy signal, T23 360 px) and the 2.2.0 staying-signed-in call (T24). Each one has a break-it-and-see-red run in tests/falsify.mjs.
//   T16 cookie choice   T17 one sign-in gate (first visit, repeat visit, hand-off)   T18 SEO   T19 pricing packs
//   T20 the owner's wording rules (suite rules 1.1)   T21 version, footer, /changes
import { withoutChatHost, withoutChatName } from "../tools/chat-flag.mjs";
import { readFileSync, existsSync, statSync, cpSync, mkdtempSync, rmSync, copyFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { HIDDEN_GAMES } from "../tools/visible-games.mjs";
import { renderBar } from "./bar-render.mjs";
import { PAGES, pageUrl, openPage, listFiles, read, startServer, LAYOUT_PROBE, ME_URL } from "./lib.mjs";

const text = (html) => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<svg[\s\S]*?<\/svg>/g, " ").replace(/<[^>]+>/g, " ").replace(/&middot;/g, "·").replace(/&rarr;/g, "→").replace(/&rsquo;/g, "\u2019").replace(/&ldquo;|&rdquo;/g, '"').replace(/&#8377;/g, "\u20B9").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&copy;/g, "©").replace(/\s+/g, " ").trim();
const CONSOLE = "https://console.corporatetambola.com/";
// the games' one price table (owner ruling 3 Dec 2026, final): participants, rupees, whole US dollars
const TABLE = [[100, 2399, 34], [250, 3499, 51], [500, 4699, 67], [750, 5899, 84], [1000, 7099, 101], [2500, 11799, 169], [5000, 17699, 253], [10000, 29499, 421]];
const BILLING = "Billing records are kept as the law requires."; // suite rules v1.2: no 'we', no reasons given
const OLD_PRICES = /2,872|4,872|7,882|\b(2872|4872|7882)\b/; // superseded 3 Dec 2026: in no deployed file
// reads the cups and the See all sizes list of pricing.html: [participants, rupees, dollars] each
const amounts = (frag) => [...frag.matchAll(/<li(?: class="[^"]*")? data-participants="(\d+)">[\s\S]*?<\/li>/g)].map((m) => { const t = text(m[0]); const r = t.match(/\u20B9([\d,]+) \/ US\$(\d+)/); return r ? [Number(m[1]), Number(r[1].replace(/,/g, "")), Number(r[2])] : null; });
const priceLists = (html) => ({ cups: amounts((html.match(/<ul class="cups"[\s\S]*?<\/ul>/) || [""])[0]), sizes: amounts((html.match(/<ul class="sizes"[\s\S]*?<\/ul>/) || [""])[0]) });
const allFiles = (dir, rel = "") => readdirSync(join(dir, rel), { withFileTypes: true }).flatMap((e) => e.isDirectory() ? allFiles(dir, rel + e.name + "/") : [rel + e.name]);
const INDEXED = ["index", "games", "how-it-works", "for-hr", "pricing", "privacy", "terms", "contact", "changes"];
const pathOf = (p) => (p === "index" ? "/" : "/" + p);
const stubConsoleRoute = (/** @type {any} */ ctx) => ctx.route(/^https:\/\/console\.corporatetambola\.com\//, (/** @type {any} */ r) => r.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>console</title><p>console</p>" }));
const stubConsole = (ctx) => ctx.route(/^https:\/\/console\.corporatetambola\.com\//, (r) => r.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>console</title><p>console</p>" }));

// Owner ruling X8: the words are built from pieces so that a plain search of the repository finds them nowhere, not even in the tests.
export const X8_WORDS = [["Ghazi", "abad"], ["Shi", "pra"], ["Krishna", " Vista"], ["Indira", "puram"], ["B-", "1105"], ["201", "014"], ["Uttar", " Pradesh"], ["Sec", "tor 14"], ["Guru", "gram"], ["Gur", "gaon"], ["Vai", "bhav Khand"]].map((p) => p.join(""));
const X8_BASE = [...X8_WORDS, "streetAddress", "postalCode"].map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(" ", "\\s+")).join("|");
const X8_RE = new RegExp(X8_BASE);
const X8_RE_I = new RegExp(X8_BASE, "i");
export const CASES_V2 = [
  { id: "T16", name: "Cookie choice: asks on a first visit, stores nothing before the answer, No is the default, two equal buttons, works by keyboard, phone fits", async run({ base, browser, c }) {
    // first visit, nothing answered
    const o = await openPage(browser, base + "/", { w: 1280, consent: "ask" });
    const { page, ctx } = o;
    c.check("first visit: the cookie choice is shown", await page.locator("#consent").isVisible(), "no banner");
    c.check("the banner is a labelled region", (await page.locator("#consent").getAttribute("role")) === "region" && !!(await page.locator("#consent").getAttribute("aria-label")), "no label");
    const txt = (await page.locator("#consent").innerText()).replace(/\s+/g, " ");
    c.check("honest words: no advertising, no tracking, no visit counting; says the offline copy needs a yes", /No advertising, no tracking, no visit counting/.test(txt) && /offline copy/.test(txt) && !/sends? nothing|Nothing is sent/i.test(txt), txt);
    const btn = await page.evaluate(() => [...document.querySelectorAll("#consent button")].map((b) => { const r = b.getBoundingClientRect(), s = getComputedStyle(b); return { t: b.textContent, w: Math.round(r.width), h: Math.round(r.height), bg: s.backgroundColor, color: s.color, fw: s.fontWeight, fs: s.fontSize, bd: s.borderColor }; }));
    c.check("exactly two buttons: No, thanks / Yes, remember me", btn.length === 2 && btn[0].t === "No, thanks" && btn[1].t === "Yes, remember me", JSON.stringify(btn));
    c.check("equal prominence: same size, colours and weight (no dark pattern)", btn.length === 2 && btn[0].w === btn[1].w && btn[0].h === btn[1].h && btn[0].bg === btn[1].bg && btn[0].color === btn[1].color && btn[0].fw === btn[1].fw && btn[0].fs === btn[1].fs && btn[0].bd === btn[1].bd, JSON.stringify(btn));
    c.check("a button is at least 44 px tall", btn.every((b) => b.h >= 44), JSON.stringify(btn));
    c.check("no choice is pre-selected: nothing stored, no cookie, before the answer", (await page.evaluate(() => localStorage.length + sessionStorage.length)) === 0 && (await ctx.cookies()).length === 0 && (await page.evaluate(() => document.cookie)) === "" && (await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length + (await caches.keys()).length)) === 0, "stored before consent");
    c.check("no request leaves this site before the answer, except the console's plain \"am I signed in?\" question (T24); that question sends no cookie of this site and stores nothing", o.events.requests.every((u) => u.startsWith(base) || u.startsWith("data:") || u === ME_URL), o.events.requests.filter((u) => !u.startsWith(base) && u !== ME_URL).join(" "));
    // the page still works while the question is open: nothing is blocked, the sign-in link is a plain link
    await stubConsole(ctx);
    await page.locator("#consent button[data-consent=no]").click();
    c.check("No: the banner goes away", !(await page.locator("#consent").count()), "still there");
    const st = await page.evaluate(() => JSON.parse(localStorage.getItem("ctz-consent") || "null"));
    c.check("No: the answer is stored as comfort=false, and nothing else is stored", !!st && st.comfort === false && (await page.evaluate(() => Object.keys(localStorage).join())) === "ctz-consent", JSON.stringify(st));
    await page.locator("a[data-gate]:not([data-demo])").first().click({ force: true });
    await page.waitForURL(/console\.corporatetambola\.com/);
    const afterNo = await page.evaluate(() => Object.keys(localStorage).join());
    c.check("No: clicking Sign in does not store a visit note", !/ctz-visited/.test(afterNo) || false, afterNo);
    await page.goBack();
    await page.reload();
    c.check("after an answer the question is not asked again", !(await page.locator("#consent").count()), "asked again");
    // Yes
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.locator("#consent button[data-consent=yes]").click();
    const yes = await page.evaluate(() => JSON.parse(localStorage.getItem("ctz-consent")));
    c.check("Yes: stored as comfort=true", yes && yes.comfort === true, JSON.stringify(yes));
    c.check("Yes: nothing leaves this site", o.events.requests.every((u) => u.startsWith(base) || u.startsWith("data:") || /console\.corporatetambola\.com/.test(u)), o.events.requests.join(" "));
    await page.locator("a[data-gate]:not([data-demo])").first().click({ force: true });
    await page.waitForURL(/console\.corporatetambola\.com/);
    await page.goBack();
    c.check("Yes: clicking Sign in stores the visit note (and only then)", (await page.evaluate(() => localStorage.getItem("ctz-visited"))) === "1", "no note");
    // the footer button reopens it, focus goes to the first button, Escape closes it and returns focus
    await page.locator("[data-consent-open]").first().focus();
    await page.keyboard.press("Enter");
    c.check("Cookie choices (footer) reopens the question and focuses No, thanks", await page.evaluate(() => document.activeElement && document.activeElement.getAttribute("data-consent") === "no"), "focus elsewhere");
    await page.keyboard.press("Tab"); await page.keyboard.press("Enter");
    c.check("by keyboard: Tab then Enter picks Yes, remember me", (await page.evaluate(() => JSON.parse(localStorage.getItem("ctz-consent")).comfort)) === true, "not yes");
    await page.locator("[data-consent-open]").first().click();
    await page.keyboard.press("Escape");
    c.check("Escape closes the question without changing the answer, focus returns to the footer button", !(await page.locator("#consent").count()) && (await page.evaluate(() => document.activeElement && document.activeElement.hasAttribute("data-consent-open"))), "focus lost");
    await page.locator("[data-consent-open]").first().click();
    await page.locator("#consent button[data-consent=no]").click();
    c.check("changing to No removes the visit note and sets comfort=false", (await page.evaluate(() => localStorage.getItem("ctz-visited"))) === null && (await page.evaluate(() => JSON.parse(localStorage.getItem("ctz-consent")).comfort)) === false, "note kept");
    await o.close();
    // storage blocked: still asks, still works, no error
    const blocked = await openPage(browser, base + "/", { w: 1280, consent: "ask", extraInit: () => { Object.defineProperty(window, "localStorage", { get() { throw new Error("blocked"); } }); } });
    c.check("storage blocked: the question still shows and can be answered", await blocked.page.locator("#consent").isVisible(), "no banner");
    await blocked.page.locator("#consent button[data-consent=no]").click();
    c.check("storage blocked: no error in the console", blocked.events.console.length === 0, blocked.events.console.join(" | "));
    await blocked.close();
    // the open question passes the automatic accessibility scan (colours, names, roles), light and dark, phone and laptop
    const axeSrc = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
    for (const [scheme, w] of /** @type {[string, number][]} */ ([["light", 360], ["dark", 360], ["light", 1280], ["dark", 1280]])) {
      const x = await openPage(browser, base + "/", { w, scheme, consent: "ask" });
      await x.page.evaluate(axeSrc);
      const res = await x.page.evaluate(async () => (await /** @type {any} */ (window).axe.run({ exclude: [[".mark139"]] }, { resultTypes: ["violations"] })).violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id + " x" + v.nodes.length + " " + (v.nodes[0] && v.nodes[0].target.join(" "))));
      c.check(`question open, ${scheme} ${w}: axe serious/critical = 0`, res.length === 0, res.join(" | "));
      await x.close();
    }
    // a phone: the question must not eat the screen and must be reachable
    for (const w of [320, 360, 390]) {
      const m = await openPage(browser, base + "/", { w, consent: "ask" });
      const r = await m.page.evaluate(() => { const b = document.getElementById("consent").getBoundingClientRect(); return { h: b.height, vh: innerHeight, left: b.left, right: b.right, vw: innerWidth, sw: document.documentElement.scrollWidth }; });
      c.check(`phone @${w}: the question takes at most 60% of the screen and fits the width`, r.h <= r.vh * 0.6 && r.left >= 0 && r.right <= r.vw + 1 && r.sw <= r.vw + 1, JSON.stringify(r));
      await m.close();
    }
  } },

  { id: "T17", name: "One sign-in, in one place: every Sign in / Start / demo link goes to the console; no login or payment on this site; first visit, repeat visit and hand-off", async run({ base, browser, root, c }) {
    for (const f of listFiles(root)) {
      const html = read(root, f);
      const all = [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map((m) => ({ attrs: m[1], href: (m[1].match(/href="([^"]*)"/) || [])[1] || "", label: text(m[2]) }));
      const gate = all.filter((a) => /^(sign in|sign in or start|free up to 10 people|try it|your console|go to your console)/i.test(a.label) || /\bdata-gate\b/.test(a.attrs));
      c.check(`${f}: has at least one console link`, f === "offline.html" || f === "404.html" || gate.length >= 1, "none");
      for (const a of gate) {
        const u = a.href.replace(/&amp;/g, "&");
        c.check(`${f}: "${a.label}" goes to the console`, u.startsWith(CONSOLE + "?"), u);
        const q = new URL(u).searchParams;
        c.check(`${f}: "${a.label}" carries only from=home, visit=first and (demo) demo=`, [...q.keys()].every((k) => ["from", "visit", "demo"].includes(k)) && q.get("from") === "home" && q.get("visit") === "first", u);
        c.check(`${f}: "${a.label}" opens in the same tab (no pop-up)`, !/target=/.test(a.attrs), a.attrs);
      }
      c.check(`${f}: no link to a sign-in, login or /zc page on any host`, !all.some((a) => /\/(zc|signin|sign-in|login|log-in|auth)(\b|[/?#.])/i.test(a.href) && !a.href.startsWith(CONSOLE)), all.find((a) => /\/(zc|signin|login)/i.test(a.href))?.href);
      c.check(`${f}: no form, no password or e-mail box, no payment script`, !/<form\b|<input\b|type="password"|razorpay\.com|<script[^>]*(razorpay|stripe|paypal|checkout)/i.test(html), "login or payment on home");
    }
    // behaviour in a real browser
    const o = await openPage(browser, base + "/", { w: 1280, consent: "ask" });
    const { page, ctx } = o;
    await stubConsole(ctx);
    await page.waitForTimeout(600);
    c.check("home never sends you anywhere by itself (no automatic redirect)", new URL(page.url()).origin === base, page.url());
    const first = await page.evaluate(() => [...document.querySelectorAll("a[data-gate]:not([data-demo])")].map((a) => ({ t: a.textContent, h: a.getAttribute("href") })));
    c.check("first visit: the buttons say Sign in or start and carry visit=first", first.length >= 3 && first.every((a) => /^Sign in( or start)?$/.test(a.t) && /visit=first/.test(a.h)), JSON.stringify(first));
    // answer Yes, click Sign in: the console is reached with visit=first this time, and the visit is remembered
    await page.locator("#consent button[data-consent=yes]").click();
    await page.locator("a[data-gate]:not([data-demo])").first().click({ force: true });
    await page.waitForURL(/console\.corporatetambola\.com/);
    const u1 = new URL(page.url());
    c.check("hand-off: the console gets from=home and visit=first on the first click", u1.origin + u1.pathname === CONSOLE && u1.searchParams.get("from") === "home" && u1.searchParams.get("visit") === "first", page.url());
    c.check("hand-off: the address has no password, token, ID or e-mail in it", ![...u1.searchParams.keys()].some((k) => !["from", "visit", "demo"].includes(k)) && !/@|token|key|pass/i.test(page.url()), page.url());
    await page.goto(base + "/");
    await page.waitForFunction(() => document.querySelector("a[data-gate]:not([data-demo])").textContent !== "Sign in" || true);
    const rep = await page.evaluate(() => [...document.querySelectorAll("a[data-gate]:not([data-demo])")].map((a) => ({ t: a.textContent, h: a.getAttribute("href") })));
    c.check("repeat visit (said yes before): the buttons say Your console / Go to your console and carry visit=repeat", rep.length >= 3 && rep.every((a) => /^(Your console|Go to your console)$/.test(a.t) && /visit=repeat/.test(a.h)), JSON.stringify(rep));
    c.check("repeat visit: still no automatic redirect", new URL(page.url()).origin === base, page.url());
    const demo = await page.evaluate(() => [...document.querySelectorAll("a[data-demo]")].map((a) => ({ t: a.textContent, h: a.getAttribute("href") })));
    c.check("repeat visit: the free-demo link keeps its words", demo.length >= 1 && demo.some((a) => /Free up to 10 people/.test(a.t)) && demo.every((a) => !/^(Your console|Go to your console|Open Console)$/.test(a.t) && /demo=(tambola|bingo|luckydraw)/.test(a.h)), JSON.stringify(demo));
    await page.locator("a[data-gate]:not([data-demo])").first().click({ force: true });
    await page.waitForURL(/console\.corporatetambola\.com/);
    c.check("hand-off on a repeat visit: the console gets visit=repeat", new URL(page.url()).searchParams.get("visit") === "repeat", page.url());
    // saying No later puts it all back
    await page.goto(base + "/");
    await page.locator("[data-consent-open]").first().click();
    await page.locator("#consent button[data-consent=no]").click();
    const back = await page.evaluate(() => [...document.querySelectorAll("a[data-gate]:not([data-demo])")].map((a) => ({ t: a.textContent, h: a.getAttribute("href") })));
    c.check("answering No puts the first-visit words and visit=first back, and forgets the visit", back.every((a) => /^Sign in( or start)?$/.test(a.t) && /visit=first/.test(a.h)) && (await page.evaluate(() => localStorage.getItem("ctz-visited"))) === null, JSON.stringify(back));
    await o.close();
    // said No first: a click never stores a visit, so the next visit is a first visit
    const n = await openPage(browser, base + "/", { w: 1280, consent: "ask" });
    await stubConsole(n.ctx);
    await n.page.locator("#consent button[data-consent=no]").click();
    await n.page.locator("a[data-gate]:not([data-demo])").first().click({ force: true });
    await n.page.waitForURL(/console\.corporatetambola\.com/);
    await n.page.goto(base + "/");
    c.check("said No: a click on Sign in remembers nothing (next visit is still a first visit)", (await n.page.evaluate(() => localStorage.getItem("ctz-visited"))) === null && /Sign in/.test(await n.page.locator("a[data-gate]:not([data-demo])").first().textContent()), "visit remembered without consent");
    await n.close();
    // without script the links still work
    const ns = await browser.newContext({ javaScriptEnabled: false });
    const np = await ns.newPage(); await np.goto(base + "/");
    const href = await np.locator("a[data-gate]:not([data-demo])").first().getAttribute("href");
    c.check("without JavaScript the Sign in link is a plain link to the console", href && href.startsWith(CONSOLE + "?"), href);
    await ns.close();
  } },

  { id: "T18", name: "SEO: title, description, canonical, Open Graph, structured data, one H1, sitemap, robots, fast images", async run({ base, root, c }) {
    const titles = new Set(), descs = new Set();
    const sitemap = read(root, "sitemap.xml");
    for (const f of listFiles(root)) {
      const p = f.replace(/\.html$/, ""), html = read(root, f), indexable = INDEXED.includes(p);
      const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || "", desc = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "";
      const t = text(title);
      c.check(`${f}: title is 15 to 65 characters and says Corporate Games`, t.length >= 15 && t.length <= 65 && /Corporate Games/.test(t), `${t.length}: ${t}`);
      c.check(`${f}: title is unique`, !titles.has(t), t); titles.add(t);
      const d = text(desc);
      c.check(`${f}: description is ${indexable ? "50 to 170" : "at least 10"} characters`, indexable ? d.length >= 50 && d.length <= 170 : d.length >= 10, d.length + ": " + d);
      c.check(`${f}: description is unique`, !descs.has(d), d); descs.add(d);
      c.check(`${f}: exactly one h1`, (html.match(/<h1\b/g) || []).length === 1, (html.match(/<h1\b/g) || []).length);
      const robots = (html.match(/<meta name="robots" content="([^"]*)"/) || [])[1] || "";
      c.check(`${f}: robots meta: ${indexable ? "index" : "noindex"}`, indexable ? /index/.test(robots) && !/noindex/.test(robots) : /noindex/.test(robots), robots);
      if (!indexable) continue;
      const url = "https://home.corporatetambola.com" + (p === "index" ? "/" : "/" + p);
      c.check(`${f}: canonical is the full address of this page`, html.includes(`<link rel="canonical" href="${url}">`), url);
      c.check(`${f}: sitemap lists it, with a date`, new RegExp(`<loc>${url.replace(/[.]/g, "\\.")}</loc><lastmod>\\d{4}-\\d{2}-\\d{2}</lastmod>`).test(sitemap), url);
      const og = (k) => (html.match(new RegExp(`<meta property="og:${k}" content="([^"]*)"`)) || [])[1];
      c.check(`${f}: Open Graph title, description, url, image (1200x630, with a text alternative)`, og("title") && og("description") && og("url") === url && /^https:\/\/home\.corporatetambola\.com\/og-image\.png$/.test(og("image") || "") && og("image:width") === "1200" && og("image:height") === "630" && !!og("image:alt"), JSON.stringify([og("title"), og("url"), og("image")]));
      c.check(`${f}: Open Graph text equals the page title and description`, text(og("title") || "") === t && text(og("description") || "") === d, og("title"));
      c.check(`${f}: Twitter card is summary_large_image`, /<meta name="twitter:card" content="summary_large_image">/.test(html), "no card");
      // structured data: every block parses, has a type, and says only things the page says
      const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
      let parsed = []; let parseErr = "";
      for (const b of blocks) { try { parsed.push(JSON.parse(b)); } catch (e) { parseErr = e.message; } }
      c.check(`${f}: structured data parses (${blocks.length} blocks)`, blocks.length >= 1 && !parseErr && parsed.every((j) => j["@context"] === "https://schema.org" && j["@type"]), parseErr || "no block");
      if (p !== "index") c.check(`${f}: breadcrumb names this page and links to the right address`, parsed.some((j) => j["@type"] === "BreadcrumbList" && j.itemListElement.length === 2 && j.itemListElement[1].item === url), "no breadcrumb");
      else c.check(`${f}: Organization and WebSite data`, parsed.some((j) => j["@type"] === "Organization" && j.url === url) && parsed.some((j) => j["@type"] === "WebSite" && j.url === url), "missing");
    }
    // the sitemap lists exactly the indexable pages
    const locs = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
    c.check("sitemap lists exactly the indexable pages", JSON.stringify([...locs].sort()) === JSON.stringify(INDEXED.map((p) => "https://home.corporatetambola.com" + (p === "index" ? "/" : "/" + p)).sort()), locs.join(" "));
    const robotsTxt = read(root, "robots.txt");
    c.check("robots.txt: everyone may crawl, and it names the sitemap", /User-agent: \*\s+Allow: \//.test(robotsTxt) && /Sitemap: https:\/\/home\.corporatetambola\.com\/sitemap\.xml/.test(robotsTxt), robotsTxt.slice(0, 80));
    c.check("robots.txt: the page files are not blocked for ordinary crawlers", !/User-agent: \*[\s\S]{0,40}Disallow: \//.test(robotsTxt), "everything blocked");
    // owner decision, 28 Dec 2026: search engines and AI crawlers, training crawlers included, may read the site
    c.check("robots.txt: no crawler is named or shut out (one group for all, no Disallow)", (robotsTxt.match(/^User-agent:/gm) || []).length === 1 && !/^Disallow:\s*\S/m.test(robotsTxt), robotsTxt);
    c.check("_headers: no header tells AI crawlers to stay away", !/noai|noimageai/i.test(readFileSync(join(root, "..", "_headers"), "utf8")), "noai header");
    // images: the og image is a real 1200x630 PNG and small; any <img> has size, alt and lazy loading
    const png = readFileSync(join(root, "og-image.png"));
    c.check("og-image.png is a PNG, 1200 x 630, under 150 KB", png.subarray(1, 4).toString() === "PNG" && png.readUInt32BE(16) === 1200 && png.readUInt32BE(20) === 630 && png.length < 150 * 1024, `${png.readUInt32BE(16)}x${png.readUInt32BE(20)} ${png.length}`);
    for (const f of listFiles(root)) for (const m of read(root, f).matchAll(/<img\b[^>]*>/g)) c.check(`${f}: image has width, height, alt and loading=lazy (or is above the fold)`, /width="\d+"/.test(m[0]) && /height="\d+"/.test(m[0]) && /\balt="/.test(m[0]) && (/loading="lazy"/.test(m[0]) || /fetchpriority="high"/.test(m[0])), m[0]);
    for (const f of ["fonts/Inter-normal-400.woff2", "fonts/Fraunces-normal-500-700.woff2"]) c.check(`${f} is under 80 KB`, statSync(join(root, f)).size < 80 * 1024, statSync(join(root, f)).size);
    c.check("fonts are preloaded on the front page", /rel="preload" href="\/fonts\/Inter-normal-400\.woff2"/.test(read(root, "index.html")), "no preload");
  } },

  { id: "T19", name: "Pricing: the owner's three cups in rupees, no GST, paid only through IT Services by Rajat Agarwal and Razorpay, structured data agrees with the table", async run({ root, c }) {
    const html = read(root, "pricing.html");
    const { cups, sizes } = priceLists(html);
    c.check("the page shows exactly 3 cups", cups.length === 3 && cups.every(Boolean), String(cups.length));
    c.check("the 3 cups are exactly the table: 100 for 2,399 / US$34, 250 for 3,499 / US$51, 500 for 4,699 / US$67", JSON.stringify(cups) === JSON.stringify(TABLE.slice(0, 3)), JSON.stringify(cups));
    c.check("the See all sizes list is exactly the table's other five: 750, 1,000, 2,500, 5,000, 10,000 with their rupees and dollars", sizes.length === 5 && JSON.stringify(sizes) === JSON.stringify(TABLE.slice(3)), JSON.stringify(sizes));
    c.check("a See all sizes link points at the on-page list", /<a href="#all-sizes">See all sizes<\/a>/.test(html) && /id="all-sizes"/.test(html) && /id="sizes-list"/.test(html), "link");
    c.check("above 10,000: one gentle line inviting contact", /more than 10,000 participants\? Please get in touch/.test(text(html)), "line");
    c.check("250 is the one marked Most chosen, and only 250", /<li class="cup best" data-participants="250"><h3>Up to 250 participants<\/h3><p class="badge">Most chosen<\/p>/.test(html) && (text(html).match(/Most chosen/g) || []).length === 1, "badge");
    const t = text(html);
    c.check("rupees use the rupee sign, no Rs, and no old pack price or credit pack is left", /\u20B92,399/.test(t) && /US\$34/.test(t) && !/\bRs\b|\bINR\b/.test(t) && !OLD_PRICES.test(html) && !/\bcredits?\b|festive/i.test(t.split("Moneypenny Credits").join(" ")), "signs");
    c.check("no GST is added (said in words)", /no GST is added/i.test(t) && /GST is not charged/.test(t), "missing");
    c.check("the only payee is IT Services by Rajat Agarwal and the only way to pay is Razorpay", /The only payee is IT Services by Rajat Agarwal\. The only way to pay is Razorpay\./.test(t), "missing");
    c.check("the game only starts when you pay, and you pay inside the console", /The game only starts when you pay/.test(t) && /You pay inside your console/.test(t), "missing");
    c.check("the owner's sentence about software and subscription, word for word", t.includes("You don\u2019t have to buy software or a subscription or download anything. You only pay per game. Simple and easy."), "missing");
    c.check("this site takes no payment (the page says so)", /takes no payment and has no sign-in/.test(t), "missing");
    c.check("the page names the backend only as 'Moneypenny Credits' (owner order 4 Dec 2026), and no other payee", !/Moneypenny|PayU|Stripe|PayPal|Paytm|Cashfree/i.test(t.split("Moneypenny Credits").join(" ")), (t.split("Moneypenny Credits").join(" ").match(/Moneypenny|PayU|Stripe|PayPal/i) || [""])[0]);
    // the other pages say the same about who is paid
    for (const f of ["index.html", "how-it-works.html", "privacy.html", "contact.html", "for-hr.html", "games.html"]) c.check(`${f}: carries no price other than on the pricing page`, !/\u20B9|\$ ?\d|\bRs\.? ?\d/.test(text(read(root, f))), "price");
    c.check("the footer names the payee and Razorpay on every page", listFiles(root).filter((f) => !["404.html", "offline.html"].includes(f)).every((f) => /Payments are collected by IT Services by Rajat Agarwal, through Razorpay\./.test(text(read(root, f)))), "missing somewhere");
    // structured data = the table
    const ld = JSON.parse((html.match(/<script type="application\/ld\+json">(\{[\s\S]*?"OfferCatalog"[\s\S]*?\})<\/script>/) || [, "{}"])[1]);
    const offers = (ld.itemListElement || []).map((o) => [Number((o.name.match(/up to ([\d,]+)/i) || [, "0"])[1].replace(/,/g, "")), Number((o.priceSpecification.find((s) => s.priceCurrency === "INR") || {}).price), Number((o.priceSpecification.find((s) => s.priceCurrency === "USD") || {}).price)]);
    c.check("structured data (OfferCatalog) lists all eight sizes with the same rupees and dollars as the table", JSON.stringify(offers) === JSON.stringify(TABLE), JSON.stringify(offers));
    c.check("structured data says the seller is IT Services by Rajat Agarwal and the price has no GST", (ld.itemListElement || []).every((o) => o.seller && o.seller.name === "IT Services by Rajat Agarwal" && o.priceSpecification.every((s) => s.valueAddedTaxIncluded === false)), "seller or tax");
  } },

  { id: "T20", name: "The owner's wording rules v1.1: fairness, 24-hour deletion with IDs, privacy line, prizes, billing, no forbidden claims, no own login or payment, simple English", async run({ root, c }) {
    const T = (f) => text(read(root, f));
    const home = T("index.html"), priv = T("privacy.html"), how = T("how-it-works.html"), hr = T("for-hr.html"), pricing = T("pricing.html");
    const FAIR = "No one knows the next number: not the organizer, a host, a co-host, the AI assistant or even the software.";
    c.check("fairness line, word for word, on the home page, and only for the number games (Tambola and Bingo)", home.includes("Housie (Tambola) and Bingo. " + FAIR), "missing or not scoped");
    for (const f of listFiles(root).filter((x) => x !== "index.html")) c.check(`${f}: the fairness line is not claimed here (it is true only for the number games, and is said once on the home page)`, !text(read(root, f)).includes("No one knows the next number"), "claimed");
    c.check("24-hour deletion with IDs on the home page, how it works and privacy", /auto-deleted within 24 hours after the game ends/.test(home) && home.includes("invited Employee, Associate, Vendor or Member ID") && /auto-deleted within 24 hours after the game ends/.test(how) && how.includes("invited Employee, Associate, Vendor or Member ID") && priv.includes("Employee, Associate, Vendor or Member ID you invited") && /auto-deleted within 24 hours after the game ends/.test(priv), "missing");
    c.check("privacy line: designed to follow US privacy laws, EU GDPR and India\u2019s DPDP (home and privacy)", /Designed to follow US privacy laws, EU GDPR and India\u2019s DPDP\./.test(home), "missing");
    for (const [f, t] of [["index.html", home], ["how-it-works.html", how], ["for-hr.html", hr], ["pricing.html", pricing]]) c.check(`${f}: you (the company) give the prizes directly to the winners (owner's line)`, /You \(the company\) give the prizes directly to the winners/.test(t), "missing");
    c.check("billing: the one sentence (suite rules v1.2, no 'we'), word for word, on privacy, pricing and the home page", priv.includes(BILLING) && pricing.includes(BILLING) && home.includes(BILLING) && !/We keep billing/.test(priv + pricing + home), "missing");
    c.check("the tagline is on the home page", home.includes("Every ticket on the participant\u2019s own phone, nothing to install. Each ticket is unique."), "missing");
    c.check("how people join is said truly (the join page shows it), on home and how it works", [home, how].every((t) => /The join page shows what a participant is asked for/.test(t) && !/by ID only|no mobile numbers/i.test(t)), "missing");
    c.check("someone not on your list waits for you to approve or decline (for HR)", /Who joins: you decide/.test(hr), "missing");
    for (const f of listFiles(root)) {
      const t = T(f);
      for (const [re, what] of /** @type {[RegExp, string][]} */ ([[/100% secure|most secure|bank-grade|military/i, "an unproven security claim"], [/played by (major|leading|top)/i, "played by major companies"], [/never hold or pay prize money|never hold or pay prizes/i, "the old prize sentence"], [/\bforever\b/i, "the word forever"], [/tick two boxes|tick a box/i, "tick boxes before joining"], [/PDF of all details/i, "PDF by e-mail claim"], [/Moneypenny|moneypenny/i, "the backend's name (only 'Moneypenny Credits' is allowed)"], [/\bAnyone with the link\b/i, "'Anyone with the link' audience"], [/365 days/i, "a 365-day line about players"]]))
        c.check(`${f}: no ${what}`, !re.test(withoutChatName(t).split("Moneypenny Credits").join(" ")) || (what === "a 365-day line about players" && (f === "privacy.html" || f === "terms.html")), (withoutChatName(t).split("Moneypenny Credits").join(" ").match(re) || [""])[0]);
    }
    c.check("privacy: the 365-day lines are only about the winners record by number, organizer settings and the fairness log", !/prize contact|Contact details a winner/i.test(priv), "winner contact details row is back");
    // REG-S0449 (2.6.13): the identifier is never "ID" alone; only "Employee, Associate, Vendor or Member ID" and "Game ID"
    const BARE_ID = /(?<!Member |Game )\bIDs?\b/;
    // the owner approved /terms 3.3 word for word (29 Dec 2026); only these exact words are set aside
    const OWNER_ID_WORDS = ["the last two characters of the ID", "the ID or e-mail ID is partly hidden (an e-mail ID keeps its domain)", "such as the ID, location or last four digits"];
    const sansOwnerIds = (t) => OWNER_ID_WORDS.reduce((x, w) => x.split(w).join(" "), t);
    c.check("the check can see a bare ID and lets the two approved names pass", BARE_ID.test("invited IDs") && BARE_ID.test("the game ID") && !BARE_ID.test("Employee, Associate, Vendor or Member ID and Game ID"), "the checker is blind");
    for (const [f, t] of [...listFiles(root).map((x) => [x, text(read(root, x)) + " . " + [...read(root, x).matchAll(/\b(?:content|aria-label|alt|title)="([^"]*)"/g)].map((m) => m[1]).join(" . ")]), ["llms.txt", read(root, "llms.txt")]]) c.check(`${f}: no bare "ID"`, !BARE_ID.test(sansOwnerIds(t)), (sansOwnerIds(t).match(/.{0,40}(?<!Member |Game )\bIDs?\b.{0,20}/) || [""])[0]);
    // simple English: short sentences and no jargon on the pages people read
    const JARGON = /\b(leverage|synergy|utilize|utilise|paradigm|holistic|stakeholders?|onboarding|scalable|robust|seamless|API|SaaS|B2B|KPI|ROI|omnichannel)\b/i;
    for (const f of ["index.html", "how-it-works.html", "for-hr.html", "pricing.html", "games.html", "contact.html"]) {
      const t = T(f); c.check(`${f}: no business jargon`, !JARGON.test(t), (t.match(JARGON) || [""])[0]);
      const main = (read(root, f).match(/<main[\s\S]*?<\/main>/) || [""])[0].replace(/<table[\s\S]*?<\/table>/g, " ");
      const long = text(main.replace(/<\/(h[1-6]|li|p|dt|dd|summary|div|section|button|a)>/g, "$&. ")).split(/(?<=[.!?])\s+/).filter((s) => s.split(" ").length > 40);
      c.check(`${f}: no sentence longer than 40 words`, long.length === 0, long[0]);
    }
    c.check("the pages are in the second person for the organizer (you)", /\bYou plan the day\b/.test(home) && /\byou\b/i.test(pricing) && !/\bI\b(?! of| in)/.test(home.replace(/\bI\./g, "")), "voice");
  } },

  { id: "T21", name: "Version and what is new: version.json, the footer vX.Y.Z on every page linking to /changes, the /changes page, CHANGELOG, knowledge file kept private", async run({ base, browser, root, c }) {
    const repo = join(root, "..");
    const built = existsSync(join(root, "version.json"));
    c.check("the built site has /version.json", built, "run node tools/build.mjs and test the dist folder");
    if (!built) return;
    const v = JSON.parse(read(root, "version.json"));
    const pkg = JSON.parse(readFileSync(join(repo, "package.json"), "utf8"));
    const src = JSON.parse(readFileSync(join(repo, "version.json"), "utf8"));
    c.check("version.json has product, version, commit, builtAt and changes", v.product === "corporate-games-home" && /^\d+\.\d+\.\d+$/.test(v.version) && /^[0-9a-f]{7,40}$|^unknown$/.test(v.commit) && !isNaN(Date.parse(v.builtAt)) && Array.isArray(v.changes), JSON.stringify(Object.keys(v)));
    c.check("version agrees in version.json, package.json and the source file", v.version === pkg.version && v.version === src.version, `${v.version} ${pkg.version} ${src.version}`);
    c.check("version.json keeps at most the last 20 changes, each with id, what, where, pr", v.changes.length >= 1 && v.changes.length <= 20 && v.changes.every((x) => x.id && x.what && x.where && x.pr), v.changes.length);
    const log = readFileSync(join(repo, "CHANGELOG.md"), "utf8");
    c.check("CHANGELOG.md has an entry for this version with Added/Changed, PR and audit lines", new RegExp("^## " + v.version.replace(/\./g, "\\.") + "\\b", "m").test(log) && /- Added:/.test(log) && /- Changed:/.test(log) && /PR #\d+/.test(log) && /Audits:/.test(log), "entry missing");
    c.check("KNOWLEDGE.md exists and is not published", existsSync(join(repo, "KNOWLEDGE.md")) && !existsSync(join(root, "docs")) && !existsSync(join(root, "KNOWLEDGE.md")), "published or missing");
    for (const f of listFiles(root)) {
      const html = read(root, f);
      c.check(`${f}: footer shows "Version ${v.version}, released <date IST>" and links to /changes`, new RegExp(`Version <a href="/changes"><!--ver-->${v.version.replace(/\./g, "\\.")}, released \\d{1,2} \\w{3} \\d{4}[^<]*IST<!--/ver--></a>`).test(html), (html.match(/Version <a[^>]*>[^<]*<!--ver-->[^<]*/) || ["no version line"])[0]);
    }
    const o = await openPage(browser, base + "/changes", { w: 390 });
    const items = await o.page.evaluate(() => [...document.querySelectorAll("main .prose li")].map((l) => l.textContent));
    c.check("/changes lists the changes in the build's own order (newest first), at most 10", items.length >= 1 && items.length <= 10 && items.every((t, i) => t === v.changes[i].what), JSON.stringify(items.slice(0, 2)));
    c.check("/changes says the version", (await o.page.locator(".pagehead").innerText()).includes("v" + v.version), "no version");
    const page = text(read(root, "changes.html"));
    c.check("/changes is plain words: no commit ids, file names, ids or security details", !/[0-9a-f]{7,40}\b/.test(items.join(" ")) && !/\.(js|css|html|json|mjs)\b|2\.0\.0-\d\d|vulnerab|exploit|CSP|XSS|token|secret/i.test(items.join(" ")), items.join(" | "));
    c.check("a click on the footer version opens /changes", await (async () => { await o.page.goto(base + "/"); await o.page.locator(".buildline a[href='/changes']").first().click(); await o.page.waitForURL(/\/changes$/); return true; })(), "no navigation");
    await o.close();
    c.check("/version.json is never cached (so the version shown is the version live)", /no-store/.test(readFileSync(join(repo, "_headers"), "utf8").split("/version.json")[1] || ""), "missing no-store");
  } },

  { id: "T22", name: "Offline copy and privacy signal: nothing saved before a Yes; a No removes the helper and every saved copy, even from an older helper; the browser's privacy signal counts as No", async run({ base, browser, root, c }) {
    const sw = read(root, "sw.js");
    const onInstall = (sw.match(/addEventListener\("install"[^\n]*/) || [""])[0];
    c.check("the helper saves nothing when it starts (install makes no copy; the page asks for it after a Yes)", /install/.test(onInstall) && !/caches\.|addAll/.test(onInstall), onInstall);
    c.check("the helper adds files only to a copy that already exists, and stops on a No", /caches\.has\(V\)/.test(sw) && /ctz-stop/.test(sw) && /ctz-keep/.test(sw), "gate missing");
    const state = (page) => page.evaluate(async () => ({ regs: (await navigator.serviceWorker.getRegistrations()).length, caches: await Promise.all((await caches.keys()).map(async (k) => k + ":" + (await (await caches.open(k)).keys()).length)), ctl: !!navigator.serviceWorker.controller }));
    const cacheEntries = (page, name) => page.evaluate(async (n) => ((await caches.keys()).includes(n) ? (await (await caches.open(n)).keys()).length : 0), name);
    /** waits (up to 15 s) until the saved copy called name holds at least n files; returns how many it holds */
    const waitCopy = async (page, name, n = 12) => { for (let i = 0; i < 75; i++) { const k = await cacheEntries(page, name).catch(() => 0); if (k >= n) return k; await page.waitForTimeout(200); } return cacheEntries(page, name).catch(() => 0); };
    const yesThenNo = async (label, site, cacheName) => {
      const o = await openPage(browser, site + "/", { w: 1280, consent: "ask" });
      const p = o.page;
      await p.locator("#consent button[data-consent=yes]").click();
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => 1));
      await waitCopy(p, cacheName);
      await p.reload(); await p.waitForTimeout(400);
      c.check(`${label}: after Yes the copy exists and the helper is in charge`, (await cacheEntries(p, cacheName)) >= 12 && (await state(p)).ctl, JSON.stringify(await state(p)));
      await p.locator("[data-consent-open]").first().click();
      await p.locator("#consent button[data-consent=no]").click();
      // the page is still in the old helper's hands: keep asking for files, the way a real page does while it lives
      for (let i = 0; i < 6; i++) { await p.evaluate((n) => Promise.all(["/site.css", "/og-image.svg", "/favicon.svg", "/fonts/Inter-normal-400.woff2", "/games"].map((u) => fetch(u + "?late=" + n).then((r) => r.text()).catch(() => ""))), i); await p.waitForTimeout(250); }
      await p.waitForTimeout(700);
      const after = await state(p);
      c.check(`${label}: after No no saved copy and no helper are left, even after files were asked for late`, after.regs === 0 && after.caches.length === 0, JSON.stringify(after));
      await p.waitForTimeout(1500);
      c.check(`${label}: and it stays that way`, JSON.stringify((await state(p)).caches) === "[]", JSON.stringify(await state(p)));
      await p.goto(site + "/games"); await p.waitForTimeout(800);
      const next = await state(p);
      c.check(`${label}: the next page has no helper in charge and no saved copy`, next.regs === 0 && next.caches.length === 0 && !next.ctl, JSON.stringify(next));
      return o;
    };
    // 1. the helper of this version
    const a = await yesThenNo("this version's helper", base, "home-v39");
    // changing your mind again works: Yes after No brings the copy back
    await a.page.locator("[data-consent-open]").first().click();
    await a.page.locator("#consent button[data-consent=yes]").click();
    c.check("this version's helper: Yes after No brings the offline copy back", (await waitCopy(a.page, "home-v39")) >= 12, JSON.stringify(await state(a.page)));
    await a.close();
    // 2. an older helper (version 2.0.0), which saves files by itself and does not know about a No: a copy of the built site that carries it
    const tmp = mkdtempSync(join(tmpdir(), "home-older-helper-"));
    try {
      cpSync(root, tmp, { recursive: true });
      copyFileSync(join(dirname(fileURLToPath(import.meta.url)), "fixtures", "sw-v11-older-worker.js"), join(tmp, "sw.js"));
      const srv = await startServer(tmp);
      try {
        const b = await yesThenNo("older helper", srv.base, "home-v11");
        await b.close();
        // a visitor who never answers (first visit with an older helper still installed from before): the page removes it at once
        const o = await openPage(browser, srv.base + "/", { w: 1280, consent: "ask", extraInit: () => { /* nothing */ } });
        await o.page.locator("#consent button[data-consent=yes]").click();
        await o.page.evaluate(() => navigator.serviceWorker.ready.then(() => 1)); await o.page.waitForTimeout(1500);
        await o.page.evaluate(() => localStorage.clear()); await o.page.reload(); await o.page.waitForTimeout(1200);
        const un = await state(o.page);
        c.check("older helper, answer forgotten (asked again): no helper, no saved copy while the question is open", un.regs === 0 && un.caches.length === 0, JSON.stringify(un));
        await o.close();
      } finally { await srv.close(); }
    } finally { rmSync(tmp, { recursive: true, force: true }); }

    // 3. the browser's privacy signal (Global Privacy Control, or the older Do Not Track)
    const GPC = () => { Object.defineProperty(navigator, "globalPrivacyControl", { get: () => true }); };
    const DNT = () => { Object.defineProperty(navigator, "doNotTrack", { get: () => "1" }); };
    for (const [label, init] of /** @type {[string, () => void][]} */ ([["Global Privacy Control", GPC], ["Do Not Track", DNT]])) {
      const g = await openPage(browser, base + "/", { w: 1280, consent: "ask", extraInit: init });
      const p = g.page; await p.waitForTimeout(600);
      c.check(`${label}: nothing is asked`, (await p.locator("#consent").count()) === 0, "banner shown");
      const st = await p.evaluate(async () => ({ ls: localStorage.length + sessionStorage.length, regs: (await navigator.serviceWorker.getRegistrations()).length, caches: (await caches.keys()).length, cookie: document.cookie, allows: /** @type {any} */ (window).ctzConsent && /** @type {any} */ (window).ctzConsent.allows("comfort") }));
      c.check(`${label}: nothing is stored, no offline copy, no cookie; it counts as No`, st.ls === 0 && st.regs === 0 && st.caches === 0 && st.cookie === "" && st.allows === false, JSON.stringify(st));
      await stubConsoleRoute(g.ctx);
      await p.locator("a[data-gate]:not([data-demo])").first().click({ force: true }); await p.waitForURL(/console\.corporatetambola\.com/); await p.goBack();
      c.check(`${label}: pressing Sign in stores no visit note`, (await p.evaluate(() => localStorage.getItem("ctz-visited"))) === null, "note stored");
      await p.locator("[data-consent-open]").first().click();
      const words = (await p.locator("#consent").innerText()).replace(/\s+/g, " ");
      c.check(`${label}: the footer button still opens the question, and it says the signal counts as No`, /counts as No until you press Yes/.test(words), words);
      await p.locator("#consent button[data-consent=yes]").click();
      const yes = await p.evaluate(() => JSON.parse(localStorage.getItem("ctz-consent") || "null"));
      c.check(`${label}: your own Yes beats the signal (stored, marked as given with the signal on)`, !!yes && yes.comfort === true && yes.s === 1 && (await p.evaluate(() => !!(/** @type {any} */ (window).ctzConsent && /** @type {any} */ (window).ctzConsent.allows("comfort")))), JSON.stringify(yes));
      await g.close();
    }
    // a Yes given before the signal was on loses to the signal, and the visit note is removed
    const old = await openPage(browser, base + "/", { w: 1280, consent: "ask", extraInit: () => { try { if (!localStorage.getItem("ctz-consent")) { localStorage.setItem("ctz-consent", JSON.stringify({ v: 1, comfort: true, on: "2026-11-01" })); localStorage.setItem("ctz-visited", "1"); } } catch (e) { /* blocked */ } Object.defineProperty(navigator, "globalPrivacyControl", { get: () => true }); } });
    await old.page.waitForTimeout(800);
    const o2 = await old.page.evaluate(async () => ({ note: localStorage.getItem("ctz-visited"), regs: (await navigator.serviceWorker.getRegistrations()).length, allows: !!(/** @type {any} */ (window).ctzConsent && /** @type {any} */ (window).ctzConsent.allows("comfort")), link: (document.querySelector("a[data-gate]:not([data-demo])") || { textContent: "" }).textContent }));
    c.check("an old Yes loses to the signal: no visit note, no offline copy, the link says Sign in (not Your console)", o2.note === null && o2.regs === 0 && o2.allows === false && /^Sign in/.test(String(o2.link).trim()), JSON.stringify(o2));
    await old.close();
    // the privacy page tells people about the signal, in plain words
    const priv = text(read(root, "privacy.html"));
    c.check("privacy page: says a browser privacy signal counts as No, and that your own Yes counts", /Global Privacy Control/.test(priv) && /counts as No/.test(priv) && /Press Yes yourself/.test(priv), "missing");
  } },

  { id: "T23", name: "360 px wide: no sideways scroll on any page, with the cookie question open, with the signal line, and answered (light and dark)", async run({ base, browser, c }) {
    const W = 360;
    const probe = () => ({ sw: document.documentElement.scrollWidth, bw: document.body.scrollWidth, iw: window.innerWidth, cw: document.documentElement.clientWidth, out: [...document.querySelectorAll("body *")].filter((e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && cs.display !== "none" && cs.visibility !== "hidden" && !e.closest(".skip, .sprite") && (r.right > document.documentElement.clientWidth + 1); }).slice(0, 3).map((e) => e.tagName + "." + (e.className || "")) });
    for (const p of PAGES) for (const scheme of /** @type {const} */ (["light", "dark"])) {
      const o = await openPage(browser, pageUrl(base, p), { w: W, scheme, consent: "ask", record: { allow404: p === "404" } });
      const pr = await o.page.evaluate(probe);
      c.check(`${p} ${scheme}: question open, no sideways scroll at ${W} px`, pr.sw <= W && pr.bw <= W && pr.out.length === 0, JSON.stringify(pr));
      const box = await o.page.evaluate(() => { const b = document.getElementById("consent"); if (!b) return null; const r = b.getBoundingClientRect(); return { l: r.left, r: r.right, h: r.height, vh: innerHeight }; });
      c.check(`${p} ${scheme}: the question fits the width and takes at most 60% of the height`, !!box && box.l >= 0 && box.r <= W + 1 && box.h <= box.vh * 0.6, JSON.stringify(box));
      await o.close();
    }
    // the longer question (signal line) and the answered page, with the layout rules of T06 (no overlaps, tap targets, nothing cut)
    for (const p of ["index", "privacy", "pricing"]) {
      const o = await openPage(browser, pageUrl(base, p), { w: W, consent: "ask", extraInit: () => { Object.defineProperty(navigator, "globalPrivacyControl", { get: () => true }); } });
      await o.page.locator("[data-consent-open]").first().click({ force: true });
      const pr = await o.page.evaluate(probe);
      c.check(`${p}: question with the signal line open, no sideways scroll at ${W} px`, pr.sw <= W && pr.bw <= W && pr.out.length === 0, JSON.stringify(pr));
      const h = await o.page.evaluate(() => { const b = document.getElementById("consent"); return b ? b.getBoundingClientRect().height / innerHeight : 9; });
      c.check(`${p}: and it still takes at most 60% of the height`, h <= 0.6, String(h));
      await o.page.locator("#consent button[data-consent=no]").click();
      const bad = await o.page.evaluate(LAYOUT_PROBE, W);
      c.check(`${p}: answered, the page passes the layout rules at ${W} px`, bad.length === 0, bad.join(" | "));
      await o.close();
    }
  } },

  { id: "T24", name: "Staying signed in: Home asks the console once; signed in shows Signed in + Open Console; signed out, an error, a slow answer or blocked CORS leave the page exactly as it was; nothing stored; no layout shift", async run({ base, root, browser, c }) {
    const SIGNED_OUT_TEXT = /^Sign in( or start)?$/;
    const links = () => [...document.querySelectorAll("a[data-gate]:not([data-demo])")].map((a) => ({ t: (a.textContent || "").trim(), h: a.getAttribute("href"), al: a.getAttribute("aria-label") }));
    const noteText = () => { const n = document.getElementById("signed-note"); return n ? (n.textContent || "") : null; };
    const pageErrors = (/** @type {any} */ o) => o.events.console.filter((/** @type {string} */ m) => /^pageerror/.test(m));
    const pageConsole = (/** @type {any} */ o) => o.events.console.filter((/** @type {string} */ m) => !/Failed to load resource|net::ERR|blocked by CORS policy|Access-Control-Allow|status of (404|500)/i.test(m));
    const SECRETS = ["someone@example.test", "Pat Example", "u-4711"];

    // ---- the code and the policy, read as text ----
    const gate = read(root, "gate.js");
    c.check("gate.js asks the console's /api/me with the browser's cookies included, as a plain GET", /https:\/\/console\.corporatetambola\.com\/api\/me/.test(gate) && /credentials:\s*"include"/.test(gate) && /method:\s*"GET"/.test(gate), "contract missing");
    c.check("gate.js gives up after 4 seconds", /setTimeout\([^)]*\)?[\s\S]{0,120}4000/.test(gate) && /abort\(\)/.test(gate), "no timeout");
    c.check("gate.js never reads or writes a cookie", !/document\.cookie/.test(gate) && !/cookieStore/.test(gate), "touches cookies");
    c.check("gate.js never stores the signed-in state: its only storage write is the existing visit note, and it is not in the answer's path", (gate.match(/localStorage\.setItem|sessionStorage|indexedDB|caches\./g) || []).length === 1 && /localStorage\.setItem\(VISIT, "1"\)/.test(gate), "stores something else");
    const fields = new Set([...gate.matchAll(/\bj\.([A-Za-z_]+)/g)].map((m) => m[1]));
    c.check("gate.js reads one field of the answer, signedIn, and nothing else (no identity)", fields.size === 1 && fields.has("signedIn"), [...fields].join(","));
    c.check("gate.js does not log, count or send the answer anywhere (no console, beacon, image, second request)", !/\bconsole\.(log|warn|error|info|debug|trace)/.test(gate) && !/sendBeacon|new Image|XMLHttpRequest/.test(gate) && (gate.match(/\bfetch\(/g) || []).length === 1, "reports");
    const csp = withoutChatHost((/** @type {string} */ (read(root, "_headers").match(/Content-Security-Policy:.*/)?.[0]) || ""));
    c.check("the content policy allows the console for connections and nothing else new", /connect-src 'self' https:\/\/console\.corporatetambola\.com;/.test(csp) && !/\*/.test(csp), csp);
    const priv = text(read(root, "privacy.html"));
    c.check("privacy page: one honest line on staying signed in and its limits (cookies, incognito window, installed phone app, Safari)", /Staying signed in\./.test(priv) && /clear your cookies/.test(priv) && /incognito window/.test(priv) && /installed phone app/.test(priv) && /Safari/.test(priv) && /sign in again/.test(priv), "line missing");
    c.check("privacy page: says the one question to the console is asked and not saved", /one plain question to your console/.test(priv) && /never saved on your device/.test(priv), "question not disclosed");

    // ---- signed out: nothing changes ----
    const out = await openPage(browser, base + "/", { w: 1280, consent: "ask", me: "out", cookie: true });
    await out.page.waitForTimeout(500);
    const lo = await out.page.evaluate(links);
    c.check("signed out: the buttons still say Sign in / Sign in or start, no aria-label added", lo.length >= 3 && lo.every((a) => SIGNED_OUT_TEXT.test(a.t) && a.al === null), JSON.stringify(lo));
    c.check("signed out: no 'Signed in' text anywhere, the reserved line is empty", (await out.page.evaluate(noteText)) === "" && !/Signed in/.test(await out.page.evaluate(() => document.body.innerText)), "text shown");
    c.check("signed out: the console was asked exactly once, no errors from the page", out.me.seen.length === 1 && pageErrors(out).length === 0 && pageConsole(out).length === 0, JSON.stringify([out.me.seen.length, out.events.console]));
    await out.close();

    // ---- signed in ----
    const inn = await openPage(browser, base + "/", { w: 1280, consent: "ask", me: "in", cookie: true });
    await inn.page.waitForFunction(() => (document.querySelector("a[data-gate]:not([data-demo])") || { textContent: "" }).textContent === "Open Console");
    const li = await inn.page.evaluate(links);
    c.check("signed in: every Sign in button now says Open Console and still goes to the console", li.length >= 3 && li.every((a) => a.t === "Open Console" && /^https:\/\/console\.corporatetambola\.com\/\?/.test(String(a.h)) && /visit=repeat/.test(String(a.h))), JSON.stringify(li));
    c.check("signed in: the spoken name starts with the visible words and says Signed in", li.every((a) => a.al === "Signed in. Open Console"), JSON.stringify(li));
    c.check("signed in: the front page says Signed in", (await inn.page.evaluate(noteText)) === "Signed in", String(await inn.page.evaluate(noteText)));
    c.check("signed in: the free-game link keeps its own words", (await inn.page.locator("a[data-demo]").first().textContent()) === "Free up to 10 people", "demo link changed");
    const s0 = inn.me.seen[0] || { method: "", headers: {}, url: "" };
    c.check("the request: one GET, no preflight, no query, carries the console cookie, Origin is this page, nothing else attached", inn.me.seen.length === 1 && s0.method === "GET" && s0.url === ME_URL && /console_session=opaque-test-value/.test(String(s0.headers["cookie"])) && s0.headers["origin"] === base && !s0.headers["authorization"] && !s0.headers["x-requested-with"], JSON.stringify(s0));
    const dump = await inn.page.evaluate(() => JSON.stringify({ ls: { ...localStorage }, ss: { ...sessionStorage }, ck: document.cookie, html: document.documentElement.outerHTML }));
    c.check("what the console answered about you (e-mail, name, id) appears nowhere on the page, in storage or in a cookie", SECRETS.every((s) => !dump.includes(s)), "identity leaked");
    c.check("no other request carries it either", SECRETS.every((s) => !inn.events.requests.some((u) => u.includes(encodeURIComponent(s)) || u.includes(s))), inn.events.requests.join(" "));
    c.check("signed in, nothing stored: no storage keys at all (the cookie question is still open), no cookie on this site", (await inn.page.evaluate(() => localStorage.length + sessionStorage.length)) === 0 && (await inn.ctx.cookies(base)).length === 0, "stored");
    c.check("signed in: no errors from the page", pageErrors(inn).length === 0 && pageConsole(inn).length === 0, JSON.stringify(inn.events.console));
    // forgotten on reload: the next page load asks again, and a changed answer wins
    inn.me.set("out"); await inn.page.reload({ waitUntil: "load" }); await inn.page.waitForTimeout(500);
    c.check("after a reload with the console saying signed out, the page says Sign in again (nothing was remembered)", (await inn.page.evaluate(links)).every((a) => SIGNED_OUT_TEXT.test(a.t)) && (await inn.page.evaluate(noteText)) === "", JSON.stringify(await inn.page.evaluate(links)));
    // back button (page restored from memory): asked again
    inn.me.set("in"); await inn.page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })));
    await inn.page.waitForFunction(() => (document.querySelector("a[data-gate]:not([data-demo])") || { textContent: "" }).textContent === "Open Console");
    inn.me.set("out"); await inn.page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })));
    await inn.page.waitForFunction(() => /^Sign in/.test((document.querySelector("a[data-gate]:not([data-demo])") || { textContent: "" }).textContent || ""));
    c.check("back button: the page asks again, so signing out elsewhere shows here too", true);
    await inn.close();

    // ---- every other page says Open Console in its header and bottom bar too ----
    for (const p of ["games", "privacy", "contact", "pricing"]) {
      const o = await openPage(browser, pageUrl(base, p), { w: 1280, me: "in" });
      await o.page.waitForFunction(() => (document.querySelector("a[data-gate]:not([data-demo])") || { textContent: "" }).textContent === "Open Console");
      c.check(`${p}: signed in, every console link says Open Console`, (await o.page.evaluate(links)).every((a) => a.t === "Open Console"), JSON.stringify(await o.page.evaluate(links)));
      await o.close();
    }

    // ---- the answer being "Yes, remember me" does not fight it ----
    const yesInit = () => { try { localStorage.setItem("ctz-consent", JSON.stringify({ v: 1, comfort: true, on: "2026-11-22" })); localStorage.setItem("ctz-visited", "1"); } catch (e) { /* blocked */ } };
    const yi = await openPage(browser, base + "/", { w: 1280, me: "in", extraInit: yesInit });
    await yi.page.waitForFunction(() => (document.querySelector("a[data-gate]:not([data-demo])") || { textContent: "" }).textContent === "Open Console");
    const ykeys = await yi.page.evaluate(() => Object.keys(localStorage).sort().join(","));
    c.check("said Yes + signed in: Open Console wins over Your console, and the only stored words are the ones the visitor's Yes already allowed", ykeys === "ctz-consent,ctz-visited", ykeys);
    await yi.close();
    const yo = await openPage(browser, base + "/", { w: 1280, me: "out", extraInit: yesInit });
    await yo.page.waitForTimeout(500);
    c.check("said Yes + signed out: the repeat-visit words (Your console) still work as before", (await yo.page.evaluate(links)).every((a) => /^(Your console|Go to your console)$/.test(a.t)), JSON.stringify(await yo.page.evaluate(links)));
    await yo.close();

    // ---- no layout shift when the answer arrives: every page, from a small phone to a wide laptop ----
    // Every box on the page is measured before and after. Only the words inside the Sign in buttons may change; no box may move, grow or shrink.
    const SNAP = () => {
      const out = /** @type {Record<string, number[]>} */ ({});
      let i = 0;
      for (const e of document.querySelectorAll("body *")) {
        if (e.closest("svg, .sprite") || e.closest("a[data-gate]:not([data-demo])") && !e.matches("a[data-gate]")) continue; // the words inside a Sign in button
        i++;
        const r = e.getBoundingClientRect();
        out[i + ":" + e.tagName + "." + String(e.className).slice(0, 20)] = [r.left, r.top, r.width, r.height].map((n) => Math.round(n * 2) / 2);
      }
      out["doc"] = [document.documentElement.scrollWidth, document.documentElement.scrollHeight, 0, 0];
      return out;
    };
    const WAIT_IN = () => (document.querySelector("a[data-gate]:not([data-demo])") || { textContent: "" }).textContent === "Open Console" || !!document.querySelector("a[data-gate]:not([data-demo]) .oc-c");
    for (const p of ["index", "how-it-works", "privacy", "contact", "pricing"]) for (const w of [320, 390, 600, 900, 1000, 1159, 1160, 1280, 1440]) {
      if (p !== "index" && ![390, 1000, 1280].includes(w)) continue; // the front page at nine widths (the hero is the busiest), the others at a phone, a small laptop and a wide laptop
      const o = await openPage(browser, pageUrl(base, p), { w, me: "out", extraInit: () => { /** @type {any} */ (window).__cls = 0; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!(/** @type {any} */ (e)).hadRecentInput) /** @type {any} */ (window).__cls += /** @type {any} */ (e).value; }).observe({ type: "layout-shift", buffered: true }); } catch (e) { /* not supported */ } } });
      await o.page.waitForTimeout(1500); // the page's own slide-in animations (up to about 1.2 s) are finished, so only this change is measured
      const before = await o.page.evaluate(SNAP);
      const cls0 = await o.page.evaluate(() => /** @type {any} */ (window).__cls);
      o.me.set("in"); await o.page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })));
      await o.page.waitForFunction(WAIT_IN);
      await o.page.waitForTimeout(150);
      const after = await o.page.evaluate(SNAP);
      const keys = Object.keys(before);
      const bad = keys.filter((k) => JSON.stringify(before[k]) !== JSON.stringify(after[k]) && !(/^\d+:A\./.test(k) && before[k][0] === after[k][0] && before[k][1] === after[k][1] && before[k][3] === after[k][3] && /btn/.test(k)));
      const cls = (await o.page.evaluate(() => /** @type {any} */ (window).__cls)) - cls0; // only what happens after the answer; the page's own first paint is not this change
      c.check(`${p} @${w}: when the answer arrives no box moves, grows or shrinks (the Sign in buttons may only change their words)`, bad.length === 0 && Object.keys(after).length === keys.length, bad.slice(0, 4).map((k) => k + " " + before[k] + " -> " + after[k]).join(" | "));
      c.check(`${p} @${w}: the browser's own layout-shift score after the answer is 0`, cls < 0.0001, String(cls));
      await o.close();
    }

    // ---- errors, odd answers: the page stays exactly as it was, quietly ----
    for (const p of ["server500", "notfound", "garbage", "stringTrue", "noField", "netfail"]) {
      const o = await openPage(browser, base + "/", { w: 1280, me: p });
      await o.page.waitForTimeout(600);
      c.check(`${p}: the page stays signed out (words, no 'Signed in')`, (await o.page.evaluate(links)).every((a) => SIGNED_OUT_TEXT.test(a.t) && a.al === null) && (await o.page.evaluate(noteText)) === "", JSON.stringify(await o.page.evaluate(links)));
      c.check(`${p}: the console was asked, and the page raised no error of its own`, o.me.seen.length === 1 && pageErrors(o).length === 0 && pageConsole(o).length === 0, JSON.stringify([o.me.seen.length, o.events.console]));
      await o.close();
    }
    // ---- blocked by the browser's cross-site rules: even if the body says signedIn:true, the page never sees it ----
    for (const p of ["blockedNullOrigin", "blockedWrongOrigin", "blockedWildcard", "blockedNoCredentials"]) {
      const o = await openPage(browser, base + "/", { w: 1280, me: p, cookie: true });
      await o.page.waitForTimeout(600);
      c.check(`${p}: the request was made, the browser refused the answer, the page stays signed out`, o.me.seen.length >= 1 && (await o.page.evaluate(links)).every((a) => SIGNED_OUT_TEXT.test(a.t)) && (await o.page.evaluate(noteText)) === "", JSON.stringify([o.me.seen.length, await o.page.evaluate(links)]));
      c.check(`${p}: no error from the page's own code`, pageErrors(o).length === 0 && pageConsole(o).length === 0, JSON.stringify(o.events.console));
      await o.close();
    }
    // ---- a console that never answers: the page loads at once, gives up after 4 seconds, stays signed out ----
    const t0 = Date.now();
    const slow = await openPage(browser, base + "/", { w: 1280, me: "hang" });
    c.check("a console that never answers does not hold up the page (load finished at once)", Date.now() - t0 < 3500, String(Date.now() - t0));
    await slow.page.click("nav [data-theme-toggle]");
    c.check("and the page works meanwhile (buttons answer)", ["dark", "light"].includes((await slow.page.getAttribute("html", "data-theme")) || ""), "stuck");
    await slow.page.waitForTimeout(4800);
    c.check("after 4 seconds the question is dropped (request cancelled), the page stays signed out, no error", slow.events.failed.some((f) => f.startsWith(ME_URL)) && (await slow.page.evaluate(links)).every((a) => SIGNED_OUT_TEXT.test(a.t)) && pageErrors(slow).length === 0, JSON.stringify([slow.events.failed, slow.events.console]));
    await slow.close();

    // ---- accessibility with the signed-in words ----
    const axeSrc = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
    for (const [w, scheme] of /** @type {[number, any][]} */ ([[1280, "light"], [390, "dark"]])) {
      const o = await openPage(browser, base + "/", { w, scheme, me: "in" });
      await o.page.waitForFunction(() => (document.getElementById("signed-note") || { textContent: "" }).textContent === "Signed in");
      await o.page.evaluate(axeSrc);
      const res = await o.page.evaluate(async () => (await /** @type {any} */ (window).axe.run({ exclude: [[".mark139"]] }, { resultTypes: ["violations"], runOnly: { type: "rule", values: ["label-content-name-mismatch", "color-contrast", "link-name", "aria-allowed-attr", "aria-valid-attr-value"] } })).violations.map((/** @type {any} */ v) => v.id + " x" + v.nodes.length));
      c.check(`signed in, ${scheme} ${w}: accessibility rules (name matches visible words, contrast, link names) pass`, res.length === 0, res.join(" | "));
      await o.close();
    }
  } },

  { id: "T25", name: "llms.txt (2.4.1): published, served as plain text, links are real pages, prices equal pricing.html, fairness line is the site's own, nothing invented or hidden", async run({ root, c }) {
    const repo = join(root, "..");
    c.check("dist has llms.txt, and it is the repo's file", existsSync(join(root, "llms.txt")) && read(root, "llms.txt") === readFileSync(join(repo, "llms.txt"), "utf8"), "missing or different");
    if (!existsSync(join(root, "llms.txt"))) return;
    const t = read(root, "llms.txt").replace(/\r\n/g, "\n"); // CRLF-safe: a Windows checkout has CRLF
    const heads = readFileSync(join(repo, "_headers"), "utf8").replace(/\r\n/g, "\n");
    const rule = heads.split(/\n(?=\S)/).find((b) => b.startsWith("/llms.txt\n")) || "";
    c.check("_headers serves /llms.txt as text/plain; charset=utf-8", /^\s+Content-Type: text\/plain; charset=utf-8$/m.test(rule), rule);
    c.check("it starts with one H1 and a short quote line (the llms.txt shape)", /^# Corporate Games\n\n> /.test(t) && (t.match(/^# /gm) || []).length === 1, t.slice(0, 40));
    // links: every address on the home host is a real built page that the sitemap lists; every other address is one the pages already carry
    const urls = [...new Set([...t.matchAll(/https?:\/\/[^\s)\]>,]+/g)].map((m) => m[0].replace(/[.:;]+$/, "")))];
    const sitemap = read(root, "sitemap.xml");
    const pagesHtml = listFiles(root).map((f) => read(root, f)).join("\n");
    for (const u of urls) {
      if (u.startsWith("https://home.corporatetambola.com")) {
        const p = new URL(u).pathname;
        const file = p === "/" ? "index.html" : p.slice(1) + ".html";
        c.check(`link ${u}: a real built page, listed in the sitemap`, existsSync(join(root, file)) && sitemap.includes("<loc>" + u + "</loc>"), file);
      } else c.check(`link ${u}: an address the pages themselves link to`, pagesHtml.includes('href="' + u + '"') || (u === "https://console.corporatetambola.com/" && pagesHtml.includes('href="' + u + '?from=home&amp;visit=first')), u);
    }
    c.check("every main page is linked", INDEXED.every((p) => urls.includes("https://home.corporatetambola.com" + pathOf(p))), urls.join(" "));
    c.check("no relative page link and no http:// address", !/\]\((?!https:\/\/)/.test(t) && !/http:\/\//.test(t), "relative or http link");
    // prices: the same three cups, in rupees, as pricing.html shows them (read from the page, not typed here)
    const rows = TABLE.map((r) => [r[0].toLocaleString("en-US"), r[1].toLocaleString("en-US"), r[2]].join("|")); // the table; pricing.html is checked against it in T19 and T30
    const mine = [...t.matchAll(/^- Up to ([\d,]+) participants(?: \(most chosen\))?: \u20B9([\d,]+) \/ US\$(\d+)$/gm)].map((m) => [m[1], m[2], m[3]].join("|"));
    c.check("llms.txt can list all eight table sizes", rows.length === 8, String(rows.length));
    c.check("llms.txt lists exactly the cups and prices of pricing.html, same order", mine.length === rows.length && mine.every((r, i) => r === rows[i]), mine.join(" ") + " vs " + rows.join(" "));
    c.check("every rupee or dollar amount in llms.txt is a table price", [...t.matchAll(/(?:\u20B9|US\$)([\d,]+)/g)].every((m) => rows.some((r) => r.split("|").includes(m[1]))), "an amount that is no table price");
    // words the pages say
    const home = text(read(root, "index.html")).replace(/\s+/g, " ");
    const fair = "No one knows the next number: not the organizer, a host, a co-host, the AI assistant or even the software.";
    c.check("the fairness line is word for word the site's own, and only claimed with Tambola and Bingo", home.includes("Housie (Tambola) and Bingo. " + fair) && t.includes("Housie (Tambola) and Bingo. " + fair) && t.split(fair).length === 2, "fairness wording");
    c.check("Lucky Draw is listed and reached through the console only (no own address); neither llms.txt nor pricing.html says coming soon or states a Lucky Draw price", /- Corporate Lucky Draw: [^\n]*https:\/\/console\.corporatetambola\.com\//.test(t) && !/\/\/(housie|bingo|luckydraw)\.corporatetambola\.com/.test(t) && !/coming soon/i.test(t) && !/coming soon/i.test(text(read(root, "pricing.html"))) && !/Lucky Draw[^\n]*(₹|\$|\bRs\b|price yet)/i.test(t), "lucky draw");
    c.check("no hidden game is named", !/tic[- ]?tac|snakes|ladders|luck by chance/i.test(t) && HIDDEN_GAMES.every((g) => !new RegExp("\\b" + g + "\\b", "i").test(t)), "hidden game");
    c.check("statements the pages also make: 24 hours, how people join, no GST, Razorpay, participants never pay", /auto-deleted within 24 hours after the game ends/.test(t) && /auto-deleted within 24 hours after the game ends/.test(home) && /The join page shows what a participant is asked for/.test(t) && /No GST is added/.test(t) && /only way to pay is Razorpay/.test(t) && /Participants never pay/.test(t) && /Participants never pay/.test(home), "statements");
    c.check("the owner's wording: no 'your', no 'We do not', no 'we'", !/\byour\b/i.test(t) && !/we do not/i.test(t) && !/\bwe\b/i.test(t), (t.match(/\b(your|we do not|we)\b/i) || [""])[0]);
    // nothing unpublished: every e-mail and phone number is one the pages already publish
    const mails = /** @type {string[]} */ (t.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) || []), phones = /** @type {string[]} */ (t.match(/\(\+\d+\) [\d ]+\d/g) || []);
    c.check("only the published e-mail and phone number; no path, no secret", mails.length > 0 && mails.every((m) => pagesHtml.includes(m)) && phones.every((p) => pagesHtml.includes(p)) && !/[A-Za-z]:\\|\/Users\/|sk_|api[_-]?key|token/i.test(t), mails.concat(phones).join(" "));
  } },

  { id: "T26", name: "Wording rules of 2 Dec 2026 (G-1 terms page, G-2 name, G-3 free wording, G-4 no size boast, G-7 no address or age line, G-8 no we/erased/Rs, G-10 three sizes)", async run({ root, c }) {
    const files = listFiles(root);
    const attrs = (/** @type {string} */ h) => [...h.matchAll(/\b(?:content|aria-label|alt|title)="([^"]*)"/g)].map((m) => m[1]).join(" . ");
    const shown = (/** @type {string} */ h) => text(h) + " . " + text(attrs(h));
    const llms = read(root, "llms.txt"), ver = read(root, "version.json"), bar = read(root, "gamesbar.js"), manifest = read(root, "site.webmanifest");
    const sources = [...files.map((f) => [f, shown(read(root, f))]), ["llms.txt", llms], ["version.json", ver], ["gamesbar.js", bar], ["site.webmanifest", manifest]];
    const everyWhere = (/** @type {RegExp} */ re, /** @type {string} */ label, /** @type {(t: string) => string} */ prep = (t) => t) => { for (const [f, t] of sources) { const p = prep(t); c.check(`${label}: ${f}`, !re.test(p), (p.match(re) || [""])[0]); } };

    // G-1: the Terms page exists, has the six anchors the games' consent line and Bingo's legal links use, and every footer opens it
    c.check("G-1: terms.html exists and the sitemap lists /terms", existsSync(join(root, "terms.html")) && read(root, "sitemap.xml").includes("<loc>https://home.corporatetambola.com/terms</loc>"), "missing");
    const terms = existsSync(join(root, "terms.html")) ? read(root, "terms.html") : "";
    for (const id of ["terms", "privacy", "payments", "processors", "game-rules", "acceptable-use"]) c.check(`G-1: /terms has the anchor #${id}`, new RegExp(`\\bid="${id}"`).test(terms), "no such id");
    c.check("G-1: every page's footer Terms link opens /terms on this site", files.every((f) => /<a href="\/terms">Terms<\/a>/.test(read(root, f))), files.filter((f) => !/<a href="\/terms">Terms<\/a>/.test(read(root, f))).join(" "));
    // G-2: one name
    everyWhere(/Corporate Tambola|also called Housie/, "G-2: no old name 'Corporate Tambola' or 'also called Housie'");
    c.check("G-2: the front page card, the games page card, llms.txt and the games bar say Corporate Housie (Tambola)", /aria-label="Corporate Housie \(Tambola\)"/.test(read(root, "index.html")) && /<i>Corporate<\/i> Housie \(Tambola\)/.test(read(root, "games.html")) && llms.includes("Corporate Housie (Tambola)") && /name: "Corporate Housie \(Tambola\)"/.test(bar), "name");
    // G-3: the free offer in one wording
    everyWhere(/Try a free (game|draw)|free demo|demo game|demo for 10|Try the demo|Try it first|try it free with|up to 20|Rs 0/i, "G-3: none of the old free-offer wordings");
    for (const f of ["index.html", "games.html", "pricing.html"]) c.check(`G-3: ${f} says "Free up to 10 people"`, shown(read(root, f)).includes("Free up to 10 people"), "missing");
    c.check("G-3: llms.txt says Free up to 10 people", llms.includes("Free up to 10 people"), "missing");
    // G-4: no size boast
    everyWhere(/100,000|100000/, "G-4: no '100,000 people' size boast");
    // G-7: no street address, no age line
    everyWhere(X8_RE_I, "G-7: no street, city, state or PIN");
    for (const f of files) c.check(`G-7: ${f} keeps the country only and no age line`, !X8_RE.test(read(root, f)) && !/\b18 or older\b|\b18\+|18 years/i.test(shown(read(root, f))), "address or age line");
    // G-8: no we / our / us (except the billing sentence), no erase, no Rs
    // Exceptions: legal sentences the owner approved word for word (29 Dec 2026). Only these exact words are set aside.
    const OWNER_WORDS = ["Write to us within 7 days.", "we keep your name, a scrambled form", "Visit records from our sites are combined in one database.", "which may be carried between our own websites"];
    everyWhere(/\b(we|We|WE|our|Our|ours|us|Us)\b/, "G-8: no we, our or us anywhere (suite rules v1.2: the billing sentence has none either)", (t) => OWNER_WORDS.reduce((x, w) => x.split(w).join(" "), t));
    everyWhere(/\berase[ds]?\b|\berasing\b/i, "G-8: never erase or erased (auto-deleted or deleted)");
    everyWhere(/\bRs\b\.? ?\d?|\bRs\./, "G-8: money uses the rupee sign, never Rs");
    everyWhere(/\bseats?\b/i, "G-8: participants, never seats");
    for (const f of files) c.check(`G-8: ${f} says Contact the team, not Talk to us`, !/Talk to us|Write to us/.test(read(root, f).split("Write to us within 7 days.").join(" ")), "old button");
    // G-10: the three sizes, the old eight packs gone, no festive banner
    const price = text(read(root, "pricing.html"));
    c.check("G-10: pricing shows the three cups 100 / 250 (Most chosen) / 500 in order", /Up to 100 participants[\s\S]*?\u20B92,399 \/ US\$34[\s\S]*?Up to 250 participants Most chosen \u20B93,499 \/ US\$51[\s\S]*?Up to 500 participants[\s\S]*?\u20B94,699 \/ US\$67/.test(price), price.slice(0, 80));
    c.check("G-10: llms.txt shows the same table", TABLE.every((r) => llms.includes("Up to " + r[0].toLocaleString("en-US") + " participants" ) && llms.includes("\u20B9" + r[1].toLocaleString("en-US") + " / US$" + r[2])), "llms");
    c.check("G-10 (3 Dec 2026): the old three-size prices are in no page and not in llms.txt", !OLD_PRICES.test(llms) && files.every((f) => !OLD_PRICES.test(read(root, f))), "old price");
    everyWhere(/credit packs?|Festive offer|50% off/i, "G-10: no credit pack or festive banner");
  } },
  { id: "T30", name: "Prices (2.6.2, owner ruling 3 Dec 2026): cups 100/250/500 and the See all sizes list equal the game price table in rupees and US dollars; 2,872, 4,872 and 7,882 are in no deployed file", async run({ c, root }) {
    const html = read(root, "pricing.html");
    const { cups, sizes } = priceLists(html);
    for (const [i, r] of TABLE.slice(0, 3).entries()) c.check(`cup ${r[0]}: shows \u20B9${r[1].toLocaleString("en-US")} and US$${r[2]}`, !!cups[i] && cups[i][0] === r[0] && cups[i][1] === r[1] && cups[i][2] === r[2], JSON.stringify(cups[i]));
    c.check("exactly three cups", cups.length === 3, String(cups.length));
    for (const [i, r] of TABLE.slice(3).entries()) c.check(`See all sizes: ${r[0]} shows \u20B9${r[1].toLocaleString("en-US")} and US$${r[2]}`, !!sizes[i] && sizes[i][0] === r[0] && sizes[i][1] === r[1] && sizes[i][2] === r[2], JSON.stringify(sizes[i]));
    c.check("the list holds exactly five sizes", sizes.length === 5, String(sizes.length));
    c.check("the shown text has the rupee sign and no Rs or INR", !/\bRs\b|\bINR\b/.test(text(html)) && /\u20B9/.test(text(html)), "sign");
    const bad = allFiles(root).filter((f) => !/\.(png|woff2|ico)$/.test(f) && OLD_PRICES.test(readFileSync(join(root, f), "utf8")));
    c.check("2,872, 4,872 and 7,882 appear in no deployed file (all of dist)", bad.length === 0, bad.join(", "));
  } },
  { id: "T31", name: "Paying is open (2.6.3, owner order 4 Dec 2026): no 'not open yet' wording anywhere; the one plain pay line on the pages; the only free wording is 'Free up to 10 people'; no Rs; every price shown is the games' price table; the old 2,872 / 4,872 / 7,882 are gone", async run({ c, root }) {
    const files = listFiles(root);
    const stripComments = (/** @type {string} */ h) => h.replace(/<!--[\s\S]*?-->/g, " ");
    // what a visitor can read or hear: page text plus content, aria-label, alt and title words (never data-*, hrefs, scripts, styles or comments)
    const shown = (/** @type {string} */ h) => { const t = stripComments(h); const attrs = [...t.matchAll(/\s(?:content|aria-label|alt|title)="([^"]*)"/g)].map((m) => m[1]).join(" . "); return (text(t) + " . " + text(attrs)).replace(/\s+/g, " "); };
    const barText = (/** @type {string} */ js) => renderBar(js, { game: "home" }).words; // the words the bar really shows on home (run as the page runs it, tests/bar-render.mjs; HOME 2.6.7)
    const versionWhat = (/** @type {string} */ j) => JSON.parse(j).changes.map((/** @type {{what: string}} */ x) => x.what).join(" . ");
    const llms = read(root, "llms.txt").replace(/\r\n/g, "\n").replace(/\s+/g, " ");
    /** @type {[string, string][]} */
    const sources = [...files.map((f) => /** @type {[string, string]} */ ([f, shown(read(root, f))])), ["llms.txt", llms], ["version.json (what is new)", versionWhat(read(root, "version.json"))], ["gamesbar.js (words it shows)", barText(read(root, "gamesbar.js"))], ["site.webmanifest", read(root, "site.webmanifest")]];
    const PAY_LINE = "A game of up to 10 people needs no payment: Free up to 10 people. Bigger games are paid in the console with Moneypenny Credits. Payment is received by IT Services by Rajat Agarwal through Razorpay (UPI, card, net banking).";
    const FREE = "Free up to 10 people";

    // 1. "not open yet" and its relatives never return
    const NOT_OPEN = /not (yet )?open|not open yet|not yet (open|live|available|ready|possible)|not live|isn['’]t (open|live|available)|yet to open|will (soon )?open|opens? soon|coming soon|soon be (open|live)|not available yet|payments? (is|are) (not|coming|off|closed|paused)|paid games (are|is) (not|coming)|paying[^.]{0,40}(is|are) (closed|off|paused)/i;
    c.check("the check can see planted 'not open yet' wordings (and lets the pay line pass)", [ "Paying for bigger games in the console is not open yet.", "Payment is coming soon.", "Paying is not yet live.", "Bigger games will open soon.", "Payment is not available yet." ].every((s) => NOT_OPEN.test(s)) && !NOT_OPEN.test(PAY_LINE), "the checker is blind");
    for (const [f, t] of sources) c.check(`${f}: nothing says paying is not open yet (or coming soon, not live, will open)`, !NOT_OPEN.test(t), (t.match(new RegExp(".{0,40}" + NOT_OPEN.source + ".{0,40}", "i")) || [""])[0]);
    // HOME 2.6.7: the canonical bar v6 (never edited here) carries one label for a game marked "not ready yet" (soon: true). No game is marked so,
    // so the label is never shown: it is left out of this raw scan, and the next check fails if any game in the bar is marked soon. The words the
    // bar really shows are checked above (barText runs the bar).
    const SOON_LABEL = 's.setAttribute("aria-label", g.name + " - coming soon");';
    const rawText = (/** @type {string} */ f) => { const t = readFileSync(join(root, f), "utf8"); return f === "gamesbar.js" ? t.split(SOON_LABEL).join("") : t; };
    const rawBad = allFiles(root).filter((f) => /\.(html|txt|json|js|xml|svg|webmanifest|css)$/.test(f) && NOT_OPEN.test(rawText(f)));
    c.check("the games bar marks no game as coming soon (soon: true)", !/^\s*\{ id: "[^\n]*\bsoon\s*:\s*true/m.test(read(root, "gamesbar.js")), "a game in the bar is marked soon");
    c.check("no file of the build (raw text, including scripts and data) holds a 'not open yet' wording", rawBad.length === 0, rawBad.join(", "));

    // 2. the one plain pay line is on the pages that explain paying, and in llms.txt, word for word
    for (const f of ["index.html", "games.html", "pricing.html", "how-it-works.html", "terms.html"]) c.check(`${f}: carries the pay line word for word (up to 10 people needs no payment; bigger games with Moneypenny Credits; payment received by IT Services by Rajat Agarwal through Razorpay: UPI, card, net banking)`, shown(read(root, f)).includes(PAY_LINE), "missing or reworded");
    c.check("llms.txt carries the pay line word for word", llms.includes(PAY_LINE), "missing or reworded");
    c.check("the pay line itself has no we, our or us, no Rs and no tick box", !/\b(we|our|us)\b/i.test(PAY_LINE) && !/\bRs\b/.test(PAY_LINE) && !/tick/i.test(PAY_LINE), "pay line");
    c.check("Moneypenny is named only as 'Moneypenny Credits' on every page and in llms.txt", sources.every(([, t]) => !/Moneypenny/i.test(withoutChatName(t).split("Moneypenny Credits").join(" "))), "another way of naming it");

    // 3. the only free wording is "Free up to 10 people" (the pay line's own words 'needs no payment' are allowed only inside the pay line)
    const FREEISH = /\bfree\b|\bgratis\b|\bcomplimentary\b|\bno cost\b|\bat no charge\b|\bno charge\b|\bwithout (any )?(charge|cost)\b|\bcosts? nothing\b|\bzero[- ]cost\b|\bno fee\b|\bfreebie\b|\b(needs?|requires?) no payment\b|\bno payment (is )?(needed|required)\b|\bnothing to pay\b|\bpay nothing\b/i;
    const rest = (/** @type {string} */ t) => t.split(PAY_LINE).join(" ").split(FREE).join(" ");
    c.check("the check can see planted free wordings, and lets the pay line and the one allowed phrase pass", ["Try it for free.", "Free for up to 10 people.", "free up to 10 people", "No cost for small games.", "A small game needs no payment.", "Complimentary for 10 people."].every((s) => FREEISH.test(rest(s))) && !FREEISH.test(rest(PAY_LINE)) && !FREEISH.test(rest("Pick one. " + FREE + ".")), "the checker is blind");
    for (const [f, t] of sources) c.check(`${f}: no free wording other than 'Free up to 10 people'`, !FREEISH.test(rest(t)), (rest(t).match(new RegExp(".{0,30}" + FREEISH.source + ".{0,30}", "i")) || [""])[0]);

    // 4. no Rs anywhere (the rupee sign is the only way money is written in rupees)
    const RS = /\bRs\b\.?|\bINR\b|\bRs\d/;
    c.check("the check can see a planted Rs and INR, and lets the rupee sign and the word rupees pass", ["Rs 2,399", "Rs. 2399", "INR 2399", "Rs2399"].every((s) => RS.test(s)) && !RS.test("₹2,399") && !RS.test("Rupees and US dollars are shown side by side."), "the checker is blind");
    for (const [f, t] of sources) c.check(`${f}: no Rs or INR in what a visitor reads`, !RS.test(t), (t.match(new RegExp(".{0,30}" + RS.source + ".{0,30}")) || [""])[0]);
    const rawRs = allFiles(root).filter((f) => /\.(html|txt|js|xml|webmanifest)$/.test(f) && /\bRs\b/.test(readFileSync(join(root, f), "utf8")));
    c.check("the two letters Rs are in no html, text, script or data file of the build", rawRs.length === 0, rawRs.join(", "));

    // 5. every price shown is the games' price table (rupees and dollars side by side, in order), and nowhere else
    const rupees = TABLE.map((r) => "₹" + r[1].toLocaleString("en-US")), dollars = TABLE.map((r) => "US$" + r[2]);
    const tokens = (/** @type {string} */ t) => ({ inr: [...t.matchAll(/₹\s?(\d+(?:,\d{3})*)/g)].map((m) => "₹" + m[1]), usd: [...t.matchAll(/US\$\s?(\d+(?:,\d{3})*)/g)].map((m) => "US$" + m[1]), other: [...t.matchAll(/(?<!US)\$\s?\d|\bUSD\b|\bEUR\b|€|£/g)].map((m) => m[0]) });
    const tablePairs = TABLE.map((r, i) => rupees[i] + "|" + dollars[i]);
    const pairsOf = (/** @type {string} */ t) => [...t.matchAll(/(₹\d+(?:,\d{3})*) \/ (US\$\d+)/g)].map((m) => m[1] + "|" + m[2]);
    const pricingShown = sources.find(([n]) => n === "pricing.html")?.[1] || "";
    // the page body (not the meta words, which repeat three of the prices) and llms.txt: exactly the table, eight sizes, in order
    for (const [f, t] of /** @type {[string, string][]} */ ([["pricing.html (the page body)", text(stripComments(read(root, "pricing.html"))).replace(/\s+/g, " ")], ["llms.txt", llms]])) {
      const k = tokens(t);
      c.check(`${f}: the rupee prices shown are exactly the table's eight, in order (${rupees.join(" ")})`, JSON.stringify(k.inr) === JSON.stringify(rupees), k.inr.join(" "));
      c.check(`${f}: the dollar prices shown are exactly the table's eight, in order (${dollars.join(" ")})`, JSON.stringify(k.usd) === JSON.stringify(dollars), k.usd.join(" "));
      c.check(`${f}: each rupee price sits next to its own dollar price (the pairs are the table's pairs)`, JSON.stringify(pairsOf(t)) === JSON.stringify(tablePairs), pairsOf(t).join(" "));
      c.check(`${f}: no other currency sign or code`, k.other.length === 0, k.other.join(" "));
    }
    // the meta, og and twitter words of pricing.html repeat three of the prices: every one must be a table pair, and none may stand alone
    { const k = tokens(pricingShown), p = pairsOf(pricingShown);
      c.check("pricing.html (all shown words, meta included): every price is a pair of the table, and no rupee or dollar amount stands alone", p.length > 0 && p.every((x) => tablePairs.includes(x)) && k.inr.length === p.length && k.usd.length === p.length, k.inr.join(" ") + " / " + k.usd.join(" ")); }
    c.check("the structured data of pricing.html lists the table's eight prices, rupees and dollars", (() => { const ld = JSON.parse((read(root, "pricing.html").match(/<script type="application\/ld\+json">(\{[\s\S]*?"OfferCatalog"[\s\S]*?\})<\/script>/) || [, "{}"])[1]); const got = (ld.itemListElement || []).map((/** @type {any} */ o) => [Number((o.name.match(/up to ([\d,]+)/i) || [, "0"])[1].replace(/,/g, "")), Number((o.priceSpecification.find((/** @type {any} */ s) => s.priceCurrency === "INR") || {}).price), Number((o.priceSpecification.find((/** @type {any} */ s) => s.priceCurrency === "USD") || {}).price)]); return JSON.stringify(got) === JSON.stringify(TABLE); })(), "structured data differs from the table");
    for (const [f, t] of sources) {
      if (f === "pricing.html" || f === "llms.txt") continue;
      const k = tokens(t);
      c.check(`${f}: shows no price at all (prices are on /pricing and llms.txt only)`, !k.inr.length && !k.usd.length && !k.other.length, [...k.inr, ...k.usd, ...k.other].join(" "));
    }
    c.check("the check can see a changed price and a planted old price", JSON.stringify(tokens("₹4,872 / US$67").inr) !== JSON.stringify([rupees[2]]) && OLD_PRICES.test("Up to 500 participants: ₹4,872") && OLD_PRICES.test("7882") && OLD_PRICES.test("2,872"), "the checker is blind");
    const old = allFiles(root).filter((f) => !/\.(png|woff2|ico)$/.test(f) && OLD_PRICES.test(readFileSync(join(root, f), "utf8")));
    c.check("2,872, 4,872 and 7,882 (also written without the comma) appear in no file of the build", old.length === 0, old.join(", "));

    // 6. the privacy page (item 3): the one legal document; participant details 24 hours; winners and result record 365 days; billing records as the law requires
    const priv = read(root, "privacy.html");
    const rows = [...priv.matchAll(/<tr>[\s\S]*?<\/tr>/g)].map((m) => text(m[0]).replace(/\s+/g, " "));
    // REG-S1500 (2.6.13): the Housie, Bingo and Lucky Draw privacy addresses forward (301) to /terms#privacy, so home names no separate notice for them
    c.check("privacy: names /terms as the one legal document and links no separate Housie, Bingo or Lucky Draw privacy page", priv.includes('href="/terms#privacy"') && !/\/\/(housie|bingo|luckydraw)\.corporatetambola\.com\/privacy/.test(priv), "a forwarding privacy address is listed");
    c.check("privacy: participant details row says within 24 hours after the game ends, auto-deleted", rows.some((r) => /^What Participant data, codes/.test(r) && /Within 24 hours after the game ends/.test(r) && /Auto-deleted/.test(r)), rows.join(" | ").slice(0, 200));
    c.check("privacy: the winners and the result record row says 365 days", rows.some((r) => /^What The winners.{1,8} record:/.test(r) && /How long 365 days/.test(r)), rows.join(" | ").slice(0, 200));
    c.check("privacy: the billing row says as the law requires, in the one sentence, with no we", rows.some((r) => /^What Payer details and invoices /.test(r) && /How long As the law requires/.test(r) && r.includes(BILLING)) && !/\bWe keep\b/.test(text(priv)), rows.join(" | ").slice(0, 200));
    c.check("privacy: no other row keeps anything for a different time than the owner's rules (24 hours, 365 days, the law)", rows.slice(1).every((r) => /Within 24 hours|How long At once|365 days|As the law requires|Until 365 days|90 days|3 days|No end date Then Kept with the Game ID/.test(r)), rows.join(" | ").slice(0, 200));
  } },
  { id: "T27", name: "The small mark \u0967\u0969\u096F: exactly one at the top of every page (source and built), with the approved CSS, also in the share picture", async run({ c, root }) {
    // owner order of 25 Nov 2026, repeated 2 Dec 2026; markup and CSS are those of the open Mark 139 pull request (corporate-home #9)
    // HOME 2.6.7 (Gate B item 7, 23 Dec 2026): the mark is Hindi numerals, so browsers must never machine-translate it: translate="no" and class notranslate
    const MARK = '<div class="mark139 notranslate" lang="hi" translate="no" aria-hidden="true"><span>\u0967\u0969\u096F</span></div>';
    const SRC = join(root, ".."); // the source folder of whatever build is being tested (in tests/falsify.mjs: the broken temporary copy, not the real folder)
    const srcPages = readdirSync(SRC).filter((f) => f.endsWith(".html"));
    const builtPages = readdirSync(root).filter((f) => f.endsWith(".html"));
    c.check("there are 11 source pages and 11 built pages (terms.html included)", srcPages.length === 11 && builtPages.length === 11, srcPages.length + " / " + builtPages.length);
    const pages = [...srcPages.map((f) => [f, readFileSync(join(SRC, f), "utf8")]), ...builtPages.map((f) => ["dist/" + f, readFileSync(join(root, f), "utf8")])];
    for (const [f, html] of pages) {
      const n = (html.match(/class="mark139[ "]/g) || []).length;
      c.check(f + ": exactly one mark139", n === 1, String(n));
      const tag = (html.match(/<div class="mark139[^>]*>/) || [""])[0];
      c.check(f + ": the mark says lang=hi, translate=no and class notranslate (Gate B item 7)", /\slang="hi"/.test(tag) && /\stranslate="no"/.test(tag) && /\bclass="[^"]*\bnotranslate\b/.test(tag), tag || "no mark");
      c.check(f + ": the mark is the first thing in body, as approved", html.split("\r").join("").includes("<body>\n" + MARK + "\n"), "wrong place or markup");
      c.check(f + ": loads site.css", /href="\/site\.css/.test(html), "no shared stylesheet");
    }
    for (const [label, dir] of [["site.css", SRC], ["dist/site.css", root]]) {
      const css = readFileSync(join(dir, "site.css"), "utf8").split("\r").join("");
      const rule = (css.match(/\.mark139\{[^}]*\}/g) || []);
      c.check(label + " has the mark139 rule once", rule.length === 1, String(rule.length));
      const r = rule[0] || "";
      for (const t of ["position:absolute", "top:0", "pointer-events:none", "user-select:none", "font-size:6px", "font-weight:700", "color:#0B2A6B", "text-align:center"]) c.check(label + " css: " + t, r.includes(t), r);
      c.check(label + " css: the numerals underline", css.includes(".mark139 span{display:inline-block;border-bottom:.5px solid #7A1010;padding-bottom:.5px}"), "line differs");
    }
    const svg = readFileSync(join(SRC, "og-image.svg"), "utf8");
    c.check("og-image.svg: one mark with the numerals, colours and red line", (svg.match(/\u0967\u0969\u096F/g) || []).length === 1 && svg.includes('fill="#0B2A6B"') && svg.includes('fill="#7A1010"'), "missing");
  } },
  { id: "T28", name: "Owner ruling X8: only India is named as a place; the city, area, street, building, PIN and state are on no page, no text file and no data block, in the source or in the build", async run({ c, root }) {
    const SRC = join(root, ".."); // the source folder of whatever build is being tested (in tests/falsify.mjs: the broken temporary copy)
    const TEXT = /\.(html|htm|txt|json|xml|js|mjs|css|svg|md|yml|yaml|webmanifest|csv|toml)$/i;
    const SKIP = new Set(["node_modules", ".git", "dist", "tests", "mutations"]);
    const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (SKIP.has(e.name) ? [] : e.isDirectory() ? walk(join(dir, e.name)).map((p) => e.name + "/" + p) : TEXT.test(e.name) ? [e.name] : []));
    const bad = (s) => X8_WORDS.filter((w) => s.toLowerCase().split(/\s+/).join(" ").includes(w.toLowerCase().trim()));
    c.check("the check can see the words (it finds a planted one)", bad("Indira" + "puram, India").length === 1 && bad("Delhi, India").length === 0, "the checker is blind");
    c.check("the list holds all eleven words (2.6.1) and the check sees each one planted in a sentence", X8_WORDS.length === 11 && X8_WORDS.every((w) => bad("Visit us at " + w + ", India.").length >= 1 && X8_RE_I.test("Visit us at " + w + ", India.")), X8_WORDS.filter((w) => bad("Visit us at " + w + ", India.").length < 1).join(", "));
    for (const [label, dir] of [["source", SRC], ["built", root]]) {
      const files = walk(dir);
      c.check(label + ": the folder has pages and text files to read (" + files.length + ")", files.length > 15 && files.includes("index.html") && files.includes("terms.html"), String(files.length));
      for (const f of files) {
        const hit = bad(readFileSync(join(dir, f), "utf8"));
        c.check(label + " " + f + ": no city, area, street, building, PIN or state", hit.length === 0, hit.join(", "));
      }
    }
    const contact = readFileSync(join(root, "contact.html"), "utf8");
    c.check("the contact page still says the country, India", /<dt>Country<\/dt><dd>India<\/dd>/.test(contact), "country line missing");
    const privacy = readFileSync(join(root, "privacy.html"), "utf8");
    c.check("the payee text stays: IT Services by Rajat Agarwal (via Razorpay)", /IT Services by Rajat Agarwal/.test(privacy + readFileSync(join(root, "terms.html"), "utf8") + readFileSync(join(root, "pricing.html"), "utf8")), "payee wording missing");
  } },
  { id: "T29", name: "Owner rulings of 2 Dec 2026 (2.6.1): the only free wording is 'Free up to 10 people'; customer text says participants, never players", async run({ c, root }) {
    const files = listFiles(root).filter((f) => f.endsWith(".html"));
    const stripComments = (/** @type {string} */ h) => h.replace(/<!--[\s\S]*?-->/g, " ");
    // what a visitor can read or hear: the text of the page, plus the words in content="", aria-label, alt and title (never data-*, hrefs, classes or ids, never scripts, styles or comments)
    const shown = (/** @type {string} */ h) => { const t = stripComments(h); const attrs = [...t.matchAll(/\s(?:content|aria-label|alt|title)="([^"]*)"/g)].map((m) => m[1]).join(" . "); return text(t) + " . " + text(attrs); };
    const barText = (/** @type {string} */ js) => renderBar(js, { game: "home" }).words; // the words the bar really shows on home (run as the page runs it, tests/bar-render.mjs; HOME 2.6.7)
    const versionWhat = (/** @type {string} */ j) => JSON.parse(j).changes.map((/** @type {{what: string}} */ x) => x.what).join(" . ");
    const sources = [...files.map((f) => [f, shown(read(root, f))]), ["llms.txt", read(root, "llms.txt")], ["version.json (what is new)", versionWhat(read(root, "version.json"))], ["gamesbar.js (words it shows)", barText(read(root, "gamesbar.js"))]];
    const FREE = "Free up to 10 people";
    const free = (/** @type {string} */ t) => t.split(FREE).join(" ");
    // (b) free wording
    c.check("the check can see a planted old wording and lets the one allowed phrase pass", /\bis free\b/i.test("Building a game is free.") && !/\bfree\b/i.test(free("Free up to 10 people.")) && /\bfree\b/i.test(free("Try a free game. Free up to 10 people.")), "the checker is blind");
    for (const [f, t] of sources) {
      const rest = free(t);
      c.check(`${f}: the word free appears only inside 'Free up to 10 people'`, !/\bfree\b/i.test(rest), (rest.match(/.{0,30}\bfree\b.{0,30}/i) || [""])[0]);
      c.check(`${f}: no 'is free', 'for free', 'free game' or 'Building a game is free'`, !/\bis free\b|\bfor free\b|\bfree game\b|\bbuilding a game is free\b|\bfree of charge\b/i.test(rest), (rest.match(/.{0,30}(is free|for free|free game|free of charge).{0,30}/i) || [""])[0]);
    }
    c.check("pricing.html does not say 'players never pay' or 'participants never pay' (it says Free up to 10 people)", !/\b(players|participants) never pay\b/i.test(shown(read(root, "pricing.html"))) && shown(read(root, "pricing.html")).includes(FREE), "pricing wording");
    // (c) participants, never players
    c.check("the check can see a planted player and lets participants pass", /\bplayers?\b/i.test("Every Player gets a ticket") && /\bplayers?\b/i.test("the player’s own phone") && !/\bplayers?\b/i.test("Every participant gets a ticket"), "the checker is blind");
    for (const [f, t] of sources) c.check(`${f}: the word player or players is not shown to a visitor`, !/\bplayers?\b/i.test(t), (t.match(/.{0,30}\bplayers?\b.{0,30}/i) || [""])[0]);
    c.check("the tagline says participant’s own phone", shown(read(root, "index.html")).includes("Every ticket on the participant’s own phone"), "tagline");
  } },
  { id: "T32", name: "Open Console (2.6.5, owner report 6 Dec 2026): the signed-in button reads Open Console, capital C and a real space, in the top bar, the page and the bottom bar; the two words never touch; 900 to 1279 px shows Console", async run({ base, browser, c }) {
    const probe = () => {
      const q = (/** @type {Element} */ e) => /** @type {HTMLElement} */ (e);
      const nav = document.querySelector("nav.main a[data-gate]:not([data-demo])");
      const o = nav && nav.querySelector(".oc-open"), k = nav && nav.querySelector(".oc-c");
      const ro = o && o.getBoundingClientRect(), rk = k && k.getBoundingClientRect();
      const others = [...document.querySelectorAll("a[data-gate]:not([data-demo])")].filter((a) => !a.closest("nav.main")).map((a) => ({ t: a.textContent || "", it: q(a).innerText, al: a.getAttribute("aria-label") }));
      return { navText: nav ? nav.textContent : null, navInner: nav ? q(nav).innerText : null, al: nav ? nav.getAttribute("aria-label") : null, gap: ro && rk ? Math.round((rk.left - ro.right) * 10) / 10 : null, oShown: !!(o && ro && ro.width > 0), kShown: !!(k && rk && rk.width > 0), others, body: document.body.innerText };
    };
    const BAD = /Openconsole|Open console|Open\s*console/;
    c.check("the check can see the old wordings", BAD.test("Openconsole") && BAD.test("Open console") && !BAD.test("Open Console"), "check blind");
    for (const w of [1280, 1440]) for (const p of ["index", "games", "pricing"]) {
      const o = await openPage(browser, pageUrl(base, p), { w, me: "in" });
      await o.page.waitForFunction(() => !!document.querySelector("nav.main a[data-gate] .oc-c"));
      const r = await o.page.evaluate(probe);
      c.check(`${p} at ${w}px: the top-bar button text is exactly Open Console (copied text and read-out)`, r.navText === "Open Console" && r.navInner === "Open Console", JSON.stringify([r.navText, r.navInner]));
      c.check(`${p} at ${w}px: the spoken name is Signed in. Open Console`, r.al === "Signed in. Open Console", String(r.al));
      c.check(`${p} at ${w}px: a real gap shows between Open and Console (the two words do not touch)`, r.oShown && r.kShown && r.gap !== null && r.gap >= 2, String(r.gap));
      c.check(`${p} at ${w}px: the page and bottom-bar buttons say Open Console`, r.others.length >= 1 && r.others.every((a) => a.t === "Open Console" && a.it === "Open Console" && a.al === "Signed in. Open Console"), JSON.stringify(r.others));
      c.check(`${p} at ${w}px: nowhere on the page does it read Openconsole or Open console`, !BAD.test(r.body) && /Open Console/.test(r.body), "old wording shown");
      await o.close();
    }
    for (const w of [1000, 1200]) {
      const o = await openPage(browser, base + "/", { w, me: "in" });
      await o.page.waitForFunction(() => !!document.querySelector("nav.main a[data-gate] .oc-c"));
      const r = await o.page.evaluate(probe);
      c.check(`${w}px: only Console shows in the top bar, with a capital C`, !r.oShown && r.kShown && r.navInner === "Console", JSON.stringify([r.oShown, r.kShown, r.navInner]));
      c.check(`${w}px: the spoken name is still Signed in. Open Console`, r.al === "Signed in. Open Console", String(r.al));
      await o.close();
    }
  } },
];
